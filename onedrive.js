/**
 * BubiPad ⇄ OneDrive (Microsoft Graph)
 *
 * Servicio de almacenamiento alternativo a Google Drive. No depende de MSAL ni de
 * ninguna librería: inicio de sesión OAuth 2.0 con código + PKCE (aplicación de página
 * única) y llamadas directas a https://graph.microsoft.com.
 *
 * Expone `window.BPOneDrive.api(accion, params)` con las MISMAS acciones y respuestas que
 * el script de Apps Script de Drive (tree, read, readb64, write, create, mkdir, trash,
 * ping), de modo que monaco-bundle.js reutiliza todo el circuito de Drive (pestañas,
 * autoguardado, conflictos, enlaces, imágenes) cambiando solo el «backend».
 *
 * Particularidades:
 *  - `rev` (el «sha» de Drive) es aquí el eTag del archivo; el guardado usa If-Match.
 *  - El árbol se lee por niveles con peticiones agrupadas ($batch, 20 carpetas por vez).
 *  - Carpetas compartidas (accesos directos de OneDrive): un acceso directo es un elemento con
 *    faceta `remoteItem` que apunta a otro drive. Para esos elementos (y todo lo que cuelga de
 *    ellos) el id que ve la app es compuesto, «driveId|itemId», y las llamadas van a
 *    /drives/{driveId}/items/{itemId}. Los elementos propios conservan su id simple.
 *  - Los tokens (acceso + renovación) se guardan en localStorage, igual que el token de
 *    GitHub y la clave de Drive. Microsoft limita a 24 h la vida del token de renovación
 *    en aplicaciones web (SPA): pasado ese tiempo hay que volver a iniciar sesión (la
 *    app lo intenta sola al arrancar, sin pedir nada si la sesión de Microsoft sigue viva).
 */
(function () {
  "use strict";

  var AUTH = "https://login.microsoftonline.com/common/oauth2/v2.0";
  var GRAPH = "https://graph.microsoft.com/v1.0";
  var SCOPE = "openid profile offline_access Files.ReadWrite.All";   // .All: necesario para carpetas compartidas por otras personas
  var TOK_KEY = "bp_od_tok";            // {clientId, access, exp, refresh, account}
  var PEND_KEY = "bp_od_pending";        // inicio de sesión en curso: {state, verifier, clientId, silent}
  var SILENT_KEY = "bp_od_silent";       // {t, fail}: último intento de renovación silenciosa (hora y si Microsoft pidió iniciar sesión a mano)
  var SILENT_GAP_MS = 60 * 1000;         // nunca dos intentos seguidos en menos de 1 min: corta cualquier bucle de redirecciones
  var SILENT_FAIL_GAP_MS = 10 * 60 * 1000;   // tras un «hay que iniciar sesión a mano» no se insiste hasta pasados 10 min
  var MAX_TREE_MS = 45000;
  var SELECT = "id,name,folder,file,package,remoteItem,eTag";

  var cfg = { clientId: "", folder: "" };
  var rootCache = null;                  // {key, id, name}
  var refreshing = null;                 // renovación de token en curso (una sola a la vez)
  var shortcuts = {};                    // id compuesto de una carpeta/archivo compartido -> id del acceso directo en mi OneDrive

  /* ---------- utilidades ---------- */

  function err(code, message, extra) {
    var e = new Error(message);
    e.code = code;
    if (extra) for (var k in extra) e[k] = extra[k];
    return e;
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function form(o) {
    return Object.keys(o).map(function (k) {
      return encodeURIComponent(k) + "=" + encodeURIComponent(o[k]);
    }).join("&");
  }

  function encPath(p) {
    return String(p).split("/").filter(Boolean).map(encodeURIComponent).join("/");
  }

  function b64url(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function rand(n) {
    var a = new Uint8Array(n);
    crypto.getRandomValues(a);
    return b64url(a);
  }

  async function challengeOf(verifier) {
    var d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return b64url(new Uint8Array(d));
  }

  function jwtClaims(t) {
    try {
      var p = String(t).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      while (p.length % 4) p += "=";
      var bin = atob(p), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) { return {}; }
  }

  function bytesToB64(buf) {
    var b = new Uint8Array(buf), s = "";
    for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }

  function utilMime(m, name) {
    m = m || "";
    return m.indexOf("text/") === 0 || m.indexOf("image/") === 0 || /\.(md|markdown|txt)$/i.test(name);
  }

  function redirectUri() {
    // Debe coincidir EXACTAMENTE con la registrada en Azure (barra final incluida).
    return location.origin + location.pathname.replace(/index\.html$/, "");
  }

  /* ---------- ids de elementos (propios o de otro drive) ---------- */

  // «driveId|itemId» para elementos de otro drive; el id simple para los de mi propio drive.
  function mkId(drive, item) { return drive ? drive + "|" + item : item; }

  function ref(id) {
    id = String(id || "");
    var i = id.indexOf("|");
    return i < 0 ? { drive: "", item: id } : { drive: id.slice(0, i), item: id.slice(i + 1) };
  }

  // Ruta de Graph (sin el prefijo GRAPH) de un elemento.
  function itemPath(id) {
    var r = ref(id);
    return (r.drive ? "/drives/" + encodeURIComponent(r.drive) : "/me/drive") + "/items/" + encodeURIComponent(r.item);
  }

  /* ---------- almacenamiento de tokens ---------- */

  function loadTok() {
    try { return JSON.parse(localStorage.getItem(TOK_KEY) || "null"); } catch (e) { return null; }
  }
  function saveTok(t) {
    try { localStorage.setItem(TOK_KEY, JSON.stringify(t)); } catch (e) {}
  }

  /* ---------- inicio de sesión (redirección + PKCE) ---------- */

  async function login(opts) {
    opts = opts || {};
    if (!cfg.clientId) throw err("config", "Falta el ID de aplicación de Azure.");
    var verifier = rand(64), state = rand(24);
    var challenge = await challengeOf(verifier);
    localStorage.setItem(PEND_KEY, JSON.stringify({
      state: state, verifier: verifier, clientId: cfg.clientId,
      redirectUri: redirectUri(), silent: !!opts.silent, t: Date.now()
    }));
    var q = {
      client_id: cfg.clientId, response_type: "code", redirect_uri: redirectUri(),
      response_mode: "query", scope: SCOPE, state: state,
      code_challenge: challenge, code_challenge_method: "S256"
    };
    var tk = loadTok();
    if (tk && tk.account && (!tk.clientId || tk.clientId === cfg.clientId)) q.login_hint = tk.account;   // sin selector de cuentas
    if (opts.silent) q.prompt = "none";   // renovar sin pantallas: solo funciona si la sesión de Microsoft sigue viva
    location.assign(AUTH + "/authorize?" + form(q));
  }

  function readSilent() {
    try { var v = JSON.parse(localStorage.getItem(SILENT_KEY) || "null"); return v && typeof v.t === "number" ? v : null; } catch (e) { return null; }
  }
  function writeSilent(v) {
    try { localStorage.setItem(SILENT_KEY, JSON.stringify(v)); } catch (e) {}
  }

  // Renovación automática: manda a Microsoft con prompt=none y, si su sesión sigue viva, vuelve sola con un código nuevo
  // (la app lo canjea en `ready` y abre la carpeta). Devuelve true si ha empezado la redirección; false, sin hacer nada,
  // si no procede: nunca se ha iniciado sesión aquí, o ya se intentó hace poco (así un fallo no puede provocar un bucle).
  async function silentLogin() {
    var t = loadTok();
    if (!cfg.clientId || !t || t.clientId !== cfg.clientId) return false;
    var s = readSilent(), now = Date.now();
    if (s && now - s.t >= 0 && now - s.t < (s.fail ? SILENT_FAIL_GAP_MS : SILENT_GAP_MS)) return false;
    writeSilent({ t: now, fail: false });
    await login({ silent: true });
    return true;
  }

  function authErrorText(code, desc) {
    desc = String(desc || "").split(/\r?\n/)[0].replace(/\s*Trace ID.*$/i, "");
    if (/9002326|9002327/.test(desc)) {
      return "Azure no acepta el canje de código desde el navegador: la URI de redirección debe estar registrada " +
        "en la plataforma «Aplicación de página única (SPA)», no en «Web» ni en «Móvil y escritorio».";
    }
    if (/AADSTS50011|redirect_uri/i.test(desc)) {
      return "La URI de redirección no coincide con la registrada en Azure. Debe ser exactamente: " + redirectUri();
    }
    if (code === "access_denied") return "Se canceló el inicio de sesión o no se concedió el permiso.";
    if (/^(login_required|interaction_required|consent_required|account_selection_required)$/.test(code)) {
      return "Hay que iniciar sesión de nuevo en Microsoft.";
    }
    return desc || code || "error de autenticación";
  }

  async function tokenRequest(params) {
    var res = await timed(AUTH + "/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form(params)
    });
    var data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      var invalid = /^(invalid_grant|interaction_required|login_required|consent_required)$/.test(data.error || "");
      throw err(invalid ? "auth" : "server", invalid
        ? "La sesión de OneDrive caducó. Abre Sync › Abrir carpeta de OneDrive… y pulsa «Conectar y abrir»."
        : authErrorText(data.error, data.error_description), { detail: data.error });
    }
    return data;
  }

  function storeTokens(data, clientId, prev) {
    var claims = data.id_token ? jwtClaims(data.id_token) : {};
    saveTok({
      clientId: clientId,
      access: data.access_token,
      exp: Date.now() + Math.max(60, (data.expires_in || 3600) - 120) * 1000,
      refresh: data.refresh_token || (prev && prev.refresh) || null,
      scope: SCOPE,
      account: claims.preferred_username || claims.email || (prev && prev.account) || ""
    });
  }

  // Vuelta desde la página de Microsoft: ?code=…&state=… (o ?error=…). Se procesa nada más cargar.
  var ready = (async function () {
    var p;
    try { p = new URLSearchParams(location.search); } catch (e) { return null; }
    if (!p.has("state") || !(p.has("code") || p.has("error"))) return null;
    var pend = null;
    try { pend = JSON.parse(localStorage.getItem(PEND_KEY) || "null"); } catch (e) {}
    if (!pend || pend.state !== p.get("state")) return null;      // no es nuestra (o es un reenvío antiguo)
    try { localStorage.removeItem(PEND_KEY); } catch (e) {}
    try { history.replaceState(null, "", redirectUri() + location.hash); } catch (e) {}   // sin el código en la barra de direcciones
    if (p.has("error")) {
      if (pend.silent) writeSilent({ t: Date.now(), fail: true });      // Microsoft quiere que inicies sesión tú: no se reintenta solo enseguida
      return { error: authErrorText(p.get("error"), p.get("error_description")), code: p.get("error"), silent: !!pend.silent };
    }
    try {
      var prevTok = loadTok();
      if (prevTok && prevTok.clientId !== pend.clientId) prevTok = null;      // la cuenta guardada solo vale si es de la misma aplicación
      var data = await tokenRequest({
        client_id: pend.clientId, grant_type: "authorization_code", code: p.get("code"),
        redirect_uri: pend.redirectUri, code_verifier: pend.verifier, scope: SCOPE
      });
      storeTokens(data, pend.clientId, prevTok);
      if (pend.silent) writeSilent({ t: Date.now(), fail: false });
      return { ok: true, silent: !!pend.silent };
    } catch (e) {
      if (pend.silent) writeSilent({ t: Date.now(), fail: true });
      return { error: e.message, code: e.code, silent: !!pend.silent };
    }
  })();

  /* ---------- tokens ---------- */

  async function token(force) {
    var t = loadTok();
    if (!t || !t.refresh || (cfg.clientId && t.clientId !== cfg.clientId)) {
      throw err("auth", "Sin sesión de OneDrive. Abre Sync › Abrir carpeta de OneDrive… y pulsa «Conectar y abrir».");
    }
    if (t.scope !== SCOPE) {          // sesión anterior sin permiso para carpetas compartidas: hay que consentir de nuevo
      throw err("auth", "BubiPad necesita un permiso nuevo de OneDrive (carpetas compartidas). Abre Sync › Abrir carpeta de OneDrive… y pulsa «Conectar y abrir».");
    }
    if (!force && t.access && t.exp > Date.now()) return t.access;
    if (!refreshing) {
      refreshing = (async function () {
        try {
          var data = await tokenRequest({
            client_id: t.clientId, grant_type: "refresh_token", refresh_token: t.refresh, scope: SCOPE
          });
          storeTokens(data, t.clientId, t);
          return loadTok().access;
        } catch (e) {
          if (e.code === "auth") saveTok({ clientId: t.clientId, access: null, exp: 0, refresh: null, scope: SCOPE, account: t.account || "" });
          throw e;
        } finally { refreshing = null; }
      })();
    }
    return refreshing;
  }

  /* ---------- HTTP ---------- */

  async function timed(url, init) {
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, 60000);
    try {
      return await fetch(url, Object.assign({}, init, { signal: ctrl.signal }));
    } catch (e) {
      if (e && e.name === "AbortError") throw err("timeout", "tiempo de espera agotado. Comprueba tu conexión a internet.");
      throw err("network", "no se pudo conectar (" + (e && e.message) + "). Si persiste, mira la consola del navegador: puede ser la política CSP.");
    } finally { clearTimeout(timer); }
  }

  async function httpError(res) {
    var body = {};
    try { body = await res.json(); } catch (e) {}
    var g = (body && body.error) || {};
    var code = { 401: "auth", 403: "forbidden", 404: "notfound", 409: "exists", 412: "conflict", 423: "locked", 507: "quota" }[res.status] || "server";
    if (res.status === 400) code = "invalid";
    var msg = {
      auth: "La sesión de OneDrive caducó. Abre Sync › Abrir carpeta de OneDrive… y pulsa «Conectar y abrir».",
      forbidden: "Microsoft no permite esa operación (permisos de la aplicación o del archivo).",
      notfound: "Archivo o carpeta no encontrados en OneDrive.",
      exists: "Ya existe un elemento con ese nombre.",
      conflict: "El archivo cambió en OneDrive.",
      locked: "El archivo está bloqueado en OneDrive (¿abierto en otra aplicación?).",
      quota: "No queda espacio en OneDrive."
    }[code] || g.message || ("error " + res.status);
    return err(code, msg, { status: res.status, graphCode: g.code || "" });
  }

  // Petición autenticada: renueva el token si hace falta, reintenta ante 401 y ante límites (429/503/504).
  async function raw(url, init) {
    init = init || {};
    var attempt = 0, forced = false;
    for (;;) {
      var tk = await token(forced);
      var headers = Object.assign({}, init.headers || {}, { Authorization: "Bearer " + tk });
      var res = await timed(url, Object.assign({}, init, { headers: headers }));
      if (res.status === 401 && !forced) { forced = true; continue; }
      if ((res.status === 429 || res.status === 503 || res.status === 504) && attempt < 3) {
        attempt++;
        var ra = parseInt(res.headers.get("Retry-After") || "", 10);
        await sleep(Math.min(isNaN(ra) ? 1000 * attempt : ra * 1000, 10000));
        continue;
      }
      if (!res.ok) throw await httpError(res);
      return res;
    }
  }

  async function json(url, init) {
    var res = await raw(url, init);
    return res.json();
  }

  /* ---------- carpeta raíz y metadatos ---------- */

  function checkName(name) {
    if (!name) throw err("invalid", "Falta el nombre.");
    if (/[\\\/:*?"<>|]/.test(name) || /[. ]$/.test(name)) {
      throw err("invalid", "OneDrive no admite en los nombres \\ / : * ? \" < > | ni terminar en punto o espacio.");
    }
  }

  // Carpeta raíz de la app. Se resuelve segmento a segmento porque cualquier tramo de la ruta puede
  // ser un acceso directo a una carpeta compartida (elemento con `remoteItem`, sin faceta `folder`):
  // a partir de ahí se sigue por /drives/{driveId}/items/{itemId}.
  async function root() {
    var key = cfg.folder || "";
    if (rootCache && rootCache.key === key) return rootCache;
    var segs = key.split("/").filter(Boolean);
    var drive = "", id, name = "OneDrive", base = "/me/drive/root", d;
    try {
      if (!segs.length) {
        d = await json(GRAPH + base + "?$select=id,name,folder");
        id = d.id;
      }
      for (var i = 0; i < segs.length; i++) {
        d = await json(GRAPH + base + ":/" + encodeURIComponent(segs[i]) + "?$select=id,name,folder,remoteItem");
        var rm = d.remoteItem, isFolder = !!d.folder;
        if (rm) {                                              // acceso directo a una carpeta de otro drive
          var rd = rm.parentReference && rm.parentReference.driveId;
          if (!rd || !rm.id) throw err("noroot", "No se pudo resolver el acceso directo «" + d.name + "».");
          drive = rd; id = rm.id; isFolder = !!rm.folder || !rm.file;
          shortcuts[mkId(drive, id)] = d.id;
        } else { id = d.id; }
        if (!isFolder) throw err("noroot", "«" + key + "» no es una carpeta.");
        name = d.name;
        base = itemPath(mkId(drive, id));
      }
    } catch (e) {
      if (e.code === "notfound") throw err("noroot", "No existe la carpeta «" + key + "» en tu OneDrive. Créala o deja el campo vacío.");
      throw e;
    }
    rootCache = { key: key, id: mkId(drive, id), name: name };
    return rootCache;
  }

  function meta(id) {
    return json(GRAPH + itemPath(id) +
      "?$select=id,name,eTag,file,folder,size,@microsoft.graph.downloadUrl");
  }

  // Descarga: primero la URL temporal que ofrece Graph (sin cabecera de autorización); si falla, /content.
  async function fetchContent(id, m) {
    var url = m && m["@microsoft.graph.downloadUrl"];
    if (url) {
      try {
        var r = await timed(url, {});
        if (r.ok) return r;
      } catch (e) { /* se prueba /content */ }
    }
    return raw(GRAPH + itemPath(id) + "/content");
  }

  /* ---------- árbol ---------- */

  async function listOne(id) {
    var out = [];
    var url = GRAPH + itemPath(id) + "/children?$select=" + SELECT + "&$top=999";
    while (url) {
      var d = await json(url);
      out = out.concat(d.value || []);
      url = d["@odata.nextLink"] || null;
    }
    return out;
  }

  // Hasta 20 carpetas en una sola petición. Devuelve [{parent, children}].
  async function listChunk(ids) {
    var reqs = ids.map(function (id, i) {
      return { id: String(i), method: "GET", url: itemPath(id) + "/children?$select=" + SELECT + "&$top=999" };
    });
    var data = await json(GRAPH + "/$batch", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requests: reqs })
    });
    var byId = {};
    (data.responses || []).forEach(function (r) { byId[r.id] = r; });
    return Promise.all(ids.map(async function (id, i) {
      var r = byId[String(i)];
      if (!r || r.status !== 200 || !r.body || !Array.isArray(r.body.value)) {
        return { parent: id, children: await listOne(id) };        // respaldo: esa carpeta sola (con reintentos)
      }
      var children = r.body.value, next = r.body["@odata.nextLink"];
      while (next) {
        var d = await json(next);
        children = children.concat(d.value || []);
        next = d["@odata.nextLink"] || null;
      }
      return { parent: id, children: children };
    }));
  }

  async function tree() {
    var r = await root();
    var t0 = Date.now(), items = [], truncated = false, level = [r.id];
    while (level.length) {
      if (Date.now() - t0 > MAX_TREE_MS) { truncated = true; break; }
      var next = [], chunks = [];
      for (var i = 0; i < level.length; i += 20) chunks.push(level.slice(i, i + 20));
      for (var g = 0; g < chunks.length; g += 3) {
        var results = await Promise.all(chunks.slice(g, g + 3).map(listChunk));
        results.forEach(function (lists) {
          lists.forEach(function (res) {
            var parentDrive = ref(res.parent).drive;       // los hijos de una carpeta ajena viven en su mismo drive
            res.children.forEach(function (it) {
              var n = it.name || "";
              if (!n || n.charAt(0) === "." || it.package) return;                      // ocultos y cuadernos OneNote
              var rm = it.remoteItem, id = mkId(parentDrive, it.id), isFolder = !!it.folder, isFile = !!it.file, mime = it.file && it.file.mimeType, rev = it.eTag || null;
              if (rm) {                                                                // acceso directo a algo de otro drive
                var rd = rm.parentReference && rm.parentReference.driveId;
                if (!rd || !rm.id || rm.package) return;
                id = mkId(rd, rm.id);
                shortcuts[id] = it.id;
                isFolder = !!rm.folder; isFile = !!rm.file; mime = rm.file && rm.file.mimeType;
                rev = null;                                                            // el eTag del acceso directo no es el del archivo real
              }
              if (isFolder) { items.push({ i: id, n: n, p: res.parent, d: 1 }); next.push(id); }
              else if (isFile && utilMime(mime, n)) items.push({ i: id, n: n, p: res.parent, m: rev });
            });
          });
        });
      }
      level = next;
    }
    return { root: { id: r.id, name: r.name }, items: items, truncated: truncated };
  }

  /* ---------- operaciones (mismo contrato que el puente de Drive) ---------- */

  async function read(id, ifRev) {
    var m = await meta(id);
    if (m.folder) throw err("notfound", "Eso es una carpeta, no un archivo.");
    if (ifRev && m.eTag === ifRev) return { unchanged: true, rev: m.eTag };
    var res = await fetchContent(id, m);
    return { content: await res.text(), rev: m.eTag, name: m.name };
  }

  async function readB64(id) {
    var m = await meta(id);
    var res = await fetchContent(id, m);
    var buf = await res.arrayBuffer();
    return { b64: bytesToB64(buf), mime: (m.file && m.file.mimeType) || res.headers.get("Content-Type") || "" };
  }

  // Escribe solo si nadie lo ha cambiado desde `rev` (null = sobrescribir).
  async function write(id, content, rev) {
    if (typeof content !== "string") throw err("invalid", "Falta el contenido.");
    var headers = { "Content-Type": "text/plain; charset=utf-8" };
    if (rev) headers["If-Match"] = rev;
    try {
      var res = await raw(GRAPH + itemPath(id) + "/content", { method: "PUT", headers: headers, body: content });
      var d = await res.json();
      return { rev: d.eTag };
    } catch (e) {
      if (e.code === "conflict") { try { e.rev = (await meta(id)).eTag; } catch (x) {} }
      throw e;
    }
  }

  async function create(parentId, name, content) {
    checkName(name);
    var res = await raw(GRAPH + itemPath(parentId) + ":/" + encodeURIComponent(name) +
      ":/content?@microsoft.graph.conflictBehavior=fail", {
      method: "PUT", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: content || ""
    });
    var d = await res.json();
    return { id: mkId(ref(parentId).drive, d.id), rev: d.eTag };
  }

  async function mkdir(parentId, name) {
    checkName(name);
    var d = await json(GRAPH + itemPath(parentId) + "/children", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name, folder: {}, "@microsoft.graph.conflictBehavior": "fail" })
    });
    return { id: mkId(ref(parentId).drive, d.id) };
  }

  // Va a la papelera de OneDrive (recuperable).
  async function trash(id) {
    var r = await root();
    if (id === r.id) throw err("invalid", "No se puede eliminar la carpeta raíz.");
    // Una carpeta o archivo compartido se «elimina» quitando solo el acceso directo de MI OneDrive,
    // nunca el original de la otra persona.
    var target = shortcuts[id] ? "/me/drive/items/" + encodeURIComponent(shortcuts[id]) : itemPath(id);
    await raw(GRAPH + target, { method: "DELETE" });
    if (shortcuts[id]) delete shortcuts[id];
    return { ok: true };
  }

  async function api(action, params) {
    params = params || {};
    switch (action) {
      case "ping":    var r = await root(); return { root: { id: r.id, name: r.name } };
      case "tree":    return tree();
      case "read":    return read(params.id, params.ifRev);
      case "readb64": return readB64(params.id);
      case "write":   return write(params.id, params.content, params.rev);
      case "create":  return create(params.parentId, params.name, params.content);
      case "mkdir":   return mkdir(params.parentId, params.name);
      case "trash":   return trash(params.id);
      default:        throw err("bad_action", "Acción desconocida: " + action);
    }
  }

  /* ---------- API pública ---------- */

  window.BPOneDrive = {
    ready: ready,                                   // null, o {ok, silent} / {error, code, silent} si venimos de Microsoft
    redirectUri: redirectUri,
    configure: function (c) {
      var folder = String((c && c.folder) || "");
      if (folder !== cfg.folder) rootCache = null;
      cfg = { clientId: String((c && c.clientId) || ""), folder: folder };
    },
    login: login,
    silentLogin: silentLogin,                       // true si se fue a renovar sin pantallas; false si no procede (ver arriba)
    logout: function () {
      try { localStorage.removeItem(TOK_KEY); localStorage.removeItem(PEND_KEY); localStorage.removeItem(SILENT_KEY); } catch (e) {}
      rootCache = null;
    },
    hasSession: function () {
      var t = loadTok();
      return !!(t && t.refresh && t.scope === SCOPE && (!cfg.clientId || t.clientId === cfg.clientId));
    },
    account: function () { var t = loadTok(); return (t && t.account) || ""; },
    api: api
  };
})();
