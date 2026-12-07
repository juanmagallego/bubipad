const CACHE_NAME = "bubipad-shell-v41";

// Recursos grandes y estables: se sirven desde caché (rápido) y se
// actualizan en segundo plano. Todo lo demás (el código de la app) se
// pide primero a la red, para no arrancar nunca con una versión vieja.
function isStaticAsset(url) {
  return (
    url.includes("/fonts/") ||
    url.includes("/dic/") ||
    url.includes("/icons/") ||
    url.includes("codicon.ttf")
  );
}
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./fonts.css",
  "./font-init.js",
  "./viewport-fix.js",
  "./storage-shim.js",
  "./onedrive.js",
  "./sw-register.js",
  "./manifest.webmanifest",
  "./autocorrect.json",
  "./vendor/monaco-bundle.js",
  "./vendor/monaco-bundle.css",
  "./vendor/editor.worker.js",
  "./vendor/assets/codicon.ttf",
  "./fonts/courier-prime-latin-400-normal.woff2",
  "./fonts/courier-prime-latin-400-italic.woff2",
  "./fonts/courier-prime-latin-700-normal.woff2",
  "./fonts/nanotype-mono-400-normal.woff2",
  "./fonts/source-serif-4-latin-400-normal.woff2",
  "./fonts/source-serif-4-latin-400-italic.woff2",
  "./fonts/source-serif-4-latin-700-normal.woff2",
  "./fonts/source-serif-4-latin-700-italic.woff2",
  "./fonts/nanotype-mono-400-italic.woff2",
  "./fonts/nanotype-mono-700-normal.woff2",
  "./fonts/nanotype-mono-700-italic.woff2",
  "./icons/bubipad-mascot.svg",
  "./icons/icon16.png",
  "./icons/icon48.png",
  "./icons/icon128.png",
  "./icons/icon192.png",
  "./icons/icon512.png",
  "./dic/index.json",
  // Los diccionarios (5,7 MB) ya no se precargan al instalar: se guardan en caché la primera vez que se usan.
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names.map((name) => (name !== CACHE_NAME ? caches.delete(name) : null))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // Nunca cachear llamadas a la API de GitHub: siempre red.
  if (req.url.includes("api.github.com")) return;
  // Ni la API de Drive (puente Apps Script): siempre red.
  if (req.url.includes("script.google.com") || req.url.includes("script.googleusercontent.com")) return;

  // Ni OneDrive (Microsoft Graph, inicio de sesión y descargas temporales): siempre red, sin tocar la petición.
  if (/(graph\.microsoft\.com|login\.microsoftonline\.com|\.1drv\.com|microsoftpersonalcontent\.com|\.sharepoint\.com|onedrive\.live\.com)/.test(req.url)) return;
  // Vuelta del inicio de sesión de Microsoft (?code=…&state=…): no cachear la página con el código de un solo uso.
  if (/[?&]code=/.test(req.url) && /[?&]state=/.test(req.url)) return;

  // Recursos estáticos pesados: caché primero, refresco en segundo plano.
  if (isStaticAsset(req.url)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            if (res && res.status === 200 && res.type === "basic") {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // Código de la app: red primero, caché como respaldo sin conexión.
  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
