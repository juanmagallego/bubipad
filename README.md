## Atajos de teclado

Los atajos son los mismos que en la versión de terminal de BubiPad, salvo los que el navegador reserva para sí. `Ctrl` equivale a `Cmd` en macOS. La pantalla de ayuda (botón `?`, o `Ctrl+Intro` y luego `?`) los lista todos.

En macOS no se capturan las combinaciones `Alt`+letra (con Opción el teclado escribe otros caracteres): ahí valen la tecla líder y el resto de atajos.

### Archivos y navegación

- Nueva nota: ya no se crea desde la web (solo desde la versión de terminal)
- `Ctrl+Intro` `y` — Exportar copia: guarda una copia en otro sitio **sin cambiar el destino** del archivo (un archivo de GitHub sigue guardándose en GitHub). Sin File System Access API (Safari/iPad) se descarga el archivo
- `Ctrl+Intro` `9` — Exportar a PDF (Archivo > Exportar a PDF…): abre el diálogo de impresión del navegador; elige «Guardar como PDF» y la carpeta. El PDF sale de la vista previa (texto real, seleccionable) y usa el nombre de la nota
- `Ctrl+S` — Guardar · `Ctrl+Shift+S` — Guardar como
- Clic en la pestaña activa cuando tiene cambios sin guardar (punto rojo) — Guardar (igual que `Ctrl+S`; en una pestaña inactiva el clic solo cambia de pestaña)
  - Mientras guarda, la pestaña cambia de color (según el tema) y el punto se pone ámbar y parpadea; al terminar vuelve a lo normal con el punto verde. Se ve durante un mínimo de ~0,7 s aunque el guardado local sea instantáneo. Lo mismo ocurre con `Ctrl+S` y «Guardar como»
- `Ctrl+O` — Buscar y abrir archivo por nombre
- `Alt+O` / `Ctrl+Shift+O` — Abrir archivo del ordenador
- `Ctrl+P` / `F9` / `Ctrl+Shift+F` — Mostrar u ocultar el explorador
- `Alt+H` — Abrir el archivo «home»
- `Ctrl+W` / `Ctrl+Shift+X` — Cerrar la pestaña actual
- `Ctrl+T` / `Ctrl+Shift+M` — Esquema del documento (en vista previa salta al título sin cambiar de modo)
- `Alt+R` — Panel de GitHub
- `Alt+M` o `F10` — Abre el menú (Archivo) o lo cierra si ya está abierto (`Alt+M` no funciona en macOS, como el resto de atajos `Alt`). Alternativa a `Esc` en Android, donde `Esc` hace de «Atrás» y cierra la app. También `Ctrl+Intro` y luego `Espacio` (o `Intro`).
- `Esc` — Cierra la ventana o el menú abiertos; si no hay ninguno, abre el primer menú (Archivo). Con un menú abierto: `←`/`→` cambian de menú, `↑`/`↓` (o `Inicio`/`Fin`) se mueven por las opciones, una letra salta a la opción que empieza por ella, `Intro` la ejecuta y `Esc` sale devolviendo el foco al editor. En el editor, `Esc` sigue siendo de Mónaco mientras haya abierto el buscador, las sugerencias o la paleta de comandos
- Esquema (`Ctrl+T`): el foco queda en el primer título; `↑`/`↓`, `Inicio`/`Fin` para moverse e `Intro` para saltar
- `F4` — Abrir el enlace bajo el cursor

### Cursor entre editores

Al abrir un archivo, el cursor queda al **inicio** del documento.

Al cambiar entre Mónaco, texto plano y vista previa (y entre pestañas), el cursor y la selección se mantienen en la misma línea y columna, también en archivos con final de línea de Windows (CRLF). Al pasar a la vista previa se muestra el bloque donde estaba el cursor; al volver desde ella, el cursor va al texto seleccionado o, si has desplazado la vista, al primer bloque visible.

### Pestañas e historial

- `Alt+RePág` / `Alt+AvPág` — Pestaña anterior / siguiente (también `Alt+←` / `Alt+→` fuera de macOS, y `Ctrl+Tab` si el navegador lo deja pasar)
- `Alt+1` … `Alt+8` — Ir a esa pestaña · `Alt+9` — la última
- `Alt+Shift+←` / `Alt+Shift+→` — Atrás / adelante en el historial de pestañas (en vista previa también `Retroceso` para ir atrás)

### Vista

- `Ctrl+E` — Alternar vista previa ↔ Mónaco (el botón del toolbar, el chip ■/□ y el menú Ver hacen lo mismo; el texto plano sigue en Ver y `Ctrl+R t`). También con el chip ■/□ de la barra de estado (■ amarillo = vista previa, □ = edición) y con los iconos del editor y del ojo de la barra de herramientas cuando ya están activos
- `Ctrl+Intro` y luego `l` — Tema claro/oscuro
- `Alt+=` / `Alt+−` — Aumentar / reducir el zoom (también `Ctrl+Shift+G` para aumentar)
- `e` en la vista previa — Editar

### Edición

- `Ctrl+B` / `Ctrl+I` (o `Alt+I`) — Negrita / cursiva · `Ctrl+K` — Insertar enlace (usa el portapapeles como URL)
- `:` — Selector de emojis (ya no tiene atajo `Alt+E`)
- `Alt+E` / `Alt+C` — Corrector en euskera / en español (también `Ctrl+R e` / `Ctrl+R c`)
- `Ctrl+U` — minúsculas → MAYÚSCULAS → Título → minúsculas (sobre la selección o la palabra bajo el cursor)
- `Ctrl+Shift+8` (o `Ctrl+Intro` `n`) — Poner o quitar viñetas/lista en todas las líneas seleccionadas: si todas ya son viñeta (`- `, `* `, `+ `, `- [ ] `) o lista numerada (`1. `), se quitan; si no, se añade `- ` a las que no la tienen (sin tocar las líneas vacías). Está también en Editar
- `Ctrl+J` — Unir líneas · `Ctrl+D` / `Ctrl+Shift+K` — Eliminar línea · `Ctrl+L` — Seleccionar línea
- `Ctrl+↑` / `Ctrl+↓` — Inicio / final del archivo (en macOS, `Cmd+↑/↓`)
- `Ctrl+Shift+←` / `Ctrl+Shift+→` — Seleccionar palabra a palabra (no cambia de pestaña ni salta de párrafo; en macOS también con `Ctrl`, no con `Cmd`)
- `Alt+↑` / `Alt+↓` o `Ctrl+Shift+↑` / `Ctrl+Shift+↓` — Mover línea · `Alt+Shift+↑` / `Alt+Shift+↓` — Duplicar línea (en Mónaco y en texto plano; no añade cursor). Varios cursores: `Alt`+clic
- `Alt+X` — Unicode ↔ carácter
- `Ctrl+F` / `Ctrl+H` — Buscar / reemplazar · `F3` / `Shift+F3` — Siguiente / anterior
- `F1` o `Ctrl+Shift+P` — Paleta de comandos de Monaco
- `Enter` en una lista (`- `, `* `, `1. `, `- [ ] `) — Continúa la lista; si el elemento está vacío, la termina. Con el cursor antes de la viñeta (o dentro de ella) solo abre una línea vacía encima y la viñeta se queda en su línea

### Corrector ortográfico

- `Alt+L` (o `F6`) — Idioma: español → euskera → ninguno. La app arranca sin corrector y el idioma elegido se mantiene durante la sesión
- `Ctrl+Intro` y luego `z` — Activar/desactivar el corrector
- `F7` / `Shift+F7` — Error siguiente / anterior
- `F8` o `Alt+Intro` — Sugerencias para el error bajo el cursor, con opciones para añadir la palabra al diccionario (se guarda en el navegador) o ignorarla en la sesión

### Tecla líder: `Ctrl+Intro` (o `Cmd+Intro`, `F2` o `Ctrl+Intro`), luego una letra

La líder es la misma en todos los sistemas y vale con `Ctrl` o con `Cmd`. En iPad/iPhone `Cmd+R` lo reserva el sistema (recarga la página y cierra la app instalada) y `Cmd+.` hace de `Esc`, por eso la líder es `Ctrl/Cmd+Intro` (en Mónaco tapa «insertar línea debajo»); en ordenador `Ctrl+Intro` / `Cmd+R` siguen funcionando como alias.

Al pulsarla aparece un aviso en la barra de estado esperando la siguiente tecla (4 segundos de margen, o `Escape` para cancelar):

- `s` guardar · `a` guardar como · `y` exportar copia · `o` abrir carpeta · `b` abrir archivo del ordenador
- `p` buscar archivo · `h` home · `g` panel de GitHub · `x` cerrar carpeta/repositorio · `q` cerrar pestaña
- `f` buscar · `r` reemplazar · `k` insertar enlace · `u` lista de enlaces de la nota (el esquema sigue en `Ctrl+T`)
- `m` editor (Mónaco) · `v` vista previa · `t` texto plano
- `e` corrector en euskera · `c` corrector en español (fijan el idioma; para quitarlo, `Alt+L` o `z`)
- `d` eliminar línea · `j` unir líneas · `w` minúsculas/MAYÚSCULAS/Título (la paleta de comandos sigue en `F1` / `Ctrl+Shift+P`)
- `l` tema · `i` idioma del corrector · `z` corrector sí/no · `+` / `-` zoom
- `↑` / `↓` mover línea · `Shift+↑` / `Shift+↓` duplicar línea arriba / abajo (alternativa a `Alt`, que da problemas en iPad)
- `<` / `>` (o `Inicio` / `Fin`) seleccionar desde el cursor hasta el inicio / el final del archivo (menú Ir › «Seleccionar hasta inicio / final»)
- `Espacio` o `Intro` abren el menú (Archivo) · `←` / `→` historial · `Tab` / `Shift+Tab` pestaña siguiente / anterior · `?` ayuda

### Cambios respecto a versiones anteriores

Para coincidir con la versión de terminal: `Ctrl+O` ahora busca archivo (antes abría carpeta; ahora es `Ctrl+Intro` `o`), `Ctrl+P` alterna el explorador (antes buscaba archivo), `Alt+H` abre «home» (antes `Ctrl+H`, que vuelve a ser «reemplazar» de Monaco), `Ctrl+D` elimina la línea (antes añadía la siguiente coincidencia a la selección; sigue disponible desde la paleta de comandos), `Ctrl+U` cicla mayúsculas/minúsculas/Título y `Ctrl+Shift+P` abre la paleta de comandos (antes reducía el tamaño de letra: ahora `Alt+−`).

### Notas sobre atajos reservados por el navegador

Algunas combinaciones (`Ctrl+N`, `Ctrl+O`, `Ctrl+P`, `Ctrl+W`, `Ctrl+T`, `Ctrl+Tab`, `Ctrl+H`...) coinciden con atajos que los navegadores reservan para sí mismos. En una pestaña normal pueden no llegar nunca a la aplicación. Dos formas de evitarlo:

- Instalar BubiPad como aplicación web (sin barra de navegador ni pestañas), donde estas combinaciones quedan libres.
- Usar siempre la tecla líder (`Ctrl+Intro` o `F2`), que no coincide con ningún atajo reservado conocido y ofrece una alternativa fiable para prácticamente todas las acciones.



## GitHub: uno o varios repositorios con el mismo token

En el panel de GitHub (icono del gato, `Alt+R`) basta con pegar el token y pulsar «Conectar»:

- Una vez guardado el token, el botón **GITHUB** de la pantalla de inicio hace directamente «Conectar y abrir» con las credenciales guardadas (si no hay token, o si falla la conexión, abre este panel). Para cambiar de token o de repositorios, usa el icono del gato de la barra o `Alt+R`.
- Al abrir repositorios, la barra lateral del explorador **no** se muestra sola: `Ctrl+P` / `F9` la alterna, y pasar el ratón por el borde izquierdo la muestra temporalmente.

- **Campo de repositorios vacío:** se abren todos los repositorios a los que da acceso el token (hasta 6, por orden alfabético, ignorando los archivados y prefiriendo aquellos en los que se puede escribir). Un token limitado a un solo repositorio (por ejemplo, solo KZ) abre solo ese, exactamente como antes. Un token con acceso a varios abre todos sin tener que elegir.
- **Lista explícita:** `usuario/Notas, usuario/KZ`. Se abren en el orden escrito; si alguno falla se avisa y se abren los demás.
- Con un solo repositorio el explorador es el de siempre (`GH: usuario/repo`). Con varios, cada repositorio es una carpeta de la raíz `GH: …`; su contenido se descarga la primera vez que se despliega (o al buscar archivos con `Ctrl+O`, que lista los archivos de todos los repositorios, una línea por archivo). El repositorio del archivo abierto aparece en la barra de estado, a la izquierda del chip ■/□.
- **Qué se abre solo:** con el campo vacío solo se abren repositorios **privados**, y nunca `bubipad`. Un repositorio público (o `bubipad`) solo se abre si lo escribes en el campo (`usuario/repositorio`) o si sigues un enlace a él desde una nota.
- **Orden de carga:** el repositorio **Notas** (el principal) se carga y se muestra siempre el primero, también cuando el token da acceso a más de seis (Notas nunca queda fuera del recorte). Se descarga nada más conectar, antes que cualquier otro, y la búsqueda de archivos (`Ctrl+O`) y «home» también recorren Notas primero.
- **Home:** se busca primero un archivo llamado exactamente `Home.md` (en cualquier repositorio, empezando por Notas); si no hay, el primero cuyo nombre empiece por «home» (`Home_ALEA.md`); si tampoco, cualquiera que contenga «home» en el nombre (`ALEA_Home.md`). A igualdad de criterio gana el más cercano a la raíz y, después, el repositorio Notas / el último usado. `Alt+H` sigue el mismo criterio.
- Los enlaces `[[nota]]` y los enlaces relativos se resuelven dentro del repositorio del archivo abierto. No se puede crear archivos ni eliminar en la raíz `GH:`, ni eliminar un repositorio entero.
- El token se guarda en el navegador. En un token «fine-grained», concede acceso solo a los repositorios que quieras ver.

## Sync: historial de versiones y conflictos (commits de GitHub)

Cada guardado en GitHub es un commit, así que GitHub ya guarda todas las versiones de cada archivo. BubiPad lo aprovecha de tres formas:

- **Fusión automática.** Si al guardar GitHub tiene una versión más nueva (editaste desde otro dispositivo), BubiPad trae esa versión y la de partida (la que tenía tu pestaña) y fusiona las tres por líneas. Si vuestros cambios no se pisan, se fusiona solo y se guarda con un commit «Fusión automática…»; no se pierde nada de ninguno.
- **Conflicto real.** Si tocasteis las mismas líneas, el autoguardado de ese archivo se pausa y GitHub no se modifica. El aviso ⇅ de la pestaña abre un panel con las diferencias y las opciones: *Fusionar y guardar* (si se puede), *Guardar la mía*, *Usar la de GitHub* (Ctrl+Z recupera tu texto) o abrir el historial. Lo que no elijas sigue en el historial de commits.
- **Historial del archivo** (Sync › «Historial del archivo…»): los últimos 30 commits del archivo abierto, con fecha, autor y mensaje. Al pulsar uno se ven las diferencias respecto a lo que tienes y se puede **Restaurar**: la versión se carga en el editor y se guarda como un commit nuevo (restaurar no reescribe nada).

**Commits agrupados por inactividad.** Para que el historial no se llene de un commit cada 2 minutos, mientras sigues editando un archivo los autoguardados se agrupan en **un solo commit** (el de la primera vez que se guardó en esa tanda). La tanda se cierra tras **10 minutos sin guardar** ese archivo (`BP_GH_GROUP_IDLE_MS`), al guardar con un mensaje especial (fusión, restaurar, sobrescribir) o en cuanto alguien añade otro commit encima: nunca se toca un commit ajeno. Técnicamente, la punta de la rama se reescribe con un push forzado, así que **no funciona en ramas protegidas** que prohíban force-push; en ese caso, tras dos fallos, BubiPad vuelve a hacer un commit por guardado.

Los mensajes de commit indican el dispositivo («Editar Nota.md desde BubiPad (iPad)») para saber desde dónde se hizo cada cambio. El historial solo existe para archivos de GitHub; Drive conserva su aviso ⇅ de siempre.

## OneDrive (alternativa, desde el menú Sync)

OneDrive es otra opción de nube, igual que GitHub y Drive: **Sync › Abrir carpeta de OneDrive…** (o el botón de nube de la barra cuando OneDrive es el servicio activo). La app arranca con el **último servicio que usaste** (ver «Última nube usada»). Funciona como Drive (explorador, autoguardado, avisos de conflicto con el eTag, enlaces, wikilinks e imágenes), pero la app habla directamente con Microsoft Graph con inicio de sesión OAuth (código + PKCE); no hace falta servidor ni script. El código está en `onedrive.js`.

**Registro en Azure (una vez):** Entra › Registros de aplicaciones › Nuevo registro, con cuentas «de cualquier directorio y cuentas Microsoft personales». Autenticación › plataforma **Aplicación de página única (SPA)** con la URI de redirección que muestra el panel de BubiPad (p. ej. `https://juanmagallego.github.io/bubipad/`, con la barra final). Permisos de Microsoft Graph delegados: `Files.ReadWrite.All` (más `offline_access`, `openid`, `profile`); el `.All` es lo que permite abrir carpetas que otras personas comparten contigo. Si venías de una versión anterior (con `Files.ReadWrite`), añade ese permiso en Azure y vuelve a pulsar «Conectar y abrir» para consentirlo. En cuentas de empresa puede requerir consentimiento del administrador.

**Conectar:** pega el *ID de aplicación (cliente)*, opcionalmente una carpeta raíz (p. ej. `Notas`; vacío = todo tu OneDrive; la carpeta debe existir) y pulsa **Conectar y abrir**. Te lleva a Microsoft y vuelve a BubiPad con la carpeta abierta.

- **Sesión:** Microsoft limita a 24 h el token de las apps web. Si OneDrive fue el último servicio usado, al arrancar la app renueva la sesión sola (va a Microsoft con `prompt=none` y vuelve) y abre la carpeta sin que pulses nada. Solo si Microsoft exige iniciar sesión a mano queda el aviso en ámbar y basta con pulsar el botón de nube (o «Conectar y abrir»). La renovación automática se intenta una vez (y no más de una vez por minuto; tras un fallo, no antes de 10 min) para no entrar nunca en un bucle de redirecciones. Los cambios sin subir se conservan en el navegador.
- **Arranque:** siempre vuelve GitHub (o Drive si no hay token de GitHub). OneDrive solo se abre solo al volver de la página de inicio de sesión. Una pestaña de OneDrive que quede abierta tras reiniciar solo se guarda cuando vuelvas a abrir OneDrive desde el menú (cada pestaña solo se guarda en su propio servicio).
- Se listan `.md`, `.txt`, texto e imágenes; no los cuadernos de OneNote. Los accesos directos a carpetas y archivos compartidos se abren como carpetas normales (la app trabaja contra el drive de su propietario); eliminar uno quita solo el acceso directo de tu OneDrive, nunca el original. Eliminar lo demás manda a la papelera de OneDrive.
- **Sync › Olvidar credenciales de OneDrive** borra el ID y los tokens de este navegador.

## Google Drive: una carpeta con tu propio script (URL + clave)

Funciona igual que GitHub: pegas unas credenciales, se guardan en el navegador y la carpeta se abre en el explorador. En vez de un token, se usan la **URL** y la **clave** de un pequeño script de Google Apps Script que corre con tu cuenta (`drive-bridge/Code.gs`). No hace falta Google Cloud ni verificación de la app, y no caduca.

**Preparación (una vez, ~3 minutos)**

1. En https://script.new pega `drive-bridge/Code.gs` y cambia `CLAVE` por una cadena larga y aleatoria. Opcional: pon en `CARPETA_RAIZ` el ID de la carpeta a la que quieres limitar BubiPad (vacío = todo «Mi unidad»).
2. Ejecuta la función `autorizar` y concede el permiso de Drive (es tu script: «Configuración avanzada» → «Ir a…»).
3. Implementar → Nueva implementación → **Aplicación web** → Ejecutar como: **Yo** · Acceso: **Cualquier usuario**. Copia la URL (`…/exec`).
4. En BubiPad: menú **Sync › «Abrir carpeta de Google Drive…»** → pega URL y clave → «Conectar y abrir». El botón de nube de la barra abre el panel del servicio activo (GitHub, Drive u OneDrive); también está en Sync › «Abrir repositorio de GitHub…» (`Alt+R`).

**Uso**

- **Última nube usada:** BubiPad recuerda cuál de las tres nubes (GitHub, Drive u OneDrive) conectaste por última vez y arranca con esa. Si cierras la carpeta a propósito (Archivo › Cerrar carpeta), no se reabre sola al siguiente arranque, pero el botón de nube sigue mostrando ese servicio. La primera vez tras actualizar (sin dato guardado) se mantiene el orden de antes: GitHub si hay token, si no Drive.
- **Pestañas de ambos a la vez:** una pestaña solo se guarda en su propio servicio; abrir Drive sustituye al explorador de GitHub y viceversa, pero las pestañas ya abiertas siguen siendo de donde vinieron.
- **Arranque rápido:** el árbol de Drive se guarda en el navegador; al abrir se pinta al instante, se abre «home» y el árbol real se refresca en segundo plano. Los cambios se suben ~4 s después de dejar de escribir.
- **Más velocidad (opcional):** actualiza `drive-bridge/Code.gs` (reimplementar con «Nueva versión») y, para listar el árbol más rápido, activa el servicio «Drive API» v3 en Apps Script y vuelve a ejecutar `autorizar`.
- **Tab tras una palabra** (2+ letras): lista de palabras del documento que empiezan igual (Tab/Intro elige la primera, 1–9 elige por número). Sin coincidencias, Tab sangra como siempre.
- **Pantalla de inicio:** ARCHIVO · HOME · DRIVE · SALIR. El enlace DRIVE conecta con lo guardado (y abre el «home» si no hay pestañas).
- **Punto de color del icono de GitHub (junto al botón de guardar):** verde = conectado a GitHub o Drive (el autoguardado está activo: cada 2 minutos, al perder el foco y al cerrar la pestaña); ámbar = aviso (archivo modificado desde otro sitio, no se pudo guardar, o credenciales guardadas sin conectar); azul = carpeta local abierta; rojo = sin carpeta. El texto al pasar el ratón por encima lo explica.
- Solo hay un explorador a la vez: abrir Drive sustituye al de GitHub y viceversa.
- El explorador muestra el árbol bajo la carpeta raíz del script (archivos de texto/Markdown e imágenes). Se guarda automáticamente como con GitHub (cada 120 s, al perder el foco y con `Ctrl+S`).
- **Conflictos:** cada archivo guarda su fecha de modificación en Drive (hace el papel del `sha` de GitHub). Si alguien lo cambió desde otro sitio, el autoguardado se pausa y el aviso ⇅ de la pestaña permite sobrescribir con tu versión.
- Eliminar manda el archivo a la **papelera de Drive** (recuperable). Los enlaces relativos, `[[wikilinks]]` e imágenes se resuelven dentro de la carpeta de Drive.
- Los archivos nativos de Google (Docs, Hojas…) no se listan; sí los `.md` y `.txt` subidos a Drive.
- Si cambias `Code.gs`, hay que volver a implementar con una **nueva versión** (la URL no cambia).
- **Seguridad:** quien tenga URL + clave puede leer y escribir en la carpeta raíz. Trátalas como una contraseña y limita `CARPETA_RAIZ`. Se guardan en el navegador, como el token de GitHub.

# Diccionarios incluidos en la app

BubiPad busca aquí, en `dic/index.json`, la lista de diccionarios Hunspell
disponibles "de fábrica" (sin necesidad de elegir una carpeta local, algo
que iOS no permite). Se cargan por `fetch()` desde el propio origen de la
app, así que funcionan igual en escritorio, Android e iOS, y quedan
cacheados por el Service Worker para uso sin conexión tras la primera carga.

## Formato de `index.json`

```json
[
  { "id": "es_ES", "label": "Español (España)" },
  { "id": "en_US", "label": "English (US)" }
]
```

Para cada entrada, la app pide `dic/<id>.aff` y `dic/<id>.dic` (mismo
formato que usan LibreOffice/Firefox). Si quieres apuntar a otros nombres
de fichero puedes añadir `"aff"` y `"dic"` con rutas explícitas:

```json
{ "id": "fr_FR", "label": "Français", "aff": "dic/fr/fr_FR.aff", "dic": "dic/fr/fr_FR.dic" }
```

## Añadir un idioma nuevo

1. Copia el par `<idioma>.aff` + `<idioma>.dic` en esta carpeta (los mismos
   ficheros que usan LibreOffice o Firefox; por ejemplo, desde
   https://github.com/LibreOffice/dictionaries).
2. Añade una entrada en `index.json`.
3. Sube los cambios al repositorio de GitHub del que se sirve la app
   (GitHub Pages u otro hosting estático): al estar dentro del propio
   repo, no hace falta tocar la Content-Security-Policy ni pedir permisos
   de sistema de archivos.

## Diccionarios incluidos por defecto

`es_ES` y `en_US` provienen de LibreOffice/dictionaries
(https://github.com/LibreOffice/dictionaries), con licencia GPLv3 / LGPLv3
/ MPL a elección del usuario. Ver `README_es_ES.md` y `README_en_US.txt`
para más detalle.

## La carpeta local sigue disponible

En navegadores de escritorio compatibles con la File System Access API
(Chrome, Edge...) el botón "Elegir carpeta de diccionarios" del selector
de idioma sigue funcionando igual que antes, como opción adicional para
diccionarios propios sin tener que republicar la app. En iOS ese botón se
oculta automáticamente porque el navegador no soporta esa API.


## Menús y botones

La barra superior tiene los menús **Archivo, Editar, Ver, Ir, Sync, EU/ES y Ayuda**; todas las funciones están en ellos. Debajo quedan solo los botones más habituales: mostrar/ocultar el explorador de archivos (resaltado cuando está visible; `Ctrl+P`), el **botón de nube** (su icono cambia según el servicio activo —GitHub, Drive u OneDrive— y su punto de color indica el estado: verde conectado, azul carpeta local, ámbar aviso o sesión caducada, rojo sin carpeta; la pantalla de inicio muestra el mismo botón con su punto y conecta con ese servicio), guardar, buscar archivo (icono de carpeta), mover línea (↑/↓), esquema del documento (icono de jerarquía), buscar, vista previa/edición, EU, ES y, al final, borrar línea. «Cerrar todas las pestañas» está en Archivo. El menú Ir ya no tiene «Atrás / Adelante en el historial» (los atajos siguen funcionando). Los archivos se abren en Mónaco (en el móvil —iPhone/Android, no iPad—, en texto plano, para poder seleccionar el texto con normalidad; también al volver de la vista previa); la vista previa y el otro modo de edición se eligen desde Ver. Al abrir no se busca ningún archivo «home»: sin archivos abiertos se muestra el logotipo y cuatro enlaces (Archivo = buscar, Home = siempre en vista previa, GitHub y Salir). Desde la vista previa, los enlaces a otras notas las abren también en vista previa hasta que pases a edición (doble clic, menú Ver o chip ■/□). El menú Editar incluye Copiar, Cortar y Pegar; las operaciones con líneas están en Ir, tras «Ir a la línea». El corrector arranca desactivado; los botones ES y EU fijan cada idioma y el ciclo ES → EU → ninguno está en el menú EU/ES (y en `Alt+L`). Monaco no resalta corchetes, paréntesis ni otros elementos de código, y tampoco cierra solo corchetes, paréntesis, comillas ni otros pares.


## Autocorrección

BubiPad sustituye ciertos textos mientras escribes. Las sustituciones están en **`autocorrect.json`**, junto a `index.html`, con el formato de los snippets de VS Code. Para añadir o cambiar una, edita ese archivo en el repositorio de la app y súbelo (la app lo lee al arrancar; recarga la página tras cambiarlo).

```json
{
  "Guion largo": { "prefix": "--", "body": "—", "expand": "next" },
  "Comilla de apertura": { "prefix": "\"ii", "body": "“" },
  "Comilla de cierre": { "prefix": "\"dd", "body": "”" }
}
```

- `prefix` — lo que se escribe (una cadena, o una lista de cadenas para varios disparadores). No puede contener saltos de línea.
- `body` — lo que lo sustituye (una cadena, o una lista de líneas). `$0` marca dónde queda el cursor.
- `expand` (opcional) — `"type"` (por defecto): sustituye en cuanto se escribe el último carácter del `prefix`. `"next"`: espera a la tecla siguiente y solo sustituye si el `prefix` no forma parte de una serie más larga; por eso `--` da `—` pero `---` (línea horizontal, tablas, cabecera YAML) no se toca.
- `description` y cualquier otro campo se ignoran: sirven para anotar.
- Si hay varios `prefix` que encajan, gana el más largo.
- No se aplica dentro de bloques de código (` ``` `) ni de código en línea (`` ` ``).
- Cada sustitución es un paso de deshacer independiente: `Ctrl+Z` devuelve el texto tal como lo escribiste.
- Funciona en Mónaco y en texto plano. Si `autocorrect.json` no se puede leer o está mal formado, se usan las tres sustituciones de arriba.

## iPad: altura y desplazamiento con teclado físico

Al escribir en el iPad con teclado físico, iOS desplazaba el documento para
mostrar el cursor y la app quedaba subida, con un hueco negro debajo. Ahora:

- `#app` está anclada al viewport (`position: fixed`) y `html`/`body` no hacen scroll.
- `viewport-fix.js` devuelve a 0 cualquier desplazamiento que iOS intente y solo
  reduce la altura si hay un teclado en pantalla real (la barra de atajos del
  teclado físico se ignora).
- `sw.js` sube la caché a `v30` e incluye `viewport-fix.js`.
