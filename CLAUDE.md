# CLAUDE.md

Guía de trabajo para Claude Code en este repositorio.

> Este archivo no lleva números de línea a propósito. Los que había quedaron obsoletos con el
> primer cambio y no había forma de notarlo. Se referencia por nombre de archivo y de función.

## Qué es

App web de diagnóstico de madurez financiera según la metodología F3M. Puntúa las subcapacidades de
9 dominios financieros en tres palancas (Procesos, Tecnología, Organización) y genera dashboard,
heatmap y roadmap priorizado.

La usan consultores **delante del cliente**, en talleres y sesiones de scoring. Ese contexto manda:
un fallo silencioso en una sesión con cliente cuesta más que cualquier deuda técnica.

## Cómo ejecutarlo

```powershell
python -m http.server 8000
```

Y abrir `http://localhost:8000/`.

**Hace falta un servidor.** `app.js` se carga como módulo ES y hace `fetch()` del catálogo de
dominios y de los JSON de datos, así que abrir `index.html` con `file://` falla por CORS. La propia
app lo dice en su mensaje de error de arranque.

**No hay `npm install`, ni build, ni watch, ni `package.json`.** Se edita el archivo y se recarga el
navegador. Cualquier servidor estático equivalente sirve.

## Arquitectura

| Archivo | Rol | Líneas |
|---|---|---|
| `index.html` | Maquetación, `<template>` de la tarjeta de assessment, modales | 1.733 |
| `tema.js` | Resuelve tema y densidad **antes del primer pintado**. Síncrono en `<head>` | 59 |
| `arranque.js` | Pide ya los tres JSON del arranque y **dice en pantalla si la aplicación no llega a arrancar**. Síncrono en `<head>` | 111 |
| `sw.js` | **El service worker**: guarda la herramienta en el navegador para abrirla sin red | 172 |
| `app.js` | Raíz de composición: `init()`, el cableado y el escenario | 2.265 |
| `app/estado.js` | El estado compartido y las constantes que lo describen | 249 |
| `app/avisos.js` | El banner de avisos y el diálogo de confirmación | 552 |
| `app/almacenamiento.js` | `localStorage`, que puede fallar y no es motivo para caerse | 111 |
| `app/preferencias.js` | Tema y densidad, y la paleta de los gráficos por tema | 260 |
| `app/graficos.js` | Los seis radares de Chart.js, a dónde lleva pulsar sus ejes y el del resumen | 905 |
| `app/metricas.js` | El motor atado al estado: objetivos por dominio y caché | 202 |
| `app/dominios.js` | El catálogo, la carga de los nueve dominios y el conmutador | 623 |
| `app/filtros.js` | Los tres filtros y el ámbito de datos que sale de ellos | 381 |
| `app/subcapacidad.js` | Leer los campos de una subcapacidad, que llegan en dos formas | 88 |
| `app/escenario.js` | Un escenario como dato: leerlo, volcarlo y volver a armarlo | 440 |
| `app/firebase.js` | La conexión: configuración, referencia y límite de espera | 220 |
| `app/identidad.js` | La sesión anónima y el nombre de quien edita | 249 |
| `app/copias.js` | **Si el trabajo local tiene copia.** Cuándo fue la última y el punto del aviso | 143 |
| `app/indicador.js` | **El chip de guardado.** La única señal de si el trabajo está a salvo | 158 |
| `app/persistencia.js` | **Guardar y recibir.** Escrituras granulares y suscripción remota | 1.024 |
| `app/repintado.js` | El cortacircuitos, para no cerrar un ciclo con el orquestador | 40 |
| `app/sin-conexion.js` | Registra `sw.js` y avisa cuando se va la red, diciendo qué sigue funcionando | 89 |
| `app/movimiento.js` | **El movimiento**: cifras que cuentan, barras que se deslizan, paneles que se despliegan | 380 |
| `app/edicion.js` | Los campos de texto de una subcapacidad: guardado diferido y freno de cierre | 167 |
| `app/impresion.js` | **Ctrl+P**: la vista abierta en papel, en claro y con una línea que dice de quién es | 128 |
| `app/logo.js` | **El logo del cliente**: elegirlo, reducirlo a lo que admiten las reglas y enseñarlo | 176 |
| `app/dominios-del-cliente.js` | **Los dominios del cliente**: elegir cuáles de los nueve aplican y decirlo en pantalla | 233 |
| `app/celdas.js` | Los fragmentos de HTML que comparten varias vistas, fichas de IA incluidas | 454 |
| `app/modales.js` | Los criterios F3M y la ficha de caso de IA, con su foco | 250 |
| `app/informe.js` | Lo que la aplicación le pasa al informe, al resumen, a la preparación y al acta | 1.026 |
| `app/buscador.js` | El buscador de Ctrl+K: un `<dialog>` que lleva a cualquier subcapacidad | 197 |
| `app/exportar.js` | **«Exportar Excel»**: el Excel y el CSV del dominio o de todo el proyecto, y su menú | 293 |
| `app/taller.js` | **El modo taller**: una subcapacidad a pantalla completa, para proyectar | 1.304 |
| `app/guia.js` | **La guía de scoring del taller**: la rúbrica de las tres palancas en el sitio de los niveles | 128 |
| `app/apertura.js` | **La apertura del taller**: la primera pantalla del modo taller, con la escala y el objetivo | 155 |
| `app/proximos-pasos.js` | **Los próximos pasos acordados**: la pantalla que sigue al cierre, y su guardado | 285 |
| `app/cierre.js` | **El cierre del taller**: la última pantalla del modo taller, con las cifras del acta | 224 |
| `app/biblioteca.js` | **La biblioteca de IA**: la carga y el visor que abre «Más información» | 436 |
| `app/coherencia.js` | **Los avisos de coherencia**: la franja de la tarjeta y la lista «Revisar antes del acta» | 257 |
| `app/rellenar.js` | **Preparar con la documentación y rellenar desde la grabación**: las instrucciones para la IA y la revisión fila a fila | 967 |
| `app/vistas/overview.js` | Los nueve dominios a la vez. **La vista que no aplica filtros** | 421 |
| `app/vistas/dashboard.js` | El dominio abierto: KPIs, titulares y tabla resumen | 228 |
| `app/vistas/assessment.js` | Puntuar, con la captura y restauración de foco | 1.543 |
| `app/vistas/heatmap.js` | Una fila por capacidad, desplegable a subcapacidad, que lleva a su tarjeta | 323 |
| `app/vistas/roadmap.js` | Las iniciativas y sus campos editables, con guardado diferido | 437 |
| `app/vistas/ia.js` | La pestaña IA: biblioteca y catálogo de casos. **Tampoco aplica filtros** | 697 |
| `styles.css` | Estilos, tokens de color y escalas de tipografía y densidad | 9.018 |
| `core/calculo.js` | **Motor de cálculo F3M.** Reglas de negocio puras | 540 |
| `core/objetivos.js` | **Objetivos por capacidad y palanca.** La mitad de todo gap | 137 |
| `core/coincidencias.js` | **Reconocer el trabajo guardado.** Si falla, se pierde en silencio | 259 |
| `core/escenario.js` | **Contrato de un escenario.** Espejo de `database.rules.json` | 704 |
| `core/exportacion.js` | Las filas de la exportación: el CSV para Excel en español, con su protección de fórmulas, y las hojas del Excel | 526 |
| `core/xlsx.js` | **Un .xlsx escrito a mano**: el ZIP, los estilos y las hojas, sin librería | 467 |
| `core/presentacion.js` | Escapado, formato de números y fechas, y colores de marca | 295 |
| `core/busqueda.js` | Qué subcapacidades casan con lo que se escribe, y qué resaltar | 152 |
| `core/biblioteca.js` | **Dónde está cada caso.** Referencias comprobadas, etiquetas y filtros | 510 |
| `core/coherencia.js` | **Las reglas de coherencia** de una subcapacidad y sus umbrales | 220 |
| `core/propuesta.js` | **Leer lo que contesta la IA**, antes y después de la sesión: el bloque `f3m-propuesta-1`, compararlo y la nota | 688 |
| `informe/pdf.js` | **El informe.** Orquestador: qué diapositivas y en qué orden | 504 |
| `informe/secciones.js` | Una función por diapositiva | 1.472 |
| `informe/graficos.js` | Primitivas SVG puras: bullet, anillo, escala de madurez | 316 |
| `informe/estilos.js` | La paleta del informe y su hoja de estilos | 1.110 |
| `informe/desbordes.js` | Mide si una diapositiva recorta. Con `?comprobar=desbordes` | 115 |
| `informe/preparacion.js` | **La preparación del taller**: el documento que el cliente recibe antes | 664 |
| `informe/acta.js` | **El acta del taller**: lo que el cliente recibe después, con lo puntuado y las notas | 798 |
| `informe/resumen.js` | **El resumen de una página**: la función financiera en una diapositiva, para el comité | 573 |
| `informe/instrucciones.js` | **Las instrucciones para la IA** de un dominio, las previas y las de después, en Markdown | 386 |
| `tests/` | Pruebas de `core/`, de `informe/` y del espejo con las reglas | — |
| `.github/workflows/` | CI: las pruebas y `check_domains_sync.py` en cada PR | — |
| `data/domains.json` | **Fuente única de la lista de dominios** | — |
| `data/domains/*.json` | Datos del assessment, un archivo por dominio | — |
| `data/casos-ia.json` | **Fuente única de los 100 casos de uso de IA**, sus dos etiquetas y su fuente | — |
| `data/biblioteca.json` | **Fuente única de la biblioteca de IA**: los documentos y sus páginas | — |
| `biblioteca/` | Los documentos de la biblioteca. **Públicos**, como el repositorio. Ver su `LEEME.md` | — |
| `database.rules.json` | Reglas de seguridad de la Realtime Database | — |
| `scripts/*.py` | Conversión Excel→JSON, verificación, migración, rotación | — |
| `scripts/check_module_version.py` | Que todos los módulos se pidan con la misma `?v=`, que `index.html` los precargue todos y que `arranque.js` adelante los datos que pide el arranque. **En CI** | — |
| `scripts/check_modules.py` | Que cada import encuentre su export y no quede un nombre sin declarar en `app/`. **En CI** | — |
| `vendor/` | Chart.js, servido desde aquí y no desde un CDN. **Se versiona** | — |
| `SECURITY.md` | Modelo de amenazas, qué protege y qué no, y los procedimientos | — |

La regla de reparto: **en `core/` no hay DOM, ni Firebase, ni estado global, ni nada de fuera de
`core/`.** Todo son funciones puras, y por eso se pueden probar sin levantar la aplicación. `app.js`
es quien conoce el estado y le pasa a `core/` lo que necesita.

Los módulos de `core/` **sí se importan entre sí**. La regla decía "ni imports" a secas, y con ella
la validación de un score estaba escrita tres veces y `core/escenario.js` tenía que pedirle a
`app.js` que le inyectara cómo serializar los objetivos — la dependencia del revés, porque esa
función también era pura y solo vivía en el sitio equivocado. Importar dentro de `core/` no rompe lo
que la regla protegía: se siguen probando sin navegador.

Flujo de arranque, en `init()` de `app.js`:

```
<html data-arranque>             // la señal que busca arranque.js; ver «Si no arranca, se dice»
  → cacheElements() → bindGlobalEvents() → setInitialLoading(true) → showScenarioModeNotice()
  → cargarCatalogoDeCasosDeIa()  // data/casos-ia.json; si falla, se sigue sin fichas
    + cargarBiblioteca()         // data/biblioteca.json; si falla, sin «Más información»
    + cargarCatalogoDeDominios() // los tres a la vez; este pinta el conmutador
  → loadCoreDomains()            // Promise.allSettled de los 9; se piden sin esperar a las fichas
  → setActiveDomain("fpa")
  → applyStoredScenario()        // copia local de localStorage
  → inicializarIdentidad()       // signInAnonymously, solo si hay ?scenario= (el SDK se pidió al empezar)
  → initializeSharedScenario()   // lee Firebase, aplica lo remoto, se suscribe
  → volverAlDominioDeEstaPestana() // al recargar, el dominio en el que se estaba
  → populateCapacityFilter() → renderAll() → volverALaPosicion()
```

Dependencias de terceros, sin bundler:

- **Chart.js 4.5.0** desde `vendor/chart.umd.min.js` (al final de `index.html`) — radares por
  capacidad. **No va por CDN a propósito**: una red de cliente que filtre cdnjs dejaba los radares
  sin pintar y el PDF entregable con tres huecos. `vendor/LEEME.md` explica el porqué y cómo se
  actualiza.
- **Firebase Realtime Database y Auth 12.15.0** desde `gstatic.com`. Este sí sigue siendo externo:
  son ~500 KB en tres módulos con imports relativos entre ellos, y `gstatic` tiene que funcionar de
  todas formas para que funcione la base de datos. **Pero se descarga con `import()` y solo con
  `?scenario=`**, desde `conectarFirebase()` en `app/firebase.js`. Con un import estático, una red
  que bloqueara `gstatic` dejaba la herramienta en «Cargando assessment» para siempre, también en
  modo local. Nada fuera de `app/firebase.js` importa de `gstatic`: el SDK se pide por
  `conectarFirebase()` o `getConexion()`, y «estoy en un escenario compartido» se pregunta con
  `enEscenarioCompartido`, no con si hay referencia — un escenario cuyo SDK no ha llegado no es
  modo local.

### `app/` es el reparto de `app.js`

`app.js` es la raíz de composición; todo lo demás vive en `app/`: los diecisiete módulos de
infraestructura —estado, avisos, almacenamiento, preferencias, gráficos, métricas, dominios,
filtros, subcapacidad, escenario, Firebase, identidad, indicador, copias, persistencia,
repintado y edición—, las
vistas en `app/vistas/`, `app/celdas.js` con lo que comparten, `app/modales.js`, `app/informe.js`,
`app/biblioteca.js`, `app/buscador.js`, `app/exportar.js`, `app/logo.js`, `app/dominios-del-cliente.js`, `app/sin-conexion.js`, `app/movimiento.js`, `app/impresion.js`, `app/taller.js`,
`app/apertura.js`, `app/guia.js`, `app/cierre.js`, `app/proximos-pasos.js`, `app/coherencia.js` y `app/rellenar.js`. Lo nuevo nace ya en `app/`, no en
`app.js`. Mover código entre módulos se verifica igual que un refactor: consola en silencio, las pruebas, el informe y el A/B contra
`main` sobre los nueve dominios.

Dos reglas que han salido del propio reparto y conviene respetar:

- **De `app/estado.js` solo salen objetos y colecciones, nunca valores sueltos.** En módulos ES se
  puede *leer* lo que otro módulo exporta pero no se le puede asignar: `state.activeDomainId = "x"`
  vale desde cualquier sitio, `vistaActiva = "roadmap"` no compila. Los valores sueltos que de
  verdad cambian se quedan en el módulo que los gobierna y salen por una función de lectura.
- **Lo que necesite repintar, que lo reciba inyectado.** `app/preferencias.js` no importa
  `renderAll`: se lo pasan una vez al arrancar. Importarlo crearía un ciclo con el orquestador de
  vistas, y un ciclo que hoy funciona por cómo se *hoistean* las funciones es una trampa para quien
  lo toque mañana.

En `app.js` se queda lo que de verdad es raíz de composición: `init()`, `cacheElements()`,
`bindGlobalEvents()`, `renderAll()`, el conmutador de vistas y el escenario —importar, exportar,
crear y restaurar—. El cruce con el orquestador se resolvió con `app/repintado.js`, que es por
donde `app/vistas/assessment.js` pide repintar en vez de llamar a `renderAll()`.

Y una regla más, que salió de repartir las vistas: **lo que use más de una vista no puede quedarse
en `app.js`.** `app/` no puede importar de `app.js` sin cerrar un ciclo con el orquestador, así que
va a `app/celdas.js`. Medir qué comparten antes de mover nada es lo que hace barata cada tanda.

### La versión va en cada import, y el CI lo comprueba

`index.html` carga `styles.css`, `tema.js` y `app.js` con `?v=N`, y ese número existe por un motivo
concreto: GitHub Pages sirve cada archivo con su propia caché, así que tras desplegar puede darse la
mezcla «HTML nuevo + JavaScript viejo».

Los imports de un módulo ES **no pasan por `index.html`**: resuelven rutas relativas por su cuenta.
Así que `import "./core/calculo.js"` se pedía sin versión, y un `app.js` nuevo podía venir con un
`core/calculo.js` viejo en caché — justo la mezcla que el `?v=` existe para impedir, una capa más
abajo. Ahora **cada import relativo lleva la versión**, también los de `tests/`.

**Lo evidente sería un `importmap`**, con las rutas versionadas en un solo sitio. No sirve aquí:
un importmap en línea está sujeto a `script-src`, y la CSP **no lleva `'unsafe-inline'` a propósito**
— es la directiva que cierra la inyección de código. Comprobado en el navegador, no de memoria: se
bloquea. Y un importmap externo depende de soporte reciente, que no se puede dar por hecho en el
portátil que haya en la sala.

Al desplegar hay que subir el número **en `index.html`, en todos los imports y en `VERSION` de
`sw.js`**. Olvidarlo es un CI rojo, no un fallo silencioso en casa de un cliente:

```powershell
python scripts/check_module_version.py
```

### Todo el código se pide de golpe

`index.html` lleva un `<link rel="modulepreload">` por cada módulo que carga `app.js`, y
`arranque.js` pide los tres JSON del arranque al llegar el HTML. Firebase no: se descarga aparte,
solo con `?scenario=` (ver abajo). Sin ellos el navegador
descubre los módulos por capas —baja `app.js`, lee sus imports, baja esos…— y eran cuatro viajes al
servidor seguidos solo para tener el código, más tres para los datos. Medido con 100 ms de ida y
vuelta, la carga bajó de 1,26 s a 0,94 s; con 200 ms, de 2,06 s a 1,33 s.

**Los tres JSON no van con `<link rel="preload">`, y es a propósito.** Iban así, y dejó de servir
en cuanto existió el service worker: con él activo —desde la segunda visita— Chrome no casa la
precarga con el `fetch()` de la aplicación, pide cada JSON dos veces y escribe seis avisos en una
consola que tiene que arrancar en silencio. Comprobado en Chromium 153. Ahora `arranque.js`, un
script clásico y síncrono en `<head>` como `tema.js`, lanza las tres peticiones y las deja en
`window.f3mDatosAdelantados`; `pedirDatosDelArranque()`, en `app/estado.js`, recoge la que toca en
vez de hacer otra, y si la adelantada falló, la pide de nuevo. `check_module_version.py` comprueba
que las rutas de `arranque.js` sean las que pide la aplicación, y pone el CI en rojo si vuelve un
`<link rel="preload">` de datos.

**Un módulo nuevo necesita su línea de precarga.** Sin ella no se rompe nada, solo llega más tarde,
así que `check_module_version.py` compara la lista con el árbol de imports y pone el CI en rojo con
la línea exacta que hay que añadir o quitar. Los nueve JSON de dominio no se precargan a propósito:
la lista de dominios vive en `data/domains.json` y no se repite en el HTML.

Chart.js lleva `defer` por lo mismo: sin él, compartiendo la línea con todo lo demás, la cabecera
tardaba 200 ms más en pintarse. Se sigue ejecutando antes que `app.js`, porque los scripts diferidos
y los módulos corren en el orden del documento.

### Se abre sin conexión

`sw.js` es un service worker: la primera vez que se abre la herramienta guarda en el navegador lo
que hace falta para trabajar en modo local sin red —el código, los datos de los nueve dominios y
los PDF de la biblioteca, unos 8 MB— y desde entonces se abre igual con la wifi de la sala caída.
Lo registra `app/sin-conexion.js` **al terminar de cargar la página**, para que la descarga no
compita con el arranque, y solo en un origen seguro (GitHub Pages, `localhost`).

**Todo va primero a la red**, y solo si falla o no contesta en cuatro segundos, a lo guardado. Lo
contrario sería más rápido para lo que lleva `?v=`, pero en local se edita un módulo y se recarga
sin subir la versión, y con lo guardado delante el cambio no se vería. Con la red primero,
conectado todo es como sin service worker. Los cuatro segundos son por la wifi saturada, que no
falla: deja la petición colgada.

Una versión nueva no puede quedarse atrás: `VERSION` en `sw.js` es la de `index.html`, y
`check_module_version.py` lo comprueba. Al desplegar cambia `sw.js`, el navegador instala el
nuevo, que guarda la versión nueva y borra la anterior. La página se guarda una sola vez, con la
dirección de la raíz, aunque se abra con `?scenario=`: el enlace, que es la credencial, no queda en
la caché.

Solo guarda lo de esta web. Firebase y su SDK no: sin red no hay escenario compartido, y la
aplicación ya lo dice con su aviso y con el chip en rojo. Al irse la red sale un aviso que dice qué
sigue funcionando, distinto según la página ya esté guardada —la primera visita aún no— y según se
trabaje en local o en un escenario compartido; al volver, se va, salvo que otro aviso lo haya
sustituido.

### Si no arranca, se dice

Un módulo que no llega —una red que lo bloquea, o un despliegue a medio llegar en el que un archivo
nuevo pide algo que el viejo no tiene— deja el árbol de módulos sin ejecutar **entero**. `app.js` no
corre, así que no puede avisar de nada, y la página se quedaba en «Cargando los datos…» para
siempre. Por eso la red va fuera de los módulos: `init()` marca `<html data-arranque>` en su primera
línea, y `arranque.js` mira esa marca en el evento `load`, que espera a los módulos. Si no está,
cambia el estado de carga por un mensaje con un botón para recargar. No hay falsas alarmas por
lentitud: cuando llega `load`, la aplicación ha arrancado o ya no va a arrancar.

Y para lo que falla **después** de arrancar, `vigilarErroresInesperados()` en `app/avisos.js`: una
excepción que se escapa o una promesa rechazada sin dueño salen en un aviso, **una vez por sesión**,
en vez de dejar la pantalla a medias sin una palabra. Solo lo de esta web —mira de qué archivo
viene—: una extensión del navegador que falla o el SDK de Firebase quejándose de la red no son la
herramienta rompiéndose.

### Recargar deja donde se estaba

F5 conserva la pestaña (va en la URL), y ahora también **el dominio y la altura**. Antes dejaba en
el dominio del último cambio *guardado*, que es el que viaja en el escenario: quien repasaba Fiscal
sin tocar nada volvía a FP&A, y en un escenario compartido, al dominio en el que hubiera puntuado un
compañero. `setActiveDomain()` apunta el dominio en `sessionStorage` (`f3m-dominio-abierto`) y
`volverAlDominioDeEstaPestana()` lo recupera después de aplicar el escenario, solo si sigue cargado
y aplica al cliente. Es `sessionStorage` y no `localStorage` a propósito: es de la pestaña —dos
pestañas en dominios distintos no se pisan— y se va al cerrarla, así que abrir la herramienta mañana
empieza donde dice el escenario. La altura (`f3m-posicion`) solo se recupera al recargar o al volver
con «Atrás», y solo si la vista y el dominio son los mismos.

### El tema y la densidad se deciden antes de pintar

`tema.js` va **síncrono en `<head>`**, sin `defer` y sin `type="module"`, y escribe `data-tema` y
`data-densidad` en `<html>` leyendo `localStorage`. Va ahí por dos motivos que no son negociables:

- `app.js` es un módulo, así que corre **después** de analizar el HTML: la página llega a pintarse
  en claro y da un salto a oscuro. Proyectado en una sala, ese salto lo ve todo el mundo.
- Un `<script>` en línea sería lo natural para diez líneas, pero **la CSP no los admite** — es la
  directiva que cierra la inyección de código. `script-src 'self'` sí admite un archivo.

Y tiene una tercera ventaja: como el tema llega resuelto en un atributo, `styles.css` necesita **un
solo bloque** `:root[data-tema="oscuro"]`. La alternativa —consulta de medios para el caso por
defecto más un selector para la elección explícita— obliga a escribir los cuarenta y tantos valores
dos veces, y dos copias que se mantienen a mano acaban separándose.

Sin elección guardada manda el sistema, y `app.js` escucha `prefers-color-scheme` para seguirlo en
vivo. Con elección guardada manda ella, en los dos sentidos.

**Tres cosas que no siguen al tema, y cada una por su motivo:**

- **El verde de marca y los tres colores de palanca.** Son identidad. Un verde de Procesos distinto
  en oscuro dejaría de significar "Procesos".
- **Los radares.** Chart.js no lee CSS: sus colores van en la configuración. Por eso existe
  `PALETA_DE_RADAR` en `app/preferencias.js`, con las versiones aclaradas para dibujar sobre fondo oscuro — el
  azul de Organización, `#012169`, sobre una tarjeta oscura es invisible.
- **El informe PDF.** Sale claro siempre, con el tema que sea. Se imprime, y un deck oscuro gasta
  tinta y se proyecta peor. `conLasVistasDelInformeVisibles()` fuerza el tema claro mientras dura la
  captura: los radares del informe son PNG capturados del canvas, y en oscuro salían con rótulos
  gris claro sobre una diapositiva blanca.

Los contrastes están comprobados **pareja a pareja en los dos temas**, sobre el DOM real y
componiendo el alfa. Al tocar un color hay que rehacer esa cuenta: en una celda del heatmap, un
contraste mal puesto no es un problema estético, es un dato que no se lee.

### Las seis pestañas son vistas, no anclas

`setupVistas()` muestra **solo la sección activa**; las otras cinco están `hidden` y no se pintan.
`renderAll()` solo repinta la vista visible. El enlace directo (`#roadmap`) se sigue respetando.

La vista de arranque es **Overview**: `vistaDesdeLaUrl()` cae ahí cuando la URL no trae ancla.

Cambiar de pestaña **apunta una entrada en el historial** (`pushState`), así que «Atrás» vuelve a la
pestaña anterior en vez de salir de la herramienta. Y **cada pestaña recuerda dónde estaba** mientras
no se cambie de dominio: volver al Assessment deja en la tarjeta en la que se estaba. Volver a pulsar
la pestaña abierta sigue llevando arriba. Desde el Overview y la IA, pulsar un dominio en el
conmutador abre su Dashboard: ahí el dominio no cambia nada de lo que se ve.

Los encabezados siguen un solo patrón: el nombre de la pestaña encima y lo que enseña debajo, en
español («Heatmap · Madurez por capacidad», «Assessment · Puntuación por subcapacidad»). Antes
mezclaban «Workspace», «Vista visual» y «Scoring», y no se sabía qué pestaña era cada página.

Consecuencia práctica: si algo depende de medir un elemento oculto, hay que hacerlo visible primero.
Es lo que hace `conLasVistasDelInformeVisibles()`, en `app/informe.js`, para capturar los radares
del PDF — un canvas oculto no tiene tamaño y saldría en blanco.

Los radares van **justo debajo de las cuatro tarjetas**, en el Overview y en el Dashboard: son lo
primero que se enseña en un taller. Y **sus ejes se pulsan**: un dominio del Overview abre su
Dashboard, y una capacidad del Dashboard abre el Assessment en sus tarjetas, que se resaltan un
momento. Las filas de las dos tablas resumen llevan al mismo sitio que su eje. A la capacidad se la
lleva desplazando y no filtrando el Assessment, a propósito: un filtro puesto sin querer cambia
después KPIs, roadmap, CSV y PDF. Chart.js no tiene eventos para las etiquetas del radar, así que
`ejeBajoElPuntero()` en `app/graficos.js` mira la caja de cada una con `getPointLabelPosition()`. A
dónde se va lo decide `setupNavegacionDeRadares()` en `app.js`, que se lo inyecta a los radares.

Añadir una vista son cinco sitios: `VISTAS` y `cacheElements()` en `app.js`, un `<a>` en
`<nav class="tabs">`, una `<section id>` en `index.html`, y su rama en `renderAll()`. Si la vista
es un módulo nuevo, también su `modulepreload` en `index.html` (el CI lo pide).

### El ámbito de datos es uno solo, salvo en el Overview

`getScopedItems()` es **la única** fuente de subcapacidades para el dominio abierto: dashboard,
resumen, radares, heatmap, roadmap, CSV y PDF. Antes convivían dos ámbitos y el KPI decía "7 de
prioridad alta" mientras el roadmap enseñaba 2.

No añadir una vista que lea `state.items` directamente.

**«Exportar Excel» es un menú con dos archivos**, como «Exportar PDF» (`app/exportar.js`). **El
del dominio** lleva el ámbito de siempre, con los filtros, y lo dice: su nota cuenta las
subcapacidades que van, un aviso lo repite al descargar, la portada del archivo enumera los filtros
y, si no dejan ninguna, el botón se apaga en vez de bajar un archivo vacío. **El de todo el
proyecto** (`filasDelProyecto()` en `core/exportacion.js`) lleva los dominios que aplican al
cliente, **sin filtros** y por el mismo motivo que el informe de todo el proyecto. Las cifras de
dominio salen de `agregarPorDominio()` y las de capacidad de `agregarPorCapacidad()`, las mismas
del Overview y del Dashboard. Los títulos de columna son para quien abre el archivo («Objetivo
Procesos», «Score medio», «Responsable»): se traducen al escribir (`TITULOS`), y las filas siguen
llevando las claves de siempre, que son las que leen los radares.

**Es un .xlsx de verdad, escrito a mano en `core/xlsx.js`**, sin librería: un ZIP sin comprimir con
el XML justo, en menos de 500 líneas. SheetJS o ExcelJS serían cientos de KB vendorizados para escribir
texto y números con color. Lo que sale: una **portada** (`hojaDePortada()`) que dice de quién es,
qué lleva, el alcance, la fecha y cómo se calcula, porque quien recibe el archivo no ha visto la
herramienta; y **una hoja por nivel** (`hojasDeDatos()`: Dominios, Capacidades, Subcapacidades),
cada una con sus columnas, anchos, cabecera y nombres fijos y filtro. El score medio va con el
color del heatmap y la prioridad y la oleada con los de sus chips (`COLOR_DE_OLEADA` y
`colorDeCalor()` viven en `core/presentacion.js` para que el Excel y el informe los compartan).
**Todo el texto va como texto en línea, nunca como fórmula**, así que un «=HYPERLINK(…)» escrito
en una nota no se ejecuta al abrirlo; los números son números. Las medias llevan dos decimales y
el score y el objetivo de una palanca en una subcapacidad, el formato general: con «0.00» un 3
salía «3,00». `tests/casos-xlsx.js` lee el ZIP de vuelta y comprueba las sumas de control, el
escapado, los nombres de hoja y el orden de los elementos, que es lo que hace que Excel diga que el
archivo está dañado. El mismo libro da siempre los mismos bytes (fecha fija dentro del ZIP).

**El CSV de siempre sigue en el mismo menú**, plegado en «En CSV», para las plantillas que ya
existan sobre él: una sola tabla con la columna «Tipo» para filtrar por nivel. Sale de las mismas
filas que el Excel, así que no pueden decir cosas distintas. Los dos llevan al final **«Casos de
IA»**, los títulos de los casos de cada subcapacidad separados por punto y coma
(`titulosDeCasos()` de `core/biblioteca.js`).

**Lo que se puntúa con el filtro de prioridad puesto se queda en el ámbito** hasta que cambia algún
filtro (`retenerMientrasDureElFiltro()` en `app/filtros.js`), con un aviso en su tarjeta. Es el único
filtro que depende de las puntuaciones: con «Alta», la primera nota podía sacar la tarjeta de la
lista, la de debajo subía y el siguiente clic la puntuaba a ella. Se retiene en el ámbito y no solo
en la lista para que KPIs, roadmap, CSV y PDF sigan contando lo mismo que las tarjetas.

**El Overview es la excepción, y es deliberada.** Su pregunta es otra —no "cómo está este dominio"
sino "cómo está la función financiera"—, así que lee `state.domains` entero vía
`getDominiosDelOverview()` y **no aplica los filtros**: son del dominio abierto (el desplegable de
capacidad se rellena con las capacidades del activo), así que a nivel global no significan nada. Su
nota de ámbito lo dice en pantalla para que el descuadre con el Dashboard no se lea como un fallo.

**Los dominios que no aplican al cliente** se quitan de todo lo anterior, y de una sola vez. Se
eligen en **Sesión → Dominios del cliente** (`app/dominios-del-cliente.js`) y se guardan en el
escenario como `dominiosExcluidos`: los que **no** aplican, para que un escenario de antes y un
dominio que se añada al catálogo apliquen por defecto. Quitar uno no borra nada —sus puntuaciones
siguen en `state.domains` y vuelven al marcarlo—, y excluirlos todos se lee como no excluir
ninguno. El filtro vive en `getDominiosDelOverview()`, que es la puerta del Overview, del buscador,
de la pestaña IA (que además esconde los casos que solo salen en dominios excluidos) y de la parte
global de los tres informes; el conmutador, el desplegable del modo taller y «Usar estos objetivos
en los N dominios» preguntan a `dominioAplica()` de `app/estado.js`. Si el dominio abierto deja de
aplicar —desde el diálogo, al abrir una copia o al llegar el cambio de otra persona—, se pasa al
primero que aplica. Cuando falta alguno, una línea junto al chip del dominio dice cuántos y lleva al
diálogo, los textos dicen «los seis dominios» en vez de «los nueve» (`losDominios()` de
`core/presentacion.js`), y el informe nombra los que no aplican, porque quien lo lee no ha visto la
herramienta. Con menos de tres dominios no hay radar de dominios (`MINIMO_DE_EJES_DE_UN_RADAR`):
con dos era una raya.

**La pestaña IA tampoco usa ese ámbito**, por otro motivo: no habla de subcapacidades puntuadas sino
del catálogo de casos, que es el mismo para los nueve dominios. Va antes del corte de `renderAll()`,
como el Overview, y sus filtros —buscador, dominio, las dos etiquetas y documento— son suyos: no
tocan ni leen los del Assessment. Como casi nada de lo que enseña depende de las puntuaciones, no
se repinta con cada score; solo cuando cambian el catálogo, la biblioteca o los dominios cargados.
La excepción es su desplegable **Orden**: «Prioridad del cliente» pone primero los casos que atacan
más brechas altas y medias (`brechasDeCasos()` y `ordenarPorBrechas()` en `core/biblioteca.js`), y
entonces sí se repinta, pero solo cuando cambia el orden o lo que dice alguna ficha. Ese orden lo
sigue también la diapositiva «Oportunidades de IA» del informe, que lo dice en su entradilla.

En el **Heatmap**, una capacidad se despliega pulsando su fila o su nombre, que es el botón, con
una flecha que gira y el número de subcapacidades al lado; no hay columna «Subcapacidades» ni botón
aparte. Cada subcapacidad desplegada lleva a su tarjeta del Assessment con
`abrirTarjetaEnSuDominio()`, como «Lo más urgente»: la fila entera con el ratón y el nombre, que es
un botón, con el teclado.

**«Lo más urgente de la función financiera»**, al final del Overview, son las diez subcapacidades de
prioridad alta con más gap de los nueve dominios, con `masUrgentes()` de `core/calculo.js`. La
misma función alimenta las diapositivas del mismo nombre en la parte global del informe, para que
pantalla y deck digan las mismas diez. Cada una lleva a su tarjeta en el Assessment de su dominio,
sin tocar los filtros: si un filtro la esconde, un aviso lo dice.

**El buscador** (la lupa al final de la barra de pestañas, o **Ctrl+K** desde cualquier sitio)
tampoco usa el ámbito: busca en los nueve dominios, sin tildes y con las palabras en cualquier
orden, y pesa más lo que está en el nombre de la subcapacidad que en su capacidad o su dominio
(`buscarSubcapacidades()` en `core/busqueda.js`). Elegir un resultado hace lo mismo que «Lo más
urgente», con la misma función, `abrirTarjetaEnSuDominio()` en `app.js`: su tarjeta, sin tocar
los filtros. Es un `<dialog>` nativo y no uno de los modales: `showModal()` ya deja el fondo
inerte, atrapa el foco y cierra con Escape.

**El modo taller** (**Presentación → Modo taller**, en la cabecera) proyecta una subcapacidad a pantalla
completa: los cinco niveles en columnas, con la media de las tres palancas y el objetivo marcados
encima —no cada palanca en su nivel, que ya se ve en la escala—, la escala
para puntuar, las preguntas clave, las notas del taller y los casos de IA. **Sí usa el ámbito**: recorre las tarjetas
que enseña el Assessment, con sus filtros, y la lista se fija al abrir, para que puntuar una que el
filtro de prioridad deja fuera no la saque del recorrido a mitad de sesión. Puntúa y guarda con lo
mismo que las tarjetas —`conectarPuntuacion()` y `app/edicion.js`—, y `renderAll()` lo pone al día
con `refrescarModoTaller()`. Desde otra vista, primero abre el Assessment: empieza en la tarjeta en
la que se estaba y vuelve a ella al salir. Cambiar de vista es del orquestador, así que `app.js` se
lo inyecta a `setupModoTaller()`.

**Antes de la primera subcapacidad viene la apertura del taller** (`app/apertura.js`): el cliente y
el dominio, las capacidades que se van a ver —cada una lleva a su primera subcapacidad—, la escala
del 1 al 5 y las tres palancas con su objetivo. La escala es `RUBRICA_GENERAL` de
`informe/preparacion.js`, la misma que el cliente recibió en la preparación. El objetivo es la media
por palanca de las capacidades del recorrido, y si no es un entero común, la apertura dice que
cambia por capacidad en vez de dar un número que no vale para todas. Es la posición `-1`
(`APERTURA`), y el modo taller abre en ella salvo que se viniera de una tarjeta más allá de la
primera: entonces la sesión ya estaba en marcha y se abre en esa tarjeta. Desde la primera
subcapacidad, «← Apertura» y Re Pág vuelven a ella.

**«Guía de scoring», en la barra, pone la guía de puntuación en el sitio de los cinco niveles**
(`app/guia.js`): la de «Ver criterios F3M» de la tarjeta, con una columna por palanca —en el orden
de la escala de debajo, con su checklist— y una fila por nivel, y en cada columna dónde está hoy la
palanca y su objetivo. No es un modal a propósito: lo que se pregunta en la sala es «¿esto es un 3 o
un 4?», y un modal tapaba la escala en la que se contesta; así se puntúa con la guía a la vista, y
sus marcas se mueven al puntuar. Con los niveles en columnas, como la pantalla de siempre, no cabía a
1366×768. El texto es `RUBRICA_GENERAL` y `CHECKLIST_DE_LA_RUBRICA` de `informe/preparacion.js`, que
`tests/casos-preparacion.js` compara con el modal de `index.html`. El botón solo sale en las
subcapacidades, cada una empieza con sus niveles —la guía se pide— y Escape la cierra antes que el
modo taller.

**«3 de 20», en la barra, abre el índice del recorrido**: la apertura, las subcapacidades agrupadas
por capacidad con un punto en las puntuadas, y el cierre. Un clic o Intro lleva a cualquiera. Con el
índice o «Para el equipo» abiertos, las flechas se mueven por sus opciones y no pasan de
subcapacidad por detrás, y Escape cierra el menú y no el modo taller (`crearMenuDeLaBarra()`).
Debajo de la banda, **una raya verde dice cuánto se ha recorrido** (`pintarAvance()`): vacía en la
apertura y llena en el cierre. Cuenta la posición y no lo puntuado, porque en la sala se pregunta
cuánto queda de sesión, y ocupa el alto del borde verde que había ahí, así que no quita sitio.

**El dominio se cambia sin salir**, con el desplegable de la banda de arriba, que dice el avance de
cada uno («Fiscal · 3/16»). Cambia el de toda la herramienta, con `switchDomain()`, igual que el
conmutador: se quitan los filtros y el recorrido empieza en la apertura del nuevo. El
foco se queda en el desplegable, porque con las flechas un `<select>` cerrado cambia de opción a
cada pulsación. Mientras dura el cambio, `refrescarModoTaller()` no hace nada: el repintado no
encontraría la subcapacidad de antes y cerraría el modo taller.

**Después de la última subcapacidad viene el cierre del taller** (`app/cierre.js`): «Siguiente» pasa
a decir «Cierre del taller» y lleva a una pantalla para proyectar al terminar la sesión. La frase de
lo que ha salido, las cuatro cifras, las tres subcapacidades más lejos del objetivo —cada una vuelve
a la suya—, cada palanca frente a su objetivo y lo que queda para la próxima sesión. Son las cifras
del acta, con las mismas funciones (`fraseDelActa()` y `resumenDelActa()` de `informe/acta.js`), y
el acta y el correo se piden **del mismo recorrido**, no de los filtros de ese momento: el cliente
recibe por escrito lo que acaba de ver. No van en el cierre sino en **«Para el equipo»**, un botón
de texto apagado en la barra de arriba, junto a «Salir»: son de uso interno, y en el pie del cierre
eran lo más llamativo de la pantalla que se proyecta. Desde ahí sirven en cualquier subcapacidad, y
con el menú abierto Escape cierra el menú, no el modo taller. Es la posición `recorrido.length`,
una más allá de la última; «Anterior» y Re Pág vuelven. «En esta sesión» cuenta las subcapacidades
cuyos scores han cambiado desde que se abrió el modo taller, por dominio e id.

**Y detrás del cierre, los próximos pasos acordados** (`app/proximos-pasos.js`), en
`recorrido.length + 1`: una fila por paso, con qué se va a hacer, quién y cuándo, que se escriben en
la sala, proyectados. Salen rellenos en el acta y en el correo, con filas en blanco detrás. Son del
dominio (`state.proximosPasos[domainId]`), como el acta, y **diez como mucho** (`MAXIMO_DE_PASOS`),
que es lo que cabe sin desplazarse; las reglas no pueden contar hijos, así que el límite vive en
`core/escenario.js`. La fecha es texto libre: en la sala se acuerda «antes de fin de mes». Se
guardan con el mismo guardado diferido de las notas (`programarGuardadoDe()` en `app/edicion.js`),
que cuenta para el freno de cierre, y mientras se escribe manda la pantalla: un repintado con el
foco dentro no la toca. Intro pasa al paso siguiente y en el último abre otro. Al llegar, el foco
va al título y no al primer campo, porque con el cursor en un campo Re Pág no vuelve atrás.

**Las pantallas del modo taller entran con un fundido corto** (`animarLaEntrada()`, 220 ms): hacia
delante por la derecha, hacia atrás por la izquierda, y al abrir o al cambiar de dominio solo funde.
Al puntuar, **la media salta solo si cambia de nivel**, el borde del nivel cambia poco a poco, y el
score medio y el gap **cuentan** del valor de antes al nuevo
(`contarLasCifras()`), con la región `aria-busy` mientras cuentan para que el lector de pantalla
anuncie solo el final. Con «reducir movimiento» en el sistema no se anima nada: el CSS lo apaga con
la regla general de `prefers-reduced-motion` y el JavaScript lo pregunta antes de contar. El marco
lleva `overflow-x: clip` para que lo que entra de lado no abra una barra horizontal.

Con el modo taller abierto, **el chip de guardado sube por encima del pie** (`apartarElChipDelPie()`):
sale al puntuar, justo cuando se va a pulsar «Siguiente», y en su sitio de siempre se llevaba el clic.

Es un `.modal-backdrop` y no un `<dialog>`, al revés que el buscador y a propósito: la capa superior
de `showModal()` taparía el chip de guardado y los avisos, y en un taller tienen que seguir a la
vista. Sus radios llevan el prefijo `taller` en el `name` porque los grupos de radios son de todo el
documento: con el mismo nombre que la tarjeta, puntuar en uno desmarcaba el otro.

Los casos de IA van en una tercera columna junto a las preguntas y las notas, **solo con su
título**, que es el botón que abre su documento en el visor, encima del modo taller. Las fichas del
Assessment, con sus etiquetas y su pie, se probaron en una franja aparte y no caben: los niveles se
quedaban con la mitad de su alto y una de cada tres subcapacidades se desplazaba. La frase y las
etiquetas de cada caso van en su `title`. El nombre accesible del botón lo da
`nombreDeMasInformacion()`, el mismo que el del pie de las fichas.

**«Presentación»** es un menú con las dos formas de proyectar: el modo taller y la **letra grande**,
que es el conmutador de densidad de siempre con otro nombre. Con la letra grande puesta, el botón
del menú se queda en verde, como cuando era un conmutador suelto. El menú de al lado se llamaba
«Escenario» y ahora es **«Sesión»**: lo de la sesión con el cliente, del nombre a las copias. El
modo taller estuvo primero en la barra de pestañas, que a 1366 px no tenía sitio, y después en
«Sesión».

**«Para el equipo»** no va en «Presentación» sino plegado dentro de «Exportar PDF», debajo de
los tres informes: la preparación, el acta y el texto del correo. Son de uso interno, y con el menú
abierto delante del cliente lo que se ve son los informes. Estuvo un tiempo en «Presentación», con
botones gemelos que pulsaban los de «Exportar PDF»; aquí son los botones de siempre, sin copias.

Los tres menús de la cabecera **se recorren con las flechas** (`setupMenuDeCabecera()`): flecha
abajo sobre el botón abre y entra, Inicio y Fin van a los extremos, y salir con el tabulador cierra
el menú. Y **abrir un modal no mueve la página**: al quitarse la barra de desplazamiento todo saltaba
15 px a la derecha, así que `updateModalOpenState()` mide lo que ocupa antes de quitarla y el CSS
reserva ese hueco (`--hueco-de-la-barra`).

«Volver arriba» flota abajo a la derecha, en un círculo, y sube por encima del chip de guardado
mientras este se ve (`apartarDelChip()` en `app/indicador.js`). A la izquierda tapaba la primera
columna del Roadmap y del Heatmap.

### Ctrl+P imprime la vista abierta, no la pantalla

El entregable es el informe. Pero en una reunión alguien pulsa Ctrl+P para llevarse el Heatmap o el
Roadmap, y salía la pantalla tal cual: cabecera, conmutador y pestañas en cada hoja, «Saltar al
contenido» arriba y las tablas cortadas por la derecha. El bloque `@media print`, al final de
`styles.css`, deja solo la vista abierta, en **A4 apaisado** y encogida (`zoom`) para que quepan las
tablas, con el color que es un dato —celdas del Heatmap, barras, etiquetas— impreso aunque
«Gráficos de fondo» esté apagado.

`app/impresion.js` hace lo que el CSS no puede: en `beforeprint` pone el **tema claro y la letra
normal** —en oscuro salía texto gris sobre blanco, y los radares de Chart.js llevan sus colores
fijos— y rellena una línea con el cliente, el dominio y la fecha; en `afterprint` lo devuelve todo.

El bloque de pantallas estrechas es `@media screen and (max-width: 1100px)`, con el `screen`, por
esto mismo: una hoja apaisada mide unos 1030 px y caía en él, con los radares uno debajo de otro.

Lo que **no** se ha podido quitar es el pie que añade el navegador, que lleva la dirección: en un
escenario compartido, la dirección es la credencial. Se quita en el diálogo de impresión,
desmarcando «Encabezados y pies de página».

### El movimiento: corto, solo lo que cambia y nada con «reducir movimiento»

Fuera del modo taller la herramienta también se mueve, con las mismas tres reglas: cada cosa dura
entre 200 y 400 ms, solo se anima lo que acaba de cambiar o de aparecer, y con «reducir movimiento»
en el sistema no se anima nada. Lo que basta con que aparezca va en CSS (el bloque «movimiento de la
herramienta» de `styles.css`) y la regla general de `prefers-reduced-motion` lo apaga; lo que parte
de un valor que solo se sabe al pintar —el ancho de antes de una barra, el alto de un panel, de
dónde viene la marca del dominio— va en `app/movimiento.js`, que pregunta `sinMovimiento()` antes.

- **Mientras cargan los datos**, el Overview y el Dashboard enseñan formas grises que laten
  (`pintarEsqueletos()` en `app/celdas.js`): las tarjetas, las barras, la tabla, «Lo más urgente»
  y la red de los radares. Van dentro de los contenedores que el primer pintado sustituye entero,
  y `quitarEsqueletos()` se lleva el resto —las de los radares, encima del canvas, y las de la
  vista que no se ha pintado— al terminar la carga, también si falla. Sin ellas, con la wifi de un
  cliente, la pantalla se quedaba segundos con tarjetas en blanco que parecían rotas.
- **Las pestañas** entran con un fundido de opacidad (`fundir()` en `mostrarVista()`), sin
  desplazamiento: un `translate` en la sección soltaba el encabezado pegajoso del Roadmap.
- **Los radares crecen desde el centro** al entrar en el Overview o el Dashboard, al arrancar y al
  cambiar de dominio, y solo ahí: esos repintados van dentro de `conRadaresAnimados()`. Fuera de
  ella `animation: false`, como siempre, y un repintado sin animar para lo que estuviera creciendo
  (`stop()`), así que **la captura del informe sale con el radar entero** aunque se exporte a mitad
  del crecimiento. Comprobado: las seis imágenes son idénticas exportando a los 50 ms o a los 1,5 s.
- **Los KPIs y las barras** del Dashboard y del Overview cuentan y se deslizan desde lo que se vio
  la última vez (`repintarConMovimiento()`). Como una vista oculta no se repinta, al volver al
  Dashboard después de puntuar se mueve justo lo que han cambiado esas puntuaciones. Mientras
  cuentan, su contenedor va `aria-busy`.
- **El cierre del taller se revela** (`revelarElCierre()` en `app/cierre.js`): las cifras cuentan
  desde cero, las barras de palanca crecen una detrás de otra y las brechas entran en cascada. Solo
  al llegar; un repintado con el cierre abierto no vuelve a empezar.
- **Menús, modales, buscador, avisos y chip de guardado** aparecen con un fundido y unos píxeles de
  desplazamiento; el aviso y el chip **se van** fundiéndose (`ocultarConSalida()`, con la clase
  `se-va`, que un aviso nuevo quita a mitad para no ocultarse a sí mismo). Las entradas usan
  `translate`, no `transform`: el aviso se centra con un transform y una animación lo pisaría.
  En verde, el chip **dibuja su check** en vez de escribir «✓»: `updateSaveStatus()` quita el
  carácter del mensaje para que no salgan dos.
- **Los `<details>`** —«Ver detalle», los objetivos, la leyenda de la IA— se despliegan y se
  pliegan animando su alto (`activarDesplieguesSuaves()`, un solo oyente en el documento). Siguen
  cambiando con `open`, así que su evento `toggle` llega igual, al terminar de plegarse.
- **El Heatmap**: las subcapacidades de una capacidad entran en cascada al desplegarla y se funden
  al plegarla (una tabla no anima su alto), y una celda que cambia de nivel funde su color. Al
  cambiar de tema no: cambian todas a la vez y eso no es una celda que se mueve.
- **La tarjeta del Assessment, al puntuar** (`moverElResultado()` en `app/vistas/assessment.js`):
  el número elegido da un pequeño salto, el score medio, el objetivo y el gap cuentan hasta el
  nuevo, la prioridad late si cambia y el nivel actual funde su color. Al puntuar la primera
  palanca o quitar la última, el resumen entra en vez de contar desde «Pendiente». Antes nada se
  movía ahí, porque lo que contaba era el Dashboard, y el Dashboard no se ve mientras se puntúa.
- **Al completar un dominio** —al puntuar su última subcapacidad—, su botón del conmutador da un
  destello y su contador lleva un check mientras dura; si es el abierto, también el contador de la
  pestaña Assessment y el desplegable del modo taller, que es lo que está a la vista al puntuar
  (`celebrarDominioCompleto()` en `app/dominios.js`, y `data-destello-del-dominio` en
  `index.html`). Solo en ese momento: ni al cargar, ni con un dominio que ya estaba completo, ni
  cuando se completan varios a la vez, que es abrir o restaurar una copia. El check fijo en todos
  los completos era ruido.
- **Al cambiar de dominio** la vista abierta entra con el mismo fundido que al cambiar de pestaña
  y los radares crecen. La marca verde no viaja: se probó una pieza que cruzaba del botón de antes
  al nuevo y tapaba los nombres por el camino; no convenció.

### Los objetivos se resuelven por dominio

`getCapabilityTargets(capacidad, domainId)` y `calculate(item, domainId)` reciben el dominio, con el
activo por defecto. Antes solo miraban el abierto en el conmutador, y eso daba gaps equivocados para
los otros ocho: **un mismo nombre de capacidad puede existir en dos dominios** y no tienen por qué
compartir objetivo. La caché de objetivos va indexada por la pareja dominio + capacidad.

Hoy ningún nombre se repite —el caso real era "Contabilidad y provisión fiscal", en Fiscal y en
Tesorería, hasta que la de Tesorería pasó a llamarse "Control y tratamiento contable"—, pero la
resolución por dominio se queda: los datos salen de nueve Excel que mantienen personas distintas, y
nada impide que dos vuelvan a coincidir. La cubren las pruebas de `core/`.

Cuidado al pasar cualquiera de las dos a un `map()`: su segundo argumento es el dominio, y `map`
pasa el índice. Por eso `agregarPorCapacidad()` las envuelve en lambdas, y el motor también
(`core/calculo.js`). Esas lambdas no son redundantes.

### El informe PDF es un deck, no un documento

La página mide **338×190mm**, que es exactamente la diapositiva 16:9 de PowerPoint (13,33×7,5
pulgadas). No es una proporción aproximada: con esa medida el PDF se proyecta a pantalla completa
sin bandas y se inserta en una presentación sin reescalar. Es lo más cerca de una `.pptx` sin
generar una `.pptx`, que habría sido una dependencia vendorizada y un motor de maquetación distinto.

El informe abre con **la función financiera entera** —los nueve dominios, los datos del Overview— y
después entra al dominio activo. Eso significa que el PDF hereda la excepción del Overview: **la
parte global no aplica los filtros y la de dominio sí.** El informe lo dice en pantalla, igual que
la aplicación, para que el descuadre no se lea como un fallo.

**Hay dos informes**, y «Exportar PDF» abre un menú para elegir. Es un menú y no un diálogo a
propósito: `window.open()` tiene que ir en el mismo clic que lo pide, o el navegador lo bloquea como
ventana emergente. El mismo menú lleva además el **resumen de una página** y, plegados en «Para el
equipo», la **preparación** y el **acta del taller** (ver abajo).

- **El del dominio** es el de siempre: la parte global y el dominio abierto, con los filtros activos.
- **El de todo el proyecto** lleva, tras la parte global, un **capítulo por cada dominio con algo
  puntuado** (`dominiosDelProyecto()` en `app/informe.js`), en el orden del Overview y **sin
  filtros**: son del dominio abierto —el de capacidad ni existe en los demás—, y aplicar solo los
  que sí existen daría capítulos filtrados y otros enteros sin que se notara. Cada capítulo son las
  mismas diapositivas que el informe de un dominio, sin el separador de «Hacia dónde», y su pie dice
  de qué dominio es. El índice pasa a ser **por partes**, con el rango de cada sección, porque una
  línea por sección no cabe con nueve dominios. Los radares de cada dominio se pintan uno detrás de
  otro en los canvas del Dashboard y se capturan; al acabar se repinta el Dashboard.

**El resumen de una página** (`informe/resumen.js`) es la función financiera entera en **una sola
diapositiva** del deck, para el comité de dirección del cliente: las cuatro cifras del panorama
(`kpisDeLaFuncionFinanciera()`, compartida con la diapositiva del informe), su titular, un radar de
la madurez media de cada dominio frente a su objetivo, cada palanca frente al suyo, las cinco
mayores brechas con el criterio del acta y los próximos pasos de todos los dominios. **Sin filtros**,
como la parte global, y sin nada puntuado no se puede pedir. El radar es **uno solo y se dibuja
aparte** (`capturarRadarDelResumen()` en `app/graficos.js`), fuera de la pantalla y a su tamaño: los
tres del Overview, a un tercio de media hoja, dejaban los nombres de los dominios a 4 puntos. Va en
gris y negro, no en verde, porque el verde de marca es el mismo que el de Procesos. Caben cuatro
pasos y cinco brechas; lo que no cabe se cuenta en el bloque («y 3 más en el acta de cada
dominio»), y una acción de más de 100 caracteres se acorta con puntos suspensivos y lo dice. Pasa
por `?comprobar=desbordes` como el informe: medido con nueve dominios y las cuatro acciones y sus
responsables al largo máximo, sobran 10 px.

**La preparación del taller** (`informe/preparacion.js`) es lo que se envía al cliente antes de
la sesión: para cada subcapacidad, su objetivo, las preguntas clave y la documentación que conviene
traer, con casillas, y la escala de la rúbrica general. **No lleva ni una puntuación ni las notas**,
que son del equipo. Es un documento y no un deck: **A4 vertical**, fluye de página en página y no
reparte en diapositivas, así que no pasa por `?comprobar=desbordes`; una subcapacidad no se parte
entre dos páginas y el número de página va en el margen con `@page`. Lleva lo que dejan los filtros,
como el modo taller —un taller de una sola capacidad tiene su preparación—, y como va al cliente, el
menú y el aviso dicen cuántas quedan fuera. La rúbrica es una copia de la del modal «Criterios F3M»
de `index.html`, y `tests/casos-preparacion.js` compara las dos.

**Antes de abrirla pide los datos de la sesión** (`pedirDatosDeLaSesion()` en `app/informe.js`):
fecha y hora, lugar, asistentes del cliente y equipo de Deloitte, en el diálogo de siempre con
campos (`abrirDialogo({ campos })` de `app/avisos.js`). Todos opcionales: lo que se deja en blanco
sale como el hueco para rellenar a mano de antes. Se recuerdan **por dominio y en `localStorage`**
(`f3m-datos-de-la-sesion`, con el id del escenario detrás si lo hay), no en el escenario: son de
la convocatoria, no del diagnóstico, y llevarlos al escenario compartido pediría reglas nuevas en
Firebase. El diálogo va antes de `window.open()` y no después, porque el gesto que deja abrir la
ventana es el clic en «Generar». Un hueco relleno pierde el aire de encima (`.huecos .lleno`) y
los campos tienen un largo máximo, para que con textos normales el índice siga en la primera
página en los nueve dominios con logo; con los cuatro al máximo, el índice pasa a la segunda en
cinco dominios, sin cortar nada.

**El título de la preparación y del acta va en dos líneas** —el documento, y debajo su dominio—
con `tituloDelDocumentoHtml()`. Iba todo seguido, y junto al logo del cliente se partía en tres:
con eso, el índice «Qué veremos» se iba a la segunda página en cinco de los nueve dominios y dos
de ellos gastaban una hoja más. Ahora el logo (15 mm de alto) acaba donde acaba el título y el
índice cabe en la primera página en los nueve, con logo y sin él; a Controlling le sobran menos
de 7 mm, así que **al tocar los márgenes de esa cabecera o la tabla de la escala hay que volver a
mirarlo**, con el logo puesto.

**El acta del taller** (`informe/acta.js`) es el después: lo que se envía al cliente al terminar la
sesión. Una portada con una frase de lo que salió, las cuatro cifras del Dashboard, la media de
cada palanca frente a su objetivo y las cinco subcapacidades más lejos de él; después lo acordado,
capacidad a capacidad, con los scores, el nivel, el gap, la prioridad y **las notas del taller tal
cual**; lo que quedó sin puntuar, con la documentación que ayudaría a puntuarlo, y los próximos
pasos: los que se apuntaron en el modo taller, con filas en blanco detrás para lo que falte. Las cifras salen de `resumenGlobal()` y `agregarPorDominio()`, las mismas
del Dashboard y del Overview, así que el acta no puede contradecir lo que se proyectó. Lleva el
mismo alcance que la preparación —los filtros— y **sin nada puntuado no se puede pedir**: el menú
lo dice y el botón se apaga. Como las notas son del equipo y salen tal cual, el aviso pide
revisarlas antes de enviarla. **«Copiar el texto del correo»**, en el mismo menú, deja en el portapapeles el correo que acompaña al
acta: asunto, la misma frase de su portada, sus tres primeras brechas y los próximos pasos
acordados, en texto llano (`textoDelCorreo()`). Sin `navigator.clipboard`, que solo existe en un origen seguro, copia con
`execCommand`. Comparte con la preparación la hoja de estilos
(`estilosDelDocumento()`), el título de archivo y la agrupación por capacidad: son el antes y el
después de la misma sesión y tienen que parecer de la misma familia. Una capacidad sí se parte
entre dos páginas, por subcapacidades y con la cabecera repetida; entera, dejaba media hoja en
blanco cada vez que no cabía.

Las cifras de un capítulo salen de `datosDeDominio()`, que recibe el dominio en vez de leer el
abierto: el informe de un dominio usa la misma función, así que los dos no pueden decir cosas
distintas del mismo dominio.

El reparto de `informe/`:

- `pdf.js` decide **qué diapositivas y en qué orden**. El plan se arma entero antes de dibujar nada,
  porque el índice necesita los números de las demás y esos dependen de los filtros y del dominio.
- `secciones.js` pinta cada diapositiva. `graficos.js` dibuja. `estilos.js` tiene la paleta y la hoja.

Los gráficos van en **SVG generado por funciones puras**, no en Chart.js: la ventana del informe se
escribe con `document.write()` y **no lleva scripts a propósito**, así que no hay dónde arrancar una
librería. De paso imprimen en vectorial y se pueden probar sin navegador. Los **radares siguen
siendo PNG de Chart.js** —seis ahora, no tres: los del Dashboard y los del Overview— porque un
radar a mano sale peor y ese camino ya estaba probado. **Pero no se copian de la pantalla: se
dibujan otra vez fuera de ella, a la medida de su tarjeta** (`imagenParaElInforme()` y
`MEDIDA_DEL_INFORME` en `app/graficos.js`), con lo último que pintó la pantalla, la letra a 10 px,
los nombres de los ejes en líneas de 13 caracteres y sin leyenda, que ya explica la nota al pie.
Copiados, el canvas de la pantalla tenía la letra para leerse a un metro y en la diapositiva el
polígono ocupaba poco más de la mitad de la tarjeta; ahora el de dominios crece en torno a la
mitad y el de capacidades, una cuarta parte.

**El roadmap empieza por las oleadas** (`oleadasDelRoadmap()` y `roadmapPorOleadas()` en
`informe/secciones.js`): una diapositiva con las tres una al lado de otra, cuántas iniciativas
tiene cada una, en qué capacidades caen y quién las lleva, antes de la tabla. Lo que dice es de
todas las puntuadas del ámbito, no solo de las quince que detalla la tabla, y lo dice. Una lista
larga enseña tres y «y N más», y un responsable se acorta a 44 caracteres: medido con nombres de
cien en `?comprobar=desbordes`.

**Ninguna diapositiva puede desbordar.** Lleva `overflow: hidden`, y está ahí a propósito: sin él,
un milímetro de más genera una página en blanco detrás de cada una y el PDF sale con veinte páginas
vacías intercaladas. Pero recortar en silencio es el fallo que más caro sale en una sesión con
cliente, así que la red es que nada llegue a recortarse nunca:

- Las secciones largas se **reparten** en varias diapositivas con `paginar()`, no se truncan.
  Cuántas filas caben está en `POR_DIAPOSITIVA`, en `informe/secciones.js`.
- **Lo que escribe la gente no tiene largo fijo, así que no se reparte por cuántas filas son sino
  por lo que ocupan.** «Comentarios y hallazgos» iba de seis en seis: con notas de una línea eran
  diapositivas con dos tercios en blanco, y con dos notas largas en la misma el texto se salía por
  abajo y se recortaba sin avisar (hasta 312 px). `repartirComentarios()` estima las líneas de
  cada nota (`lineasDe()`, que tira por lo alto y cuenta de más las mayúsculas) y llena cada
  diapositiva hasta lo que cabe, con las tandas parejas (`paginarEquilibrado()`); una nota de más
  de diez líneas va **a lo ancho**, en tres columnas (`.tarjeta-ancha`). El roadmap sigue yendo de
  cinco en cinco, pero `repartirRoadmap()` pone menos filas cuando un responsable muy largo las
  hace más altas. Los números de `CARACTERES_POR_LINEA` salen de medir en el navegador: **si se
  toca el ancho de esas tarjetas, de la columna «Responsable» o su letra, hay que volver a
  medirlos**, con textos largos y con `?comprobar=desbordes`.
- `informe/desbordes.js` mide cada diapositiva en el navegador y dice lo que sobra. Se dispara
  abriendo la herramienta con **`?comprobar=desbordes`** y exportando el informe: la medida sale en
  el aviso de la aplicación, y la tabla completa en la consola. **Al tocar `informe/estilos.js`, el
  tamaño de letra de una tabla o `POR_DIAPOSITIVA`, hay que volver a pasarlo**, y sobre los nueve
  dominios: Controlling tiene 24 subcapacidades y es el que aprieta.

  Se mide **desde la aplicación**, no desde dentro del informe, y no es un capricho: la ventana del
  informe no lleva scripts a propósito y además hereda una CSP que no admite scripts en línea, así
  que un botón ahí dentro no es posible. Desde la aplicación el documento está a mano, porque lo
  acaba de escribir ella.

Los números de `POR_DIAPOSITIVA` y el relleno de fila de `.tabla` están cuadrados entre sí. Apretar
las filas no es gratis en la otra dirección: con ellas más juntas, la tabla de nueve dominios
ocupaba dos tercios de la diapositiva y dejaba una franja blanca debajo que, proyectada, parece una
diapositiva a medio terminar.

Un SVG con `viewBox` y `height: auto` mide lo que diga su proporción **por ancho**: el mismo bullet
ocupa 4mm en una celda de tabla y 20mm en una tarjeta. Cada uso fija su altura en `estilos.js`; si
se añade un gráfico nuevo, hay que fijársela también.

### Rellenar desde la grabación, con Deloitte AI

La idea de los socios: grabar la sesión en Teams y que, con la transcripción y el acta del
facilitador, la herramienta se rellene sola. **Sin servidor y sin claves**: la IA es Copilot, con la
cuenta de Deloitte, y la herramienta solo le prepara el encargo y lee lo que contesta. La
transcripción **nunca pasa por la herramienta**: es del cliente y va solo a Copilot. Está en
**Sesión → Rellenar desde la grabación** (`app/rellenar.js`), en dos pasos:

- **Preparar.** «Descargar las instrucciones» baja `F3M-instrucciones-<dominio>.md`
  (`instruccionesParaLaIa()` de `informe/instrucciones.js`): las subcapacidades del dominio
  abierto con sus niveles, preguntas y documentación, la escala de `RUBRICA_GENERAL`, lo ya
  puntuado con sus notas y el formato de la respuesta. **Va como archivo y no para pegar**: el chat
  de Copilot corta lo largo, y FP&A son unos 31 KB. Se adjunta a Copilot con la transcripción en
  Word (Copilot no lee `.vtt`) y el acta, y se le escribe la frase que da la pantalla.
- **Revisar.** Se pega la respuesta entera —pegar ya la lee— y `leerPropuesta()` de
  `core/propuesta.js` busca el bloque JSON `f3m-propuesta-1`. Es tolerante a lo que hace un chat
  (texto alrededor, comillas tipográficas, comas de más, el bloque partido en dos) y estricto con
  lo que entra: un score que no es un entero del 1 al 5 o una subcapacidad de otro dominio se
  dejan fuera **y se dice** en una línea encima de la tabla. Una respuesta de otro dominio ofrece
  abrirlo. La tabla enseña, por subcapacidad, cada palanca de antes a después, la confianza, la
  primera cita con quién y en qué minuto, la nota propuesta y los avisos: en ámbar los de Copilot y
  en azul los de las reglas de coherencia, calculados sobre **cómo quedaría** si se acepta.

**Nada se guarda sin aceptarlo**, fila a fila, y **Deshacer** lo devuelve mientras nadie lo haya
vuelto a cambiar. La nota de Copilot **se añade** a las notas del taller en un párrafo aparte,
nunca las sustituye, y si no cabe en el límite del campo no se toca nada (`notaCombinada()`).
«Aceptar las de confianza alta» solo coge las filas que se pueden aceptar sin mirarlas
(`seAceptaDeGolpe()`): confianza alta, con algo que cambiar, **sin pisar una palanca ya
puntuada** y sin ningún aviso, ni de Copilot ni de las reglas. Lo demás, una a una. Lo aceptado
pasa por `aplicarCambiosDeSubcapacidades()` de `app/vistas/assessment.js`, que apunta cada
palanca para Ctrl+Z y respeta la retención del filtro de prioridad, como puntuar a mano.

**En pantalla la IA se llama «Deloitte AI»**, y el nombre vive en un solo sitio:
`NOMBRE_DE_LA_IA` de `core/propuesta.js`, del que tiran la pantalla y las instrucciones. Ha
cambiado dos veces —«IA de Deloitte», «Copilot» y ahora «Deloitte AI»—, y por debajo sigue siendo
Copilot con la cuenta de Deloitte. `index.html` lo lleva en sus `<span data-nombre-de-la-ia>`, y
`tests/casos-propuesta.js` comprueba que digan lo mismo y que fuera de los comentarios no quede
ningún nombre de antes: cambiarlo es esa constante y esos `span`.

**La propuesta vive solo en memoria**, por dominio y momento, mientras la pestaña esté abierta: ni
en `localStorage` ni en Firebase. Cerrar el diálogo y volver a abrirlo la conserva; recargar la
pierde, y basta con volver a pegar.

### Preparar con la documentación, antes de la sesión

Lo mismo, pero antes del taller y con los documentos que manda el cliente: **Sesión → Preparar con
la documentación**. La IA lee los documentos y devuelve una **hipótesis** de puntuación, las
**preguntas ajustadas** a lo que ha leído, lo que falta pedir y el foco de la sesión. Es la misma
ventana (`abrirRellenar("documentacion")`) y la misma revisión: cambian los textos del primer paso
(`MOMENTOS` en `app/rellenar.js`) y lo que se descarga, `F3M-instrucciones-previas-<dominio>.md`
(`instruccionesParaLaPreparacion()`).

- **El bloque dice de cuál es**, con `"origen": "documentacion"`. Lo que manda es lo que se pega, no
  el botón: una hipótesis pegada en la ventana de la grabación se revisa como hipótesis. Un bloque
  sin `origen` es de la sesión, como los de antes. Si se pegan bloques de los dos momentos, se lee
  el del primero y se dice que el otro se ha dejado fuera (`leerPropuesta()` devuelve `origen`).
- **Cada evidencia es un documento y su página** (`documento` y `pagina` en la cita), en vez de un
  minuto y quién lo dijo. Los avisos de la IA son otros (`INCOHERENCIAS_POR_ORIGEN`): no cuadra con
  lo puntuado, dos documentos que se contradicen y documentación antigua o sin fecha.
- **Las reglas de puntuar con documentos van en las instrucciones**, no en el código: lo
  documentado no es lo ejecutado (un manual o un diseño no pasan de 3 en Procesos ni en
  Organización), un sistema nombrado no es un sistema usado, un plan no cuenta, cargos y no
  nombres, y la nota empieza por «Según la documentación previa» para que en el acta se distinga de
  lo dicho en la sala.
- **Con más de 16 subcapacidades contesta por capacidades**, una respuesta cada vez y un bloque en
  cada una, porque una respuesta larga se corta. Se pegan todas juntas: los bloques se juntan.

**Las instrucciones nombran el agente `F3M Deloitte AI`** (`NOMBRE_DEL_AGENTE`): un agente de
Copilot que el equipo monta una vez, con el modelo F3M de los nueve dominios como conocimiento y
sin datos de ningún cliente. Los documentos del cliente se adjuntan en cada conversación. Sin el
agente funciona igual en una conversación nueva, porque las instrucciones descargadas lo llevan
todo. El agente, su configuración y su conocimiento no van en este repositorio, que es público:
son un entregable del equipo.

### Los avisos de coherencia

Reglas fijas, sin IA, en `core/coherencia.js`: palancas a 3 niveles o más de distancia, Tecnología
2 o más por encima de Procesos («automatizar un proceso que aún no está definido»), una
subcapacidad a 2 o más del resto de su capacidad (con al menos dos hermanas puntuadas), un 4 o un
5 sin notas del taller y una subcapacidad a medias. Los umbrales están en
`UMBRALES_DE_COHERENCIA` y **son una propuesta pendiente de confirmar con los socios**.

Salen en dos sitios y **nunca en lo que se proyecta**:

- **En la tarjeta del Assessment**, una franja «A revisar antes del acta» debajo de los scores, con
  todas menos «a medias»: puntuando palanca a palanca, saldría y se iría a cada clic. Lee las notas
  del campo mientras se escriben. No sale con la letra grande —es la densidad de proyectar—, ni en
  el modo taller, ni al imprimir.
- **En «Exportar PDF → Para el equipo → Revisar antes del acta · N»**, la lista entera del ámbito,
  agrupada por capacidad, cada una con un botón a su tarjeta. El aviso que sale al exportar el acta
  dice cuántas hay y lleva a esa lista.

Son avisos, no errores: la combinación puede ser la realidad del cliente, y entonces basta con que
la nota del taller lo explique. No bloquean nada.

## Reglas de negocio F3M

La fuente de verdad es `core/calculo.js`, y está cubierta por las pruebas. El README coincide.

**Tres palancas** (`PALANCAS` en `core/calculo.js`), con colores de marca Deloitte en
`core/presentacion.js`: Procesos `#86BC25` · Tecnología `#ED8B00` · Organización `#012169`.

**Objetivo de madurez**: configurable **por capacidad y por palanca**, vía `getCapabilityTargets()`
en `app/metricas.js`. `DEFAULT_TARGET_MATURITY = 4` es solo el valor por defecto cuando una capacidad no
tiene objetivo propio, no una constante fija del modelo.

El panel de objetivos lleva arriba una fila **«Todas las capacidades»**: cambiar ahí una palanca la
pone igual en todas las capacidades del dominio, y si no coinciden dice «Varios». **«Usar estos
objetivos en los nueve dominios»** copia, tras confirmar, las palancas que coinciden a todos los
dominios cargados; las que dicen «Varios» no se tocan, y el diálogo lo enumera. Va en una sola
escritura, `persistTargetsDeDominios()`, para que en un escenario compartido no queden unos
dominios cambiados y otros no.

**Cálculo** (`calcularMetricas()` en `core/calculo.js`):

- El gap del ítem es `max(0, objetivo medio - score medio)`, los dos de las palancas puntuadas: la
  resta de lo que enseña la tarjeta. Con objetivo 4 y scores `[3, 2, 5]` el gap es `0,67`. Una
  palanca por encima del objetivo compensa a las de debajo.
- **Antes era el promedio de los gaps por palanca** (`max(0, target - score)` cada uno), y ese caso
  daba `1,0`. Se pasó a la resta sencilla en octubre de 2026 porque en el taller no cuadraba con
  la media y el objetivo proyectados; si se vuelve al de por palanca está por decidir. Los gaps de
  cada palanca se siguen calculando en `metrics.gaps`, aunque hoy no se enseñan.
- Solo entran en los promedios las palancas **con score informado**.
- Sin ninguna palanca puntuada, el ítem queda `isPending: true`, con prioridad y oleada
  `"Pendiente"`. No se inventan valores para lo no evaluado.

**Nivel resultante** (`getMaturityLevel()`), a partir del score medio:

| Score | Nivel |
|---|---|
| `< 1.5` | 1 - Inicial |
| `< 2.5` | 2 - Estructurado |
| `< 3.5` | 3 - Estandarizado |
| `< 4.5` | 4 - Optimizado |
| `>= 4.5` | 5 - Avanzado/Referente |

**Prioridad** (`priorityFromGap()`): gap `>= 2` → Alta · `>= 1` → Media · resto → Baja.

**Oleada** (`oleadaDesdePrioridad()`): Alta → Oleada 1 · Media → Oleada 2 · Baja → Oleada 3.

**Agregación por capacidad** (`agregarPorCapacidad()`): una sola función para la tabla resumen, el
heatmap, el PDF y el CSV. Las medias por palanca usan todas las subcapacidades con esa palanca
puntuada; score medio, objetivo medio y gap solo las que tienen alguna palanca puntuada.

**Agregación por dominio** (`agregarPorDominio()`): la hermana de la anterior, para el Overview, con
las mismas reglas de promedio. Dos cosas propias:

- Se promedian **métricas de subcapacidad, nunca filas de capacidad ya promediadas**. Un dominio con
  capacidades de 2 y 8 subcapacidades daría otro número con una media de medias, y no coincidiría
  con el PDF.
- El **objetivo por palanca del dominio** (`objetivoProcesos` y compañeros, los que dibuja el radar)
  promedia **todas** las subcapacidades, también las pendientes. El objetivo es configuración, no
  medición: si contara solo lo puntuado, la línea de referencia del radar se movería cada vez que se
  rellena una celda en un taller. Es distinto de `targetMedio`, la columna "Objetivo medio" de la
  tabla, que sí cuenta solo lo evaluado — igual que en la agregación por capacidad.

### Cachés de cálculo

`calculate()` en `app/metricas.js` envuelve a `calcularMetricas()` con una caché por ítem, y
`getCapabilityTargets()` devuelve la misma referencia mientras los objetivos no cambien.

**Ninguna se invalida a mano**: los valores se recalculan siempre y la caché solo decide si
reutiliza el resultado anterior. Si un score o un objetivo cambia, la comparación falla y se
recalcula. No hay que acordarse de vaciar nada al tocar el estado.

## Persistencia y escenarios compartidos

- **Local**: `localStorage`. La clave (`STORAGE_KEY`) es `f3m-fpa-assessment-scenario` sin escenario
  compartido, y `f3m-fpa-assessment-scenario:<id>` con él. **Es por escenario a propósito**: con una
  clave única, abrir el escenario de un cliente y después el de otro dejaba los datos del primero en
  pantalla cuando la lectura remota del segundo fallaba. El nombre de quien edita va aparte, en
  `f3m-nombre-editor`.

  Con la herramienta abierta en **dos pestañas**, en local, cada una se pone al día con lo que guarda
  la otra (`escucharOtrasPestanas()` en `app/persistencia.js`, con el evento `storage`): cada
  guardado escribe la copia entera, y sin eso lo guardado en una borraba lo de la otra. **Ctrl+S**
  descarga una copia, como «Sesión → Guardar una copia».

  En modo local el trabajo solo vive en ese navegador, así que `app/copias.js` lleva la cuenta de
  si tiene copia fuera: `f3m-ultima-copia` (cuándo se guardó o se abrió la última) y
  `f3m-cambios-sin-copia-desde` (el primer cambio después). «Guardar una copia» dice cuándo fue la
  última, y con cambios de **más de un día** sin copia, el botón «Sesión» lleva un punto ámbar.
  Un día y no antes: durante el taller el trabajo está a salvo, y un aviso que salta delante del
  cliente a los cinco minutos acaba ignorado. En un escenario compartido no se dice nada.
- **Compartido**: parámetro de URL `?scenario=<id>`. Lee y escribe en `scenarios/<id>` de la
  Realtime Database. El id se valida contra `/^[a-zA-Z0-9_-]{20,120}$/` en `getScenarioIdFromUrl()`.

Al tocar el flujo de guardado, tener en cuenta:

- Todo lo que va a Firebase pasa por `sanitizeScenarioForFirebase()`, que delega en
  `normalizarEscenarioParaFirebase()` de `core/escenario.js`. **Construye el escenario desde cero**
  con los campos que las reglas admiten: un campo de más hace que Firebase rechace la escritura
  entera, no solo ese campo.
- El flag `isApplyingRemoteScenario` evita que un cambio recibido de Firebase se vuelva a escribir
  en Firebase. **No eliminarlo** al refactorizar el guardado.
- `snapshotRemotoPendiente` guarda el snapshot que llega mientras estamos escribiendo, para
  aplicarlo después en vez de descartarlo.
- Las escrituras normales son **granulares por ruta** (`persistGranularChange()`), no del payload
  completo. Las únicas escrituras completas son crear escenario, importar y restaurar.
  Lo aceptado en «Rellenar desde la grabación» va por `persistCambiosDeSubcapacidades()`: las
  mismas rutas que puntuar a mano (`scores/<palanca>`, `comentario` y `lastEditedBy`), pero todas
  en **una sola escritura**, para que «Aceptar las de confianza alta» no deje la mitad guardada.
- El **nombre del cliente** (`cliente`, en la raíz del escenario) viaja siempre en su propia
  escritura, `persistCliente()`, y nunca dentro de una completa. Es el campo más nuevo de las
  reglas: si las publicadas en la consola aún no lo conocen, una escritura completa que lo llevara
  se rechazaría entera, puntuaciones incluidas. Separado, lo peor es que no se comparta el nombre.
- El **logo del cliente** (`logo`) y los **próximos pasos** (`proximosPasos`, por dominio) siguen
  la misma regla y por el mismo motivo: `persistLogo()` y `persistProximosPasos()`, cada uno en su
  escritura, y se reenvían por separado después de cada escritura completa. Sin las reglas nuevas
  publicadas en la consola funcionan en local y no se comparten; nada más deja de guardarse.
- **Los dominios que no aplican** (`dominiosExcluidos`, en la raíz, como `{ fiscal: true }`)
  siguen la misma regla: `persistDominiosExcluidos()`, en su propia escritura y reenviada tras cada
  escritura completa. Sin las reglas nuevas publicadas, en un escenario compartido el chip se pone
  en rojo al cambiarlos y el resto del equipo sigue viendo los nueve; no se pierde ni una puntuación.
- El logo viaja **dentro del escenario, como data URL**, y no como archivo aparte: así va en las
  copias y en el escenario compartido sin otro almacenamiento. Por eso `reducirLogo()` lo deja en
  640×240 como mucho y por debajo de `LIMITE_DE_LOGO`. Solo PNG, JPEG o WebP: **un SVG se acepta
  pero se guarda ya dibujado en PNG**, porque un SVG puede llevar código y lo que se guarda lo puede
  escribir cualquiera con el enlace. Se lee con `FileReader` y no con `URL.createObjectURL()`: la
  CSP solo admite imágenes de la propia web y `data:`, y un `blob:` se bloquea.
- **Ctrl+Z deshace la última puntuación** (`deshacerUltimaPuntuacion()` en
  `app/vistas/assessment.js`). Se apunta en `aplicarScore()`, por donde pasan la tarjeta, el modo
  taller y las teclas, y se guarda como cualquier otra puntuación. No deshace en un dominio que no
  está abierto ni pisa un cambio posterior —de otra persona o de una copia abierta después—: en los
  dos casos lo dice y no toca nada. En un campo de texto la tecla sigue siendo del campo.
- El indicador de guardado tiene un estado `error` real. **Ningún `catch` puede terminar en un
  mensaje de éxito**: es el fallo que más caro sale en una sesión con cliente.

### El contrato con las reglas de Firebase

`core/escenario.js` es el **espejo en JavaScript de `database.rules.json`**: campos admitidos en
cada nivel, longitudes máximas, estados válidos y campos de autoría.

**Si se cambia `database.rules.json`, hay que cambiar `core/escenario.js` también.** Esto ya no
depende de que alguien se acuerde: `tests/casos-reglas.js` lee el archivo de reglas y compara campo a
campo los límites, los campos admitidos, los cerrojos `$otro...` y los rangos de score. Si los dos
dejan de decir lo mismo, el CI se pone rojo.

Lo que **no** puede comprobar ninguna prueba es que las reglas desplegadas en Firebase coincidan con
las de este repositorio. Eso se mira en la consola.

`revisarEscenario()` revisa un archivo importado **antes** de aplicarlo: lo que no es un escenario
de esta herramienta no llega a tocar los datos, y lo que se puede arreglar al vuelo se enumera en el
aviso en vez de corregirse en silencio.

### Aviso de seguridad — Firebase

**`SECURITY.md` es el documento completo**: qué protege la herramienta, qué no, qué datos guarda y
dónde, y los procedimientos. Lo que sigue es lo que hay que tener presente al tocar este código.

La configuración de Firebase está en claro en la cabecera de `app/firebase.js` (`apiKey`, `databaseURL`,
`projectId`…). En una web app de Firebase esto es **público por diseño** y no constituye un secreto
filtrado: la autorización la dan las reglas, no el secreto de la clave.

Las reglas de `database.rules.json` exigen `auth != null`, validan campo a campo y rechazan
cualquier campo no declarado. Pero **el repositorio no puede garantizar qué reglas están
desplegadas**: eso se comprueba en la consola de Firebase. Si las reglas activas fueran las
permisivas, cualquiera con la URL de la base —que está en el código público— podría leer y escribir
todos los escenarios.

Y conviene no confundirse con lo que aporta `auth != null`: la autenticación es **anónima y
abierta**, así que da atribución y una barrera frente al `curl`, no control de acceso. **El enlace
sigue siendo la credencial.**

Al tocar el guardado, tener presente que hay una puerta de identidad:
`hayIdentidadParaEscribir()` corta la escritura antes de intentarla si no hay `usuarioActual`. No
quitarla al refactorizar — sin ella, el rechazo de las reglas llega disfrazado de fallo de red.

El README documenta el orden de despliegue y los scripts de rotación, borrado y auditoría.

## Datos: flujo Excel → JSON

Los 9 archivos `F3M_*.xlsx` de la raíz son la fuente desde la que se generan los JSON de datos.
`scripts/convert_domains.py` lee la hoja `Assessment` (y la hoja opcional `AI Overlay`) de cada uno y
escribe `data/domains/*.json`:

```powershell
python scripts/convert_domains.py
```

Requiere `openpyxl`. Consecuencia práctica: si se editan los JSON a mano, la siguiente ejecución del
script sobrescribe esos cambios.

## Los casos de uso de IA van por otro camino

El **título** de cada caso viene de la hoja `AI Overlay` del Excel de dominio y acaba en `ai.cases`,
una cadena `"a; b; c"` dentro de cada subcapacidad. Lo que el caso **hace** y sus **dos etiquetas**
—tipo de IA y tipo de valor— viven en `data/casos-ia.json`, y la aplicación las cruza al pintar.

**El cruce es por el título, exacto.** Son 100 fichas para 413 apariciones: meterlas dentro de cada
subcapacidad serían 413 copias repartidas por los nueve archivos de datos, y renombrar un caso
obligaría a tocarlas todas.

Aquí la dirección del flujo se invierte respecto a todo lo demás: **el repositorio es la fuente y el
Excel del equipo es la salida**, que se regenera con `scripts/generar_excel_casos_ia.py` y por eso
no se versiona. `scripts/bootstrap_casos_ia.py` es el arranque de una sola vez que trajo los tres
campos al repositorio; se conserva por trazabilidad. Si el equipo corrige una etiqueta en su copia,
hay que traerla al JSON a conciencia.

Un título que se renombre en un sitio y no en el otro no rompe nada visiblemente: la ficha se pinta
con el título solo, sin etiquetas ni frase, y eso no se distingue de un caso sin clasificar. Por eso
`check_domains_sync.py` cruza las dos listas en las dos direcciones y pone el CI en rojo.

### Y cada caso dice de dónde sale

Cada caso de `data/casos-ia.json` lleva `fuentes`: el documento de la biblioteca, la página o
diapositiva —la del visor, no la impresa— y el texto exacto con el que aparece allí, en inglés. La
primera es la que abre **«Más información»**, en cualquier ficha: el detalle del Assessment, el
modal de IA del Roadmap y la pestaña IA. Las demás salen en el visor como «También en».

Cuatro casos no aparecen con esas palabras en los documentos y apuntan a la diapositiva de su área,
con `"alcance": "area"` y una `nota`. El visor los marca como **referencia aproximada**: delante del
cliente, el consultor tiene que saber si lo que se abre es el caso o su contexto.

Los documentos y su número de páginas están en `data/biblioteca.json`, y los archivos en
`biblioteca/`. Lo que se enseña dentro de la herramienta **tiene que ser un PDF**: es lo único que
el navegador sabe abrir en una página concreta. Un PowerPoint lleva al lado su PDF exportado, y lo
que se descarga es el original. Cómo se añade un documento: `biblioteca/LEEME.md`.

El visor es el del propio navegador, en un iframe, y no una librería: pdf.js sería más de un
megabyte vendorizado para enseñar algo que Chrome, Edge y Firefox ya enseñan. La CSP no cambia: el
iframe hereda `default-src 'self'`. **No poner `frame-src 'none'`**: dejaría el visor en blanco.

`core/biblioteca.js` descarta, sin corregir, cualquier fuente que no lleve a una página que existe,
y `check_domains_sync.py` dice en el CI cuál se ha descartado: archivos que faltan, páginas fuera de
rango, casos sin fuente o sin texto. Un documento que no cita ningún caso es solo un aviso: lo
natural es subirlo antes de terminar de apuntar sus casos. Lo que no comprueba es que `total`
coincida con el PDF ni que la página sea la buena: eso se mira abriéndola.

## Renombrar una capacidad o una subcapacidad

El nombre de la capacidad **es la clave** de sus objetivos guardados (en Firebase, en la copia local
y en los JSON exportados), y la red de las subcapacidades guardadas sin id. Cambiarlo solo en el
Excel no rompe nada a la vista: los objetivos que el equipo hubiera ajustado vuelven al de por
defecto, en silencio, y el gap cambia.

Por eso un renombrado son tres pasos:

1. El Excel del dominio, en **todas** las hojas donde aparece (Assessment, Resumen, Heatmap,
   Roadmap, AI Overlay, Instrucciones y la caché del gráfico). Si se edita con `openpyxl`, ojo:
   **descarta los gráficos al guardar**. El de Tesorería se cambió sustituyendo el texto dentro del
   `.xlsx` (`xl/sharedStrings.xml` y `xl/charts/chart1.xml`), que no toca nada más.
2. `python scripts/convert_domains.py`, y comprobar que el diff de `data/domains/` es solo ese nombre.
3. Una entrada en `CAPACIDADES_RENOMBRADAS`, en `core/coincidencias.js`, con el nombre que tenía.
   `capacidadVigente()` traduce el antiguo al nuevo **solo** si el antiguo ya no existe en el dominio
   y el nuevo sí, así que no hace falta que la entrada sepa de qué dominio es para no equivocarse.

**Una subcapacidad** se renombra igual, con su entrada en `SUBCAPACIDADES_RENOMBRADAS`. Ahí el nombre
pesa menos: lo guardado se reconoce por el id, y el id sale del prefijo «1.1» del nombre
(`make_id()` en `scripts/convert_domains.py`), así que **el prefijo no se toca**. La entrada es la
red de los escenarios anteriores a los ids.

Al sustituir textos dentro del `.xlsx`, ojo: Excel guarda cada cadena **una sola vez** en
`xl/sharedStrings.xml`, y la comparten todas las celdas que dicen lo mismo. Antes de cambiar una hay
que mirar qué celdas apuntan a ella, o el cambio se cuela en otra subcapacidad.

## Añadir un dominio nuevo

**Un solo sitio**: una entrada en `data/domains.json`, con `id`, `label`, `title`, `group`, `source`
(el Excel) y `dataUrl`. De ahí lo leen `scripts/convert_domains.py` (para saber qué convertir) y
`app.js` (para las rutas de datos y para pintar el conmutador).

Después:

```powershell
python scripts/convert_domains.py
python scripts/check_domains_sync.py
```

Los tres `group` válidos están en `groups`, dentro del mismo archivo: `Transaccionales y operativos`,
`Técnicos y especializados`, `Estratégicos y de negocio`.

`check_domains_sync.py` detecta lo que suele fallar: un Excel que no existe, un campo que falta, un
grupo inventado, un id repetido y un JSON huérfano que el catálogo no menciona. También cruza el
catálogo de casos de IA con los títulos que usan las subcapacidades, en las dos direcciones, y la
biblioteca con las fuentes de cada caso.

## Convenciones

- Trabajo en ramas `feature/<tema>`, PR contra `main`.
- Mensajes de commit en español, explicando **por qué** además de qué.
- Los comentarios del código explican decisiones, no mecánica. Los que hay documentan por qué se
  descartó una alternativa: conviene leerlos antes de "simplificar" algo que parece redundante.

## Verificación

### Pruebas automáticas

```powershell
python scripts/check_domains_sync.py
```

Verifica el catálogo de dominios, el catálogo de casos de IA, la biblioteca de IA con las fuentes
de cada caso y que los 9 JSON coinciden con sus Excel. Código de salida `1` si algo falla.

Se prueban en `tests/`, sin dependencias, todos los módulos que no necesitan navegador: las reglas
de negocio, los objetivos, la coincidencia de subcapacidades, el contrato de escenario y su espejo
con `database.rules.json`, el formato de presentación, la exportación a CSV y a Excel —el .xlsx leído de vuelta—, la biblioteca de IA
—que una fuente rota no llegue a la pantalla—, el buscador, el informe —el deck que arma `informe/pdf.js`, las
primitivas SVG y la lectura de las medidas de desborde—, la preparación del taller, con su rúbrica
comparada con la de `index.html`, el acta, con sus cifras comparadas con las del Dashboard, el
resumen de una página, con las suyas comparadas con las del panorama del informe, las reglas de
coherencia a un lado y otro de cada umbral, y la lectura de la respuesta de la IA —lo que se
tolera, lo que se rechaza y que el ejemplo de las propias instrucciones se lee sin un problema—.

- **En el navegador**: con el servidor en marcha, abrir `http://localhost:8000/tests/`. Es la forma
  que funciona en cualquier equipo, sin instalar nada.
- **Desde la línea de comandos**, si hay Node: `node tests/ejecutar.mjs`. Sale con código `1` si
  falla algo, listo para CI.

Los dos ejecutan los mismos casos. Al tocar `core/`, `informe/` **o `database.rules.json`**,
ejecutarlas.

La medida de desbordes del informe no va con esos: necesita un navegador que maquete de verdad. Se
pasa con **`?comprobar=desbordes`** en la dirección, exportando el informe. Su parte pura —la
lectura de las medidas— sí está en `tests/casos-informe.js`.

Ojo con el navegador: los módulos ES se cachean con ganas, y un cambio en `core/` puede no verse al
recargar. Si un resultado no cuadra con lo que acabas de editar, sirve en un puerto distinto —origen
nuevo, caché vacía— antes de dar por buena la prueba.

### Comprobación manual en el navegador

El CI (`.github/workflows/verificacion.yml`) ejecuta en cada PR esas dos cosas y además
`check_module_version.py` y `check_modules.py`, que caza los imports rotos de `app/` que las
pruebas no ven porque no cargan el navegador. No hay linter, y el resto se comprueba a mano:

1. `python -m http.server 8000` → `http://localhost:8000/`.
2. Consola del navegador **en silencio**. Un arranque correcto no imprime nada: lo que aparezca
   ahí es un `warn` o un `error` de verdad, y hay que mirarlo. **Recargar y mirarla otra vez**: la
   segunda visita va con el service worker activo, y es donde salían los avisos de las precargas.
3. **Los dos temas y las dos densidades.** La luna (el sol en oscuro), a la derecha de «Sesión», y «Presentación → Letra grande» son
   independientes y se combinan: probar las cuatro combinaciones al menos en Overview y Heatmap,
   que son las que codifican datos en color y en tamaño. Sin elección guardada, cambiar el tema del
   sistema con la pestaña abierta tiene que arrastrar la herramienta. En Presentación, los campos
   del Roadmap y de las notas se ven como texto, sin caja ni flecha, y los scores como la escala
   «1 2 3 4 5» con el elegido en su color; todo se sigue pudiendo editar, y la caja vuelve con el
   ratón encima o con el foco.
4. Recorrer las seis vistas:
   - **Overview**: los 4 KPIs, el titular, las barras, la tabla por dominio, los 3 radares de 9
     ejes y «Lo más urgente», cuyas fichas abren su tarjeta en el Assessment de su dominio.
     Cambiar de dominio en el conmutador **no** debe cambiar ninguna cifra del Overview.
   - **Dashboard**: KPIs, titulares ejecutivos, barras de prioridad y palanca, y los 3 radares.
   - **Assessment**: cambiar un score y comprobar que se recalculan nivel, gap, prioridad y oleada,
     **sin perder el foco ni cerrar los paneles de detalle abiertos**. En «Ver detalle», el bloque
     de casos de IA trae de 2 a 4 fichas, cada una con sus dos etiquetas y su frase: un título
     suelto, sin etiquetas, es un cruce roto. Puntuar también con teclado: Tab llega a cada
     palanca, las teclas 1 a 5 y las flechas puntúan, y Suprimir la deja sin puntuar; pulsar
     otra vez el número elegido también. **Ctrl+Z** deshace la última puntuación y lo dice en un
     aviso; con el foco en las notas deshace lo escrito y no la nota. Las «Notas del taller» del detalle son el mismo
     comentario que el Roadmap: lo escrito en uno aparece en el otro y en el informe. «Siguiente
     sin puntuar», en la barra de pestañas junto al dominio, lleva desde cualquier vista del
     dominio a la próxima tarjeta sin ninguna palanca puntuada, con el foco en su primer score, y
     sin filtros su cifra cuadra con la de la pestaña Assessment.
   - **Modo taller**: **Presentación → Modo taller**, desde cualquier vista, abre el Assessment y en él,
     a pantalla completa, la tarjeta en la que se estaba trabajando, la última tocada o la primera
     que se ve. Puntuar ahí se ve en la tarjeta al salir y el chip de guardado sigue a la vista; las
     notas son las mismas del detalle. «Siguiente» y Av Pág recorren solo lo que dejan los filtros
     («1 de 4» con una capacidad elegida). Tab no sale del modo taller, Ctrl+K no abre el buscador
     encima, y Escape vuelve a la tarjeta en la que se estaba, con el foco en su primer score.
     Pulsar un caso de IA abre su documento encima: el primer Escape cierra solo el visor y deja
     el foco en el caso, y el segundo sale del modo taller. «Guía de scoring», en la barra, cambia
     los niveles por la guía: puntuar con ella abierta mueve «Hoy» en la columna de esa palanca,
     Escape vuelve a los niveles sin salir, «Siguiente» llega a la próxima con sus niveles, y en la
     apertura, el cierre y los pasos el botón no está. Abrirlo sin haber tocado ninguna
     tarjeta empieza en la apertura, que cabe sin desplazarse en los nueve dominios; «Empezar»
     lleva a «1 de N» y cada capacidad de la apertura, a su primera subcapacidad. «3 de 20» abre el
     índice con el foco en la actual: las flechas y Intro llevan a otra, y Escape cierra solo el
     índice. Cambiar de dominio en el desplegable de arriba lleva a la apertura del nuevo sin
     salir, y al salir el Assessment está en ese dominio.
     La raya verde de debajo de la banda crece con cada «Siguiente» y llega al final en el cierre.
     Puntuar y pulsar enseguida «Siguiente»: el chip de guardado no lo tapa. Tras la última, «Cierre
     del taller»: sin desplazarse en los cuatro modos, sus cifras son las del acta que sale de
     «Para el equipo», en la barra; «Copiar el texto del correo», ahí mismo, deja el correo en el
     portapapeles, y cada una de las tres brechas vuelve a su subcapacidad. «Próximos pasos →»,
     desde el cierre: escribir tres con Tab e Intro, quitar uno con ×, y llenar hasta diez sin que
     la pantalla se desplace; salen en el acta, en el correo y en el índice («Próximos pasos · 3»),
     y siguen tras recargar. «Siguiente» y «Anterior» entran con un fundido desde su lado; al
     puntuar, encima de los niveles solo están la media y el objetivo, la media salta cuando cambia
     de nivel, y el score medio y el gap cuentan hasta el nuevo: el gap es el objetivo menos la
     media, sin más (con 3, 2 y 5 contra 4, 0,67). Con «reducir movimiento» activado en el sistema, nada de eso se mueve. Probarlo en los
     cuatro modos de tema y densidad a 1366×768: ninguna de las 152 subcapacidades necesita
     desplazarse, tampoco con la guía de scoring abierta.
   - **Heatmap**: desplegar y plegar capacidades pulsando en cualquier parte de su fila, y con
     Intro sobre su nombre; la flecha gira, y las subcapacidades entran en cascada y se funden al
     plegar. Pulsar una abre su tarjeta en el Assessment, resaltada y con el foco en su
     primer score.
   - **Roadmap**: comprobar que respeta los filtros activos y que la cifra de iniciativas cuadra.
     Va agrupado por oleada, con una fila de cabecera por oleada y las pendientes al final, y por
     eso no hay columna «Oleada». «Último cambio» solo sale si alguna fila tiene autoría, es decir,
     en un escenario compartido: sin ella, la tabla cabe a 1280 px.
     Cuando cabe a lo ancho, la tabla crece con la página y su encabezado se queda bajo las
     pestañas; cuando no cabe —Presentación, o menos de 1366 px— vuelve a su caja con desplazamiento
     propio. Lo decide `setupCajaDelRoadmap()`. Al tocar los anchos de sus columnas, medir con la
     barra de desplazamiento visible, como en Windows: un Chromium sin ella da 17 px de más.
   - **IA**: los 4 KPIs, las dos tarjetas de la biblioteca y los 100 casos. «Ver sus N casos»
     deja exactamente N fichas. «Más información» abre el documento en la página del caso, con su
     texto en inglés encima para encontrarlo; probarlo también desde el detalle del Assessment y
     desde el modal de IA del Roadmap, donde **Escape cierra solo el visor** y el foco vuelve al
     modal. Cambiar de dominio no cambia nada en esta pestaña, salvo con el orden «Prioridad del
     cliente», que sigue las puntuaciones y no el dominio abierto.
5. Con un filtro puesto, comprobar que **KPIs, tabla, radares, heatmap, roadmap, CSV y PDF dan el
   mismo recuento** — y que el **Overview no cambia**, que es lo suyo. **«Exportar Excel»** es un
   menú: «Excel de {dominio}» lleva lo que dejan los filtros, lo dice en su nota, en un aviso y en
   la portada del archivo, y se apaga si no dejan nada; «Excel de todo el proyecto» lleva los
   dominios que aplican, sin filtros, con una hoja por dominio, capacidad y subcapacidad. Abierto
   en Excel: abre sin avisos de archivo dañado, los números se pueden sumar, el score medio lleva
   el color del heatmap, la cabecera y los nombres se quedan fijos y cada columna tiene filtro.
   Plegado en «En CSV», el CSV de los dos sigue bajando, con las tildes bien y «Casos de IA» al
   final.
6. Ir y volver entre Overview y Dashboard: los radares de los dos siguen correctos (5 ejes de
   capacidad y 9 de dominio).
7. **El informe.** Exportar desde **cada una de las seis vistas**, incluidos el Roadmap y la IA
   sin haber pasado por Dashboard ni Overview: los **seis** radares tienen que salir pintados, los
   3 de dominio y los 3 de la parte global. En el diálogo, «Guardar como PDF» con **«Gráficos de
   fondo» activado** —sin eso las portadas y el heatmap salen en blanco—, y comprobar que **ninguna
   diapositiva desborda** a una segunda página. Para eso, abrir con `?comprobar=desbordes` y volver
   a exportar: el aviso dice si alguna se recorta y cuál va más justa. Hacerlo también sobre
   **Controlling**, que con 24 subcapacidades es el dominio que aprieta. Y el **de todo el
   proyecto**, con los nueve dominios puntuados: un capítulo por dominio, cada uno con sus tres
   radares, el índice por partes y ninguna diapositiva recortada. Al terminar, el Dashboard
   tiene que seguir enseñando los radares del dominio abierto.
   **El resumen de una página**, del mismo menú: una sola diapositiva, clara aunque se exporte en
   oscuro y con letra grande, con las mismas cuatro cifras que el panorama del informe y un radar
   en el que se leen los nueve dominios. Con `?comprobar=desbordes`, también cuando los pasos y sus
   responsables son largos. Sin nada puntuado en ningún dominio, el botón está apagado.
   Con **una nota del taller muy larga** (dos mil caracteres) y un responsable de cien, la nota
   sale entera, a lo ancho, y la medida de desbordes sigue en verde. Los radares del informe
   llenan su tarjeta, también exportando en oscuro o con letra grande, y antes de la tabla del
   roadmap va «Roadmap por oleadas», que sigue en verde con responsables de cien caracteres.
   **La preparación del taller**, del mismo menú: antes de abrirse pide los datos de la sesión;
   «Cancelar» no abre nada, Intro genera, lo escrito sale en la primera página y vuelve relleno la
   próxima vez en ese dominio, y en blanco quedan los huecos de siempre. Vertical, sin una
   puntuación, cada subcapacidad entera en su página y el índice entero en la primera, **también
   con el logo del cliente puesto** y con los datos de la sesión rellenos. Con un filtro de capacidad, el menú y el
   aviso dicen cuántas lleva, y el número de su capacidad es el suyo («3», no «1»).
   **El acta del taller**, del mismo menú: sus cuatro cifras son las del Dashboard, las notas del
   taller salen debajo de su subcapacidad y lo sin puntuar va a «Quedó pendiente» con sus casillas.
   En un dominio sin nada puntuado, el botón está apagado y lo dice. «Copiar el texto del correo», igual, y pegado
   en un correo dice la misma frase que la portada del acta.
8. Cambiar el objetivo de una capacidad en Fiscal y comprobar que en el Overview **solo** se mueve
   la fila de Fiscal. En la fila «Todas las capacidades», cambiar una palanca la pone igual en
   todas y cambiar después una sola la deja en «Varios»; «Usar estos objetivos en los nueve
   dominios» mueve las nueve filas del Overview y no toca las palancas en «Varios».
9. **Los radares se pulsan.** En el Overview, pulsar el nombre de un dominio abre su Dashboard. En el
   Dashboard, pulsar el nombre de una capacidad abre el Assessment en su primera tarjeta, con todas
   las de esa capacidad resaltadas y el foco en su primer score, **sin tocar los filtros**. Lo
   mismo al pulsar una fila de cada tabla resumen. El cursor cambia a mano solo encima de un nombre o de un vértice.
10. Cambiar de dominio y confirmar que los datos se recargan. Con **Ctrl+K**, escribir
   «conciliacion» sin tilde: salen las de varios dominios, las flechas mueven la selección e Intro
   abre su tarjeta en su dominio, con el foco en su primer score. Escape cierra y devuelve el foco.
11. Recargar la página y confirmar que el escenario persiste, y que se vuelve **al mismo dominio
   y a la misma altura** aunque no se haya guardado nada en él. En modo local, «Sesión → Guardar
   una copia» dice cuándo fue la última; para ver el punto ámbar sin esperar un día, poner
   `f3m-cambios-sin-copia-desde` a una fecha de anteayer en `localStorage` y recargar. Guardar
   una copia lo quita.
   «Sesión → Poner el logo del cliente», con un PNG y con un SVG: el menú enseña la miniatura, y
   el logo sale en la portada de los dos informes, en la preparación, en el acta y en la apertura
   del taller; sigue tras recargar y «Quitar el logo» lo quita de todos. Un archivo que no es una
   imagen da un aviso, no un error en la consola.
   «Sesión → Dominios del cliente», quitando tres: el conmutador, el Overview (título, tabla,
   radares de seis ejes y «Lo más urgente»), el buscador, la pestaña IA, el desplegable del modo
   taller y el informe de todo el proyecto dejan de enseñarlos, y junto al chip del dominio sale
   «3 dominios no aplican a …». Quitar el abierto lleva al primero que aplica; dejarlos todos sin
   marcar no deja guardar. Sigue tras recargar, viaja en «Guardar una copia» y al volver a
   marcarlos vuelven con lo que tenían. Con dos dominios no hay radar en el Overview, ni
   diapositiva de radar, ni radar en el resumen, que lo dice.
12. Si se ha tocado el flujo compartido: probar con `?scenario=<id-de-prueba>` (el README documenta
   uno seguro), y cortar la red desde las herramientas de desarrollo para comprobar que el chip de
   guardado se pone **rojo**.
13. **El movimiento.** Con la red lenta (Network → Slow 3G), al arrancar se ven formas grises en el
   Overview y el Dashboard, y desaparecen todas al llegar los datos. Puntuar la última subcapacidad
   de un dominio hace destellar su botón y el contador de la pestaña, con un check que se va solo;
   recargar no lo repite. Al arrancar y al entrar en el Overview o el Dashboard, los radares crecen
   desde el centro; puntuar en el Assessment y volver al Dashboard hace contar los KPIs y deslizarse
   las barras, y en la propia tarjeta el número salta y el score medio y el gap cuentan. Cambiar
   de dominio funde la vista. Los menús, el buscador y los modales
   aparecen suaves, el aviso baja y se va fundiéndose, y el chip dibuja su check. «Ver detalle» se
   despliega y se pliega sin saltos. Exportar el informe justo al entrar en el Dashboard da los
   radares enteros. Con «reducir movimiento» en el sistema, nada de esto se mueve.
14. **Los menús y los modales.** Con el foco en «Sesión», flecha abajo abre el menú y entra; las
   flechas lo recorren y Tab, al salir, lo cierra. Abrir «Ver criterios F3M» o cualquier diálogo no
   mueve la página de detrás ni un píxel: mirar el botón del tema, arriba a la derecha.
15. **Imprimir.** Ctrl+P desde el Heatmap y desde el Roadmap, también en oscuro y con letra
   grande: sale solo la vista, apaisada, en claro, con las tablas enteras y una línea arriba con el
   cliente, el dominio y la fecha. Al cerrar el diálogo, la pantalla vuelve a como estaba.
16. **Si no arranca.** En las herramientas de desarrollo, bloquear `app/taller.js` (Network →
   clic derecho → Block request URL) y recargar: en vez de «Cargando los datos…» sale «La
   herramienta no ha terminado de cargar», con su botón.
17. **Sin conexión.** Abrir la herramienta una vez con red y esperar unos segundos; en las
   herramientas de desarrollo, Application → Service workers lo enseña activo. Cortar la red
   (Network → Offline): sale el aviso de que sigue funcionando. Recargar: se abre igual, con lo
   puntuado, cambia de dominio y «Más información» abre su documento. Al volver la red, el aviso se
   va. Con `?scenario=` y sin red, el chip se pone rojo y el aviso dice que el equipo no ve los
   cambios.
18. **Rellenar desde la grabación y los avisos de coherencia.** Puntuar Procesos 1 y Tecnología 4
   en una subcapacidad: su tarjeta enseña «A revisar antes del acta»; con la letra grande y en el
   modo taller, no. «Exportar PDF → Para el equipo → Revisar antes del acta · N» lista las mismas y
   cada botón lleva a su tarjeta. «Sesión → Rellenar desde la grabación»: la descarga es el `.md`
   del dominio abierto; pegar un texto sin bloque dice por qué no se lee, y una respuesta de otro
   dominio ofrece abrirlo. Con una respuesta buena (se puede escribir a mano siguiendo el ejemplo
   del final de las instrucciones): aceptar una fila guarda sus scores y **añade** la nota a las
   que había; Deshacer la devuelve; «Aceptar las de confianza alta» no toca ninguna fila que pise
   lo puntuado o tenga avisos. Escape cierra y deja el foco en «Sesión», y volver a abrir enseña
   la misma propuesta. En un escenario compartido, cada aceptación es **una** escritura y el chip
   se queda en verde. A 1366×768 con letra grande la tabla deja ver más de una fila.
19. **Preparar con la documentación.** «Sesión → Preparar con la documentación», sin nada
   puntuado: el título dice «Preparar … con la documentación del cliente», la descarga es
   `F3M-instrucciones-previas-<dominio>.md` y en toda la ventana no sale «Copilot». Pegar el
   ejemplo del final de esas instrucciones (o una respuesta escrita a mano con `"origen":
   "documentacion"`): el título pasa a «La hipótesis de Deloitte AI para …», la columna dice «Lo que
   dicen los documentos» y cada cita lleva el documento y su página. Aceptar una fila guarda sus
   scores con la nota «Según la documentación previa…»; Deshacer la devuelve. Pegar ese mismo bloque
   en «Rellenar desde la grabación» se revisa igual, como hipótesis.

### Comparación A/B, para refactorizaciones

Cuando un cambio no debe alterar ninguna cifra, sirve servir la versión anterior en paralelo y
comparar:

```powershell
git archive HEAD | tar -x -C <carpeta-temporal>
cd <carpeta-temporal>; python -m http.server 8001
```

Aplicar el mismo patrón de puntuaciones en los dos y comparar tabla resumen, KPIs, heatmap, roadmap
y CSV. Es lo que se usó para verificar que la unificación de la agregación, las cachés y la
extracción del informe PDF no cambiaban ningún número.

**Si el cambio toca los objetivos, puntuar no basta.** Los nueve JSON vienen sin `targets` y con
`meta.targetMaturity` a 4, así que con los valores por defecto todos los caminos dan el mismo
número y el A/B saldría idéntico aunque el cambio estuviera mal. Hay que **editar objetivos por
capacidad en al menos dos dominios**, con valores distintos entre sí, guardar una copia con
**Sesión → Guardar una copia**, abrirla en la versión antigua y comparar entonces.

Ya no hay en los datos un par de dominios con una capacidad del mismo nombre —era Fiscal y Tesorería
con "Contabilidad y provisión fiscal", hasta el cambio de nombre en Tesorería—, así que el A/B no
pone a prueba la resolución por dominio. Eso queda en `tests/casos-calculo.js`.

La forma cómoda de comparar es recorrer los nueve dominios en las dos versiones y quedarse con un
hash del texto de las vistas, en lugar de mirar tabla por tabla: si los hashes coinciden, no se ha
movido ninguna cifra.
