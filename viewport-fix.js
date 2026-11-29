// Arreglo de altura/desplazamiento en iPadOS (y otros navegadores móviles).
//
// Problema: al escribir con teclado físico en el iPad, iOS enfoca el textarea
// oculto de Monaco, muestra la barra de atajos y desplaza el documento (o algún
// contenedor con overflow:hidden) para "ver" el cursor. La app queda subida y
// se ve un hueco negro debajo del editor.
//
// Solución:
//  1. Vigilar los desplazamientos y devolverlos a 0 (la app nunca debe scrollear).
//  2. Solo reducir la altura de la app si hay un teclado en pantalla de verdad
//     (el viewport pierde mucha altura). La barra de atajos del teclado físico
//     resta poco y se ignora.
// Se carga antes que el bundle; la CSP no permite scripts en línea.
(function () {
  "use strict";

  var root = document.documentElement;
  var vv = window.visualViewport;
  var KEYBOARD_MIN_PX = 150; // por debajo: barra de atajos / barras del navegador
  var raf = 0;

  // Contenedores que nunca deben tener scroll propio.
  function isLocked(el) {
    if (!el || el === document || el === window) return false;
    if (el === document.documentElement || el === document.body) return true;
    var id = el.id;
    if (id === "app" || id === "workspace" || id === "main-panel" || id === "editor") return true;
    return !!(el.classList && (el.classList.contains("monaco-editor") ||
                               el.classList.contains("overflow-guard")));
  }

  function resetScroll() {
    var se = document.scrollingElement || root;
    if (se.scrollTop || se.scrollLeft) { se.scrollTop = 0; se.scrollLeft = 0; }
    if (document.body.scrollTop || document.body.scrollLeft) {
      document.body.scrollTop = 0; document.body.scrollLeft = 0;
    }
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  }

  function fit() {
    raf = 0;
    var lost = vv ? window.innerHeight - vv.height - vv.offsetTop : 0;
    var keyboardUp = vv && lost > KEYBOARD_MIN_PX;
    if (keyboardUp) {
      // Teclado virtual real: la app ocupa solo la parte visible.
      root.style.setProperty("--app-h", vv.height + "px");
      root.style.setProperty("--app-top", vv.offsetTop + "px");
    } else {
      // Teclado físico (o ninguno): la app ocupa todo el viewport.
      root.style.removeProperty("--app-h");
      root.style.removeProperty("--app-top");
    }
    resetScroll();
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(fit);
  }

  // Scroll programático de iOS sobre cualquier contenedor bloqueado
  // (los eventos de scroll no burbujean: se capturan).
  document.addEventListener("scroll", function (e) {
    var t = e.target;
    if (t === document || isLocked(t)) {
      if (t !== document && (t.scrollTop || t.scrollLeft)) { t.scrollTop = 0; t.scrollLeft = 0; }
      schedule();
    }
  }, true);

  if (vv) {
    vv.addEventListener("resize", schedule);
    vv.addEventListener("scroll", schedule);
  }
  window.addEventListener("resize", schedule);
  window.addEventListener("orientationchange", function () { setTimeout(schedule, 300); });
  window.addEventListener("pageshow", schedule);
  document.addEventListener("visibilitychange", schedule);
  // Al soltar el foco iOS tarda un poco en devolver el viewport.
  document.addEventListener("focusin", function () { setTimeout(schedule, 50); setTimeout(schedule, 400); });
  document.addEventListener("focusout", function () { setTimeout(schedule, 100); setTimeout(schedule, 500); });

  schedule();
})();
