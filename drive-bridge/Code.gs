/**
 * BubiPad ⇄ Google Drive — puente personal (Apps Script)
 *
 * Funciona con TU cuenta de Google. BubiPad le manda peticiones con una clave
 * y el script lee/escribe archivos de Drive en tu nombre.
 *
 * INSTALACIÓN (una sola vez, ~3 minutos):
 *  1. Ve a https://script.new  → pega este archivo entero en Code.gs.
 *  2. Cambia CLAVE por una cadena larga y aleatoria (30+ caracteres).
 *  3. (Opcional) Pon en CARPETA_RAIZ el ID de la carpeta de Drive a la que
 *     quieres limitar BubiPad (el ID es lo último de su URL:
 *     drive.google.com/drive/folders/<ID>). Vacío = todo «Mi unidad».
 *  4. Selecciona la función «autorizar» arriba y pulsa ▶ Ejecutar.
 *     Google pedirá permiso de Drive: «Configuración avanzada» → «Ir a … (no
 *     seguro)» → Permitir. (Es tu propio script: la advertencia es normal.)
 *  5. Implementar → Nueva implementación → tipo «Aplicación web»:
 *       · Ejecutar como: Yo
 *       · Quién tiene acceso: Cualquier usuario
 *     Copia la URL que termina en /exec.
 *  6. En BubiPad: botón Drive → pega la URL y la clave → Conectar.
 *
 * OPCIONAL, para que cargar el árbol sea mucho más rápido: en el editor, «Servicios» (+) →
 * «Drive API» → versión v3 → Añadir; luego vuelve a ejecutar «autorizar» (pide un permiso
 * nuevo) y reimplementa. Sin esto todo funciona igual, solo que el árbol tarda más.
 *
 * Si cambias este código, hay que volver a implementar: Implementar →
 * Administrar implementaciones → ✏️ → Versión: «Nueva versión». La URL no cambia.
 *
 * SEGURIDAD: «Cualquier usuario» solo significa que la URL no exige iniciar
 * sesión en Google; sin la CLAVE no se devuelve nada. Quien tenga URL + clave
 * puede leer y escribir en la carpeta raíz: trátalas como una contraseña.
 */

const CLAVE = 'CAMBIA-ESTO-POR-UNA-CLAVE-LARGA-Y-ALEATORIA';
const CARPETA_RAIZ = '';          // ID de carpeta, o vacío = Mi unidad
const MAX_ARBOL_MS = 24000;       // tiempo máximo para listar el árbol

/** Ejecútala una vez a mano para conceder el permiso de Drive. */
function autorizar() {
  DriveApp.getRootFolder();
  Logger.log('Permiso concedido. Ya puedes implementar como aplicación web.');
}

/** Abrir la URL en el navegador solo muestra que el script está vivo. */
function doGet() {
  return ContentService.createTextOutput('BubiPad ⇄ Drive: puente activo.');
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    if (!CLAVE || req.key !== CLAVE) {
      Utilities.sleep(1500);                     // frena el tanteo de claves
      return out({ error: 'unauthorized' });
    }
    switch (req.action) {
      case 'ping':     return out(ping());
      case 'tree':     return out(tree());
      case 'stat':     return out(stat(req.id));
      case 'read':     return out(read(req.id, req.ifRev));
      case 'readb64':  return out(readB64(req.id));
      case 'write':    return out(write(req.id, req.content, req.rev));
      case 'create':   return out(create(req.parentId, req.name, req.content));
      case 'mkdir':    return out(mkdir(req.parentId, req.name));
      case 'trash':    return out(trash(req.id));
      default:         return out({ error: 'bad_action' });
    }
  } catch (err) {
    return out({ error: 'server', message: String(err && err.message || err) });
  }
}

/* ---------- utilidades ---------- */

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function raiz() {
  return CARPETA_RAIZ ? DriveApp.getFolderById(CARPETA_RAIZ) : DriveApp.getRootFolder();
}

/** ¿El archivo/carpeta está dentro (o es) la carpeta raíz permitida? */
function dentro(item, rootId) {
  if (item.getId() === rootId) return true;
  const visto = {};
  let nivel = [item];
  for (let prof = 0; prof < 60 && nivel.length; prof++) {
    const sig = [];
    for (const it of nivel) {
      const ps = it.getParents();
      while (ps.hasNext()) {
        const p = ps.next();
        const id = p.getId();
        if (id === rootId) return true;
        if (!visto[id]) { visto[id] = 1; sig.push(p); }
      }
    }
    nivel = sig;
  }
  return false;
}

/** Como `dentro`, pero recuerda 6 h los resultados positivos: recorrer los padres es lo más lento de leer/guardar. */
function dentroCache(item, rootId) {
  const cache = CacheService.getScriptCache();
  const k = 'in:' + rootId + ':' + item.getId();
  if (cache.get(k) === '1') return true;
  const ok = dentro(item, rootId);
  if (ok) cache.put(k, '1', 21600);
  return ok;
}

/** Id de la raíz sin consultar Drive cuando está fijada en CARPETA_RAIZ. */
function raizId() {
  return CARPETA_RAIZ || DriveApp.getRootFolder().getId();
}

function archivo(id) {
  if (!id) throw new Error('Falta el id.');
  let f;
  try { f = DriveApp.getFileById(id); } catch (e) { throw new Error('notfound'); }
  if (!dentroCache(f, raizId())) throw new Error('fuera');
  return f;
}

function carpeta(id) {
  if (!id) throw new Error('Falta la carpeta.');
  let d;
  try { d = DriveApp.getFolderById(id); } catch (e) { throw new Error('notfound'); }
  if (!dentroCache(d, raizId())) throw new Error('fuera');
  return d;
}

function utilMime(m, nombre) {
  m = m || '';
  if (m.indexOf('application/vnd.google-apps') === 0) return false;   // Docs/Sheets nativos
  return m.indexOf('text/') === 0 || m.indexOf('image/') === 0 ||
         /\.(md|markdown|txt)$/i.test(nombre);
}

function esUtil(f, nombre) {
  return utilMime(f.getMimeType(), nombre);
}

/* ---------- operaciones ---------- */

function ping() {
  const r = raiz();
  return { root: { id: r.getId(), name: r.getName() } };
}

/** Árbol completo bajo la raíz, en anchura (los padres salen antes que los hijos). */
function tree() {
  const r = raiz();
  // Vía rápida: servicio avanzado «Drive API» (v3) activado en el proyecto. Si no está o falla, recorrido clásico.
  try {
    const rap = arbolRapido(r);
    if (rap) return { root: { id: r.getId(), name: r.getName() }, items: rap.items, truncated: rap.truncated, via: 'api' };
  } catch (err) { /* sin servicio avanzado, sin permiso nuevo o error: se usa el recorrido clásico */ }
  const t0 = Date.now();
  const items = [];
  const cola = [r];
  let truncated = false;
  while (cola.length) {
    if (Date.now() - t0 > MAX_ARBOL_MS) { truncated = true; break; }
    const c = cola.shift();
    const cid = c.getId();
    const subs = c.getFolders();
    while (subs.hasNext()) {
      const s = subs.next();
      const n = s.getName();
      if (n.charAt(0) === '.') continue;
      items.push({ i: s.getId(), n: n, p: cid, d: 1 });
      cola.push(s);
    }
    const fs = c.getFiles();
    while (fs.hasNext()) {
      const f = fs.next();
      const n = f.getName();
      if (n.charAt(0) === '.' || !esUtil(f, n)) continue;
      items.push({ i: f.getId(), n: n, p: cid, m: f.getLastUpdated().getTime() });
    }
  }
  return { root: { id: r.getId(), name: r.getName() }, items: items, truncated: truncated };
}

/** Lista por niveles con consultas agrupadas (30 carpetas por consulta) en vez de 2 llamadas por carpeta. */
function arbolRapido(r) {
  if (typeof Drive === 'undefined' || !Drive.Files || !Drive.Files.list) return null;
  const t0 = Date.now();
  const items = [];
  let nivel = [r.getId()];
  let truncated = false;
  while (nivel.length) {
    if (Date.now() - t0 > MAX_ARBOL_MS) { truncated = true; break; }
    const sig = [];
    for (let i = 0; i < nivel.length; i += 30) {
      const lote = nivel.slice(i, i + 30);
      const enLote = {};
      lote.forEach(function (id) { enLote[id] = true; });
      const q = 'trashed = false and (' + lote.map(function (id) { return "'" + id + "' in parents"; }).join(' or ') + ')';
      let token = null;
      do {
        const args = { q: q, pageSize: 1000, fields: 'nextPageToken, files(id, name, mimeType, parents, modifiedTime)' };
        if (token) args.pageToken = token;
        const res = Drive.Files.list(args);
        (res.files || []).forEach(function (f) {
          const n = f.name || '';
          if (n.charAt(0) === '.') return;
          const p = (f.parents || []).filter(function (x) { return enLote[x]; })[0];
          if (!p) return;
          if (f.mimeType === 'application/vnd.google-apps.folder') {
            items.push({ i: f.id, n: n, p: p, d: 1 });
            sig.push(f.id);
          } else if (utilMime(f.mimeType, n)) {
            items.push({ i: f.id, n: n, p: p, m: new Date(f.modifiedTime).getTime() });
          }
        });
        token = res.nextPageToken || null;
      } while (token);
    }
    nivel = sig;
  }
  return { items: items, truncated: truncated };
}

function stat(id) {
  return { rev: archivo(id).getLastUpdated().getTime() };
}

/** Si se pasa `ifRev` y no ha cambiado, no devuelve el texto (BubiPad ya lo tiene). */
function read(id, ifRev) {
  const f = archivo(id);
  const rev = f.getLastUpdated().getTime();
  if (ifRev && rev === ifRev) return { unchanged: true, rev: rev };
  return {
    content: f.getBlob().getDataAsString('UTF-8'),
    rev: rev,
    name: f.getName()
  };
}

function readB64(id) {
  const f = archivo(id);
  const b = f.getBlob();
  return { b64: Utilities.base64Encode(b.getBytes()), mime: b.getContentType() };
}

/** Escribe solo si nadie lo ha cambiado desde `rev` (null = sobrescribir). */
function write(id, content, rev) {
  if (typeof content !== 'string') throw new Error('Falta el contenido.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const f = archivo(id);
    const actual = f.getLastUpdated().getTime();
    if (rev !== null && rev !== undefined && actual !== rev) {
      return { error: 'conflict', rev: actual };
    }
    f.setContent(content);
    return { rev: f.getLastUpdated().getTime() };
  } finally {
    lock.releaseLock();
  }
}

function create(parentId, name, content) {
  if (!name) throw new Error('Falta el nombre.');
  const p = carpeta(parentId);
  const mime = /\.(md|markdown)$/i.test(name) ? 'text/markdown' : MimeType.PLAIN_TEXT;
  const f = p.createFile(name, content || '', mime);
  return { id: f.getId(), rev: f.getLastUpdated().getTime() };
}

function mkdir(parentId, name) {
  if (!name) throw new Error('Falta el nombre.');
  const d = carpeta(parentId).createFolder(name);
  return { id: d.getId() };
}

/** Manda a la papelera (recuperable desde Drive durante 30 días). */
function trash(id) {
  const r = raiz();
  let it;
  try { it = DriveApp.getFileById(id); } catch (e) {
    try { it = DriveApp.getFolderById(id); } catch (e2) { throw new Error('notfound'); }
  }
  if (it.getId() === r.getId()) throw new Error('No se puede eliminar la carpeta raíz.');
  if (!dentro(it, r.getId())) throw new Error('fuera');
  it.setTrashed(true);
  return { ok: true };
}
