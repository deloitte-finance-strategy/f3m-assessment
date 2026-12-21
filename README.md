# F3M Assessment

Herramienta de diagnóstico de madurez financiera según la metodología F3M. Cubre 9 dominios
(FP&A, Controlling, Transacciones, Finanzas de negocio, Auditoría Interna, Finanzas Estratégicas,
Relación con Inversores, Tesorería y Fiscal), generados a partir de los Excel `F3M_*.xlsx` de la
raíz del repositorio.

## Cómo ejecutarlo

1. Abre una terminal en esta carpeta.
2. Lanza un servidor local:

   ```powershell
   python -m http.server 8000
   ```

3. Abre en el navegador:

   ```text
   http://localhost:8000/
   ```

Si `python` no está disponible en tu equipo, puedes usar cualquier servidor estático equivalente. El navegador necesita servir la carpeta para poder leer los JSON de `data/domains/`.

## Qué permite hacer

- Puntuar Procesos, Tecnología y Organización de cada subcapacidad con un clic, del 1 al 5
  (también con el teclado), y apuntar las **notas del taller** en su detalle. «Siguiente sin
  puntuar», junto al dominio en la barra de pestañas, lleva a la próxima pendiente. **Ctrl+Z**
  deshace la última puntuación.
- Ir a cualquier subcapacidad de los nueve dominios escribiendo un trozo de su nombre, con la
  lupa de la barra de pestañas o con **Ctrl+K**.
- Calcular automáticamente score medio, nivel resultante, gap vs objetivo y prioridad.
- Consultar resumen ejecutivo por dominio y por capacidad.
- Ver en **Overview** los nueve dominios agregados en una sola lectura: score global, gap medio,
  avance y prioridad alta, radares por dominio, una tabla de resumen dominio a dominio y **lo más
  urgente de la función financiera**, las diez iniciativas de prioridad alta con más gap. Cada
  dominio se mide contra sus propios objetivos, y la vista **no depende de los filtros activos** ni
  del dominio abierto en el conmutador.
- Ver heatmap por subcapacidad y palanca.
- Revisar el roadmap agrupado por oleada y ordenado por gap.
- Consultar en la pestaña **IA** los 100 casos de uso de inteligencia artificial del modelo, con
  buscador y filtros por dominio, etiqueta y documento, en el orden del catálogo o **por prioridad
  del cliente** —primero los que atacan sus brechas más altas—, y la **biblioteca** de los
  documentos de los que salen. **«Más información»**, en cualquier ficha de caso, abre su documento
  de origen dentro de la herramienta, en la página o diapositiva donde aparece.
- Guardar una copia del trabajo en un archivo y volver a abrirla más adelante, desde el menú
  **Sesión** de la cabecera o con **Ctrl+S**. Sin escenario compartido, el menú dice cuándo se guardó la
  última, y si hay cambios de hace más de un día que no están en ninguna, el botón lleva un punto
  ámbar.
- Ajustar los objetivos de madurez capacidad a capacidad, o los de **todas las capacidades** de
  un dominio de una vez, y llevarlos a **los nueve dominios** con un clic.
- **Preparar con la documentación**, en **Sesión → Preparar con la documentación**: antes del
  taller, las instrucciones previas del dominio se le adjuntan a **Deloitte AI** con los documentos
  que ha mandado el cliente. Devuelve una hipótesis de puntuación con la cita de cada documento y
  su página, las preguntas ajustadas a lo leído, lo que falta pedir y el foco de la sesión. La
  hipótesis se revisa y se acepta fila a fila, igual que lo de la grabación; los documentos no
  pasan por la herramienta.
- **Rellenar desde la grabación**, en **Sesión → Rellenar desde la grabación**: la herramienta
  prepara unas instrucciones del dominio para **Deloitte AI, con la cuenta de Deloitte**, que se le
  adjuntan con la transcripción de Teams y el acta del facilitador. Lo que contesta se pega en la
  herramienta, que enseña fila a fila qué propone, con la cita de quién lo dijo y en qué minuto, y
  solo se guarda lo que se acepta. La nota de la IA se añade a las notas del taller, nunca las
  sustituye. La transcripción no pasa por la herramienta.
- Ver **qué puntuaciones no cuadran entre sí** antes de enviar el acta: palancas muy separadas,
  Tecnología muy por encima de Procesos, una subcapacidad que desentona con su capacidad o un 4 sin
  notas. Salen en la tarjeta y en **Exportar PDF → Para el equipo → Revisar antes del acta**, nunca
  en lo que se proyecta.
- Elegir **qué dominios aplican a cada cliente**, en **Sesión → Dominios del cliente**. Los que no
  aplican dejan de salir en el conmutador, el Overview, el buscador, la pestaña IA, el modo taller
  y los informes, y no cuentan en ninguna media; lo puntuado en ellos no se borra y vuelve si se
  marcan otra vez. Se guarda con el escenario, así que viaja en las copias y lo ve todo el equipo
  de un escenario compartido.
- Exportar los datos en **Excel**, desde el menú **Exportar Excel**: los del dominio abierto, con
  los filtros activos, o los de **todo el proyecto** en un solo archivo. Lleva una portada que dice
  qué lleva y con qué alcance, y una hoja por nivel —dominios, capacidades y subcapacidades— con
  colores, anchos, cabecera fija y filtros. Los mismos datos siguen saliendo en **CSV**, plegados en
  el mismo menú, para las plantillas que ya existan sobre él.
- Imprimir la vista abierta con **Ctrl+P**: sale apaisada, en claro y sin la cabecera ni los
  botones, con una línea que dice el cliente, el dominio y la fecha. Si se imprime desde un
  escenario compartido, conviene desmarcar «Encabezados y pies de página» en el diálogo: el pie
  del navegador lleva la dirección, y la dirección es el enlace del escenario.
- Exportar **el informe**: un PDF con forma de presentación, en página 16:9, que abre con la lectura
  de la función financiera completa, sigue con el diagnóstico del dominio —escala de madurez,
  perfil por palanca, radares, heatmap y brechas— y cierra con el roadmap por oleadas —primero un
  resumen de cada oleada, con sus capacidades y responsables, y luego la tabla— y las
  oportunidades de inteligencia artificial que aplican al dominio.

  **Exportar PDF** ofrece dos: el **del dominio** abierto, con los filtros activos, y el **de todo
  el proyecto**, que tras la parte global lleva un capítulo entero por cada dominio con algo
  puntuado, sin filtros, en un solo archivo.

  Al imprimir, elegir **«Guardar como PDF»** y activar **«Gráficos de fondo»**: las portadas van a
  sangre y la escala de color del heatmap es información, no adorno, y sin eso salen en blanco. El
  tamaño de página lo fija el propio informe (338×190mm, la diapositiva 16:9 de PowerPoint), así que
  no hay que tocar el selector de papel.

## Reglas de cálculo

- Objetivo de madurez: configurable **por capacidad y por palanca** desde el panel de objetivos.
  `4 - Optimizado` es solo el valor por defecto cuando una capacidad no tiene objetivo propio.
- Score medio: promedio de los scores informados en Procesos, Tecnología y Organización, redondeado a 2 decimales.
- Nivel resultante:
  - `< 1.5`: `1 - Inicial`
  - `< 2.5`: `2 - Estructurado`
  - `< 3.5`: `3 - Estandarizado`
  - `< 4.5`: `4 - Optimizado`
  - `>= 4.5`: `5 - Avanzado/Referente`
- Gap: `max(0, objetivo medio - score medio)`, con los dos medios de las palancas puntuadas. Es la
  resta de lo que enseña la tarjeta: con objetivo `4` y scores `[3, 2, 5]`, `4 - 3,33` → gap `0,67`.
  Una palanca por encima del objetivo compensa a las que están por debajo, y si la media pasa del
  objetivo el gap es `0`, no negativo.

  Antes era el promedio de los gaps de cada palanca, cada uno recortado a `0`, y ese mismo caso daba
  `1,0`. Queda pendiente decidir si se vuelve a él; el motor sigue calculando el gap de cada palanca.
  Como el gap determina prioridad y oleada, la fórmula se nota en el roadmap.
- Prioridad:
  - `Alta` si gap `>= 2`
  - `Media` si gap `>= 1`
  - `Baja` si gap `< 1`
- Oleada:
  - `Alta`: `Oleada 1`
  - `Media`: `Oleada 2`
  - `Baja`: `Oleada 3`

Las subcapacidades sin puntuación se muestran como `Pendiente`, sin prioridad ni oleada artificial.

## Notas

- No se han creado nuevas capacidades, subcapacidades ni iniciativas.
- Las iniciativas sugeridas proceden del Excel y no se generan con IA.
- La app extiende a las 152 subcapacidades de los 9 dominios la lógica de cálculo que en el Excel inicial solo estaba aplicada completamente a la primera fila de `Assessment`.

## Regenerar los datos desde los Excel

Los archivos `data/domains/*.json` se generan desde los `F3M_*.xlsx`. Requiere `openpyxl`:

```powershell
python scripts/convert_domains.py       # regenera los JSON
python scripts/check_domains_sync.py    # verifica el catálogo y los JSON
```

`check_domains_sync.py` no escribe nada: compara en memoria y devuelve código de salida `1` si el
catálogo de dominios está incompleto o si algún JSON commiteado ha quedado desincronizado de su
Excel.

La lista de dominios vive en **`data/domains.json`**, que es la fuente única: de ahí la leen tanto
el script de conversión como la aplicación. Añadir un dominio es añadir una entrada ahí y volver a
ejecutar los dos comandos de arriba.

### Los casos de uso de IA

Los títulos de los casos viven en la hoja `AI Overlay` de cada Excel de dominio, y de ahí pasan al
campo `ai.cases` de los JSON. **Lo que cada caso hace y sus dos etiquetas** —tipo de IA y tipo de
valor— viven aparte, en **`data/casos-ia.json`**: son 100 fichas que la aplicación cruza con las 413
apariciones al pintar, en vez de repetirlas dentro de cada subcapacidad.

`check_domains_sync.py` cruza las dos listas en cada ejecución, en las dos direcciones. El cruce es
por texto exacto, así que un título que se renombra en un sitio y no en el otro pone el CI en rojo
en vez de dejar una ficha sin etiquetas en pantalla.

Cada caso dice también **de dónde sale**: su campo `fuentes` apunta a un documento de
`data/biblioteca.json` y a su página o diapositiva, y eso es lo que abre «Más información». Los
documentos están en `biblioteca/`, que es pública como el resto del repositorio. Su `LEEME.md`
explica cómo añadir uno y cómo apuntar un caso a su fuente, y el mismo `check_domains_sync.py`
comprueba que cada referencia lleve a una página que existe.

El documento de trabajo del equipo se genera desde ahí, y no al revés:

```powershell
python scripts/generar_excel_casos_ia.py    # -> Casos_de_uso_IA_Finance_Strategy.xlsx
```

Ese Excel no se versiona, porque es una salida. Si el equipo corrige una etiqueta en su copia, hay
que llevarla a `data/casos-ia.json`: la siguiente regeneración pisa el cambio.

## Pruebas

Las reglas de cálculo y el contrato de los escenarios se prueban sin instalar nada:

- **En el navegador**: con el servidor en marcha, abre `http://localhost:8000/tests/`.
- **Desde la línea de comandos**, si tienes Node: `node tests/ejecutar.mjs`.

Los dos ejecutan los mismos casos y cubren gap, prioridad, oleada, nivel de madurez,
subcapacidades pendientes, agregación por capacidad y lo que se acepta o se rechaza al importar un
escenario. También comprueban que `core/escenario.js` siga siendo el espejo exacto de
`database.rules.json`: si uno cambia y el otro no, Firebase rechazaría el guardado entero en la
siguiente sesión, y eso ahora se detecta antes de fusionar.

Se ejecutan solas en cada pull request, en `.github/workflows/verificacion.yml`, junto a
`scripts/check_domains_sync.py`.


## Uso online

La herramienta está publicada con GitHub Pages, desde la rama `main` de este mismo repositorio.
Cada vez que se fusiona algo en `main`, la URL se actualiza sola:

https://deloitte-finance-strategy.github.io/f3m-assessment/

### Escenarios compartidos

Para crear uno, usa **Sesión → "Crear escenario compartido"** en la cabecera. Genera un
identificador aleatorio de 128 bits y te lleva a la URL correspondiente:

```text
https://deloitte-finance-strategy.github.io/f3m-assessment/?scenario=<id-generado>
```

> **El enlace es la credencial.** Cualquier persona que lo tenga puede ver y editar el escenario.
> Trátalo como una contraseña: no lo publiques en repositorios, documentos compartidos ni tickets.
> No inventes identificadores a mano — un ID adivinable expone el assessment completo a cualquiera.
>
> Las reglas exigen autenticación, pero es **anónima y abierta**: eso da atribución y frena a quien
> quisiera leer la base sin cargar la aplicación, no controla quién entra. **[SECURITY.md](SECURITY.md)
> explica en detalle qué protege la herramienta y qué no.**
>
> Por eso la herramienta no lo enseña entero: ni en pantalla ni en la portada del PDF, que es un
> documento que se envía al cliente. Para obtener el enlace completo, **Sesión → "Copiar
> enlace"**.

### Escenario de pruebas

Para probar cambios sin tocar escenarios reales:

```text
?scenario=f3m-d56e5e41-954f-4cc7-9014-82e7ee65bd83
```

Este identificador sí está publicado a propósito: contiene únicamente los datos base de
`data/domains/*.json`, sin información de ningún cliente. Precisamente por eso **no debe usarse
nunca para trabajo real** — cualquiera puede leerlo y sobrescribirlo.

### Identidad de quien edita

En un escenario compartido la app se autentica de forma anónima contra Firebase: no pide
credenciales, pero asigna un identificador estable a cada navegador. Sirve para atribuir cada
cambio, con **Sesión → "Poner mi nombre"** para elegir cómo apareces ante el resto.
La columna **"Último cambio"** del Roadmap muestra quién tocó cada subcapacidad por última vez. Solo
sale cuando hay algo que contar: en modo local no hay autoría, y la columna era una fila de guiones.

**La identidad es obligatoria para escribir.** Sin ella, la aplicación no intenta guardar en el
escenario compartido: el chip se pone rojo y dice *"Sin identidad: no se está compartiendo"*. Los
cambios siguen guardados en el navegador y no se pierden. Antes se guardaba sin atribución, pero eso
deja de ser posible en cuanto las reglas exigen `auth != null`, y un rechazo del servidor llega
disfrazado de fallo de red: es mejor decir la verdad desde el principio.

### Desplegar el endurecimiento de las reglas

`database.rules.json` ya incluye `auth != null`, la lista cerrada de dominios y la de estados. **El
repositorio no despliega reglas**: eso se hace a mano en la consola, y el orden importa.

1. **Comprobar los datos que ya existen.** Exportar la base y pasarla por
   `python scripts/audit_scenarios.py <export>`. Si sale algo, corregirlo o relajar la regla antes
   de seguir.
2. **Desplegar el código primero, las reglas después.** Mientras las reglas sigan siendo permisivas,
   la aplicación es más estricta que el servidor y la vuelta atrás es un despliegue, no una urgencia.
3. **Observar unos días.** Si en alguna red de cliente aparece el chip rojo por identidad, publicar
   las reglas dejaría a esa persona sin escribir. Es la señal que hay que esperar.
4. **Probar las reglas en el simulador** de Firebase Console → Realtime Database → Reglas, que
   permite validar una escritura sin publicar nada. Comprobar como mínimo: un `status` válido y uno
   inválido, un dominio del catálogo y uno inventado, un id de escenario con el formato correcto, y
   una escritura completa del escenario de pruebas. **El regex de `$scenarioId` es lo que hay que
   mirar con más cuidado**: si `matches()` no se comportara como se espera, la regla falla cerrada y
   nadie podría leer ni escribir.
5. **Publicar las reglas** fuera de horario de sesión. La consola guarda el historial de versiones,
   así que revertir es un clic.

> **Anonymous Auth tiene que estar habilitado** en Firebase → *Authentication* → *Sign-in method*
> antes de publicar las reglas. Si no, nadie obtiene identidad y nadie puede escribir.

Conviene ser claro sobre qué compra `auth != null` y qué no. La autenticación es **anónima y
abierta**: cualquiera puede obtener un uid. Lo que aporta es atribución, trazabilidad y una barrera
frente a quien lea la base con `curl` sin siquiera cargar la aplicación. **No es control de acceso**:
quien tenga el enlace sigue pudiendo leer y escribir el escenario entero.

### Rotar un escenario expuesto

Si un identificador se ha filtrado (por ejemplo, publicado en un repositorio o en un correo),
hay que rotarlo a uno nuevo e impredecible:

```powershell
python scripts/rotate_scenario.py <id-antiguo>              # muestra qué haría
python scripts/rotate_scenario.py <id-antiguo> --confirm    # copia y verifica
```

El script copia el contenido a un id aleatorio de 128 bits y comprueba que la copia es idéntica.
No borra el original: para eso está el script siguiente.

### Borrar un escenario

```powershell
python scripts/delete_scenario.py <id>              # muestra qué haría
python scripts/delete_scenario.py <id> --confirm    # guarda copia y borra
```

Guarda una copia verificada en `copias/<id>-<fecha>.json` antes de borrar, y si la copia no coincide
no borra nada. `copias/` está en el `.gitignore` a propósito: son datos reales de cliente y este
repositorio es público.

> **Un escenario borrado puede resucitar.** Si alguien tiene la pestaña abierta con ese enlace, la
> aplicación lo recrea en cuanto recargue o toque algo. El orden correcto es rotar primero,
> confirmar que todo el mundo está en el enlace nuevo y ha cerrado el viejo, y borrar después.

### Los scripts y la autenticación

Con `auth != null` en las reglas, los tres scripts que hablan con la base necesitan un token. Lo
piden solos: uno **anónimo**, el mismo que obtiene cualquier navegador que abra la aplicación, así
que acaban con exactamente los mismos privilegios que cualquiera con el enlace. No hace falta
ninguna credencial de administrador, y por tanto no hay ningún secreto nuevo que guardar.

- `--token <idToken>` reutiliza uno en vez de crear otro usuario anónimo.
- `--sin-auth` no autentica. Sirve mientras las reglas no exijan `auth != null`, y para diagnosticar:
  si un script funciona con este flag y falla sin él, el problema es la autenticación y no la base.

### Antes de cambiar las reglas de Firebase

Unas reglas más estrictas pueden rechazar datos que ya están escritos. Para saberlo **antes** de
publicarlas, exporta la base desde Firebase Console → Realtime Database → ⋮ → *Exportar JSON* y
pásale el archivo a:

```powershell
python scripts/audit_scenarios.py <export-de-la-consola.json>
```

Lee `database.rules.json` de la rama en la que estés, así que sirve tal cual para probar reglas
candidatas: las cambias, lo ejecutas, y te dice qué se rompería. Sale con código `1` si encuentra
algo.

Se usa un export y no la API REST porque las reglas no permiten leer `/scenarios` entero, y meter
una credencial de administrador en un repositorio público para esquivarlo sería peor que el problema
que resuelve.