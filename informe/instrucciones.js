/**
 * Las instrucciones para la IA: lo que se le adjunta en los dos momentos del
 * taller. En pantalla se llama NOMBRE_DE_LA_IA («Deloitte AI»); por debajo es
 * Copilot con la cuenta de Deloitte, con el agente NOMBRE_DEL_AGENTE si el
 * equipo lo ha montado.
 *
 * - **Antes** (instruccionesParaLaPreparacion): con los documentos del
 *   cliente, una hipotesis de puntuacion, las preguntas ajustadas a lo leido y
 *   el foco de la sesion.
 * - **Despues** (instruccionesParaLaIa): con la transcripcion de la sesion
 *   y el acta del facilitador, la puntuacion y las notas, y lo que no cuadra.
 *
 * Las dos comparten la escala, las subcapacidades y el bloque de respuesta:
 * se revisan en la misma ventana.
 *
 * Es el otro lado de core/propuesta.js. Aqui se le explica a la IA que tiene
 * que hacer y en que formato contestar; alli se lee lo que contesta. Los dos
 * usan las mismas constantes —formato, confianzas, tipos de incoherencia—, y
 * tests/casos-propuesta.js comprueba que el ejemplo de estas instrucciones se
 * lee sin un solo problema: si se cambia una cosa y no la otra, falla.
 *
 * Va como archivo .md y no pegado en el chat: con un dominio entero son unos
 * 25.000 caracteres, y el chat de Copilot corta lo que se pega mucho antes.
 * Un adjunto lo lee entero.
 *
 * Lleva la puntuacion y las notas actuales de cada subcapacidad: es lo que la
 * IA contrasta con lo que se dijo. No lleva el nombre del cliente ni nada mas
 * del escenario: no le hace falta.
 *
 * La escala de las tres palancas es RUBRICA_GENERAL, la misma que el modal
 * «Criterios F3M», la preparacion y la guia del modo taller.
 */

import { PALANCAS, toScore } from "../core/calculo.js?v=41";
import {
  CONFIANZAS,
  FORMATO_DE_PROPUESTA,
  INCOHERENCIAS_POR_ORIGEN,
  NOMBRE_DE_LA_IA,
  NOMBRE_DEL_AGENTE,
} from "../core/propuesta.js?v=41";
import { QUE_MIDE, RUBRICA_GENERAL } from "./preparacion.js?v=41";


/** El nombre del archivo que se descarga y que se nombra en el mensaje para la IA. */
export function nombreDeLasInstrucciones(dominio) {
  return `F3M-instrucciones-${dominio.id}.md`;
}


/** Lo que se escribe en la IA junto a los tres adjuntos. */
export function mensajeParaLaIa(dominio) {
  return `Sigue las instrucciones del archivo ${nombreDeLasInstrucciones(dominio)} con la transcripción y el acta que adjunto.`;
}


/** El de antes de la sesion. Otro nombre, para que no se adjunte uno por otro. */
export function nombreDeLasInstruccionesPrevias(dominio) {
  return `F3M-instrucciones-previas-${dominio.id}.md`;
}


/** Lo que se escribe en la IA junto a las instrucciones previas y los documentos. */
export function mensajeParaLaPreparacion(dominio) {
  return `Prepara la sesión de ${dominio.label} con el archivo ${nombreDeLasInstruccionesPrevias(dominio)} y los documentos del cliente que adjunto.`;
}


/** Dónde se abre: el agente, o una conversación sin más si no está montado. */
const DONDE = `En ${NOMBRE_DE_LA_IA}, con la cuenta de Deloitte (nunca con una personal), abre el agente ${NOMBRE_DEL_AGENTE} o, si no lo tienes, una conversación nueva`;


/** «Valores admitidos» del final, para cada momento. */
function valoresAdmitidos(origen) {
  const fuentes = origen === "documentacion" ? "«documento»" : "«transcripcion» o «acta»";
  const tipos = INCOHERENCIAS_POR_ORIGEN[origen].map((tipo) => `«${tipo}»`).join(", ");

  return `Valores admitidos: scores, enteros del 1 al 5 o null; confianza, ${CONFIANZAS.map((valor) => `«${valor}»`).join(", ")} o null; `
    + `fuente, ${fuentes}; tipo, ${tipos}.`;
}


function escala() {
  return PALANCAS.map(({ key, label }) => {
    const pasos = RUBRICA_GENERAL[key].map((texto, indice) => `${indice + 1} ${texto}`).join(" · ");

    return `- **${label}** (${QUE_MIDE[key]}): ${pasos}.`;
  }).join("\n");
}


function puntuacionActual(item) {
  return PALANCAS.map(({ key, label }) => {
    const score = toScore(item.scores?.[key]);

    return `${label} ${score === null ? "sin puntuar" : score}`;
  }).join(" · ");
}


/** Una linea de texto: los saltos de linea de una nota romperian la lista. */
function enUnaLinea(texto) {
  return String(texto ?? "").replace(/\s*\n+\s*/g, " / ").trim();
}


function bloqueDeSubcapacidades(items) {
  const partes = [];
  let capacidadActual = null;

  items.forEach((item) => {
    if (item.capacidad !== capacidadActual) {
      capacidadActual = item.capacidad;
      partes.push(`### Capacidad: ${capacidadActual}\n`);
    }

    const niveles = [1, 2, 3, 4, 5]
      .map((nivel) => `  - ${nivel}: ${enUnaLinea(item.maturity?.[String(nivel)] || "")}`)
      .join("\n");
    const preguntas = (item.preguntas || []).map((pregunta) => `  - ${enUnaLinea(pregunta)}`).join("\n");
    const notas = enUnaLinea(item.comentario);

    partes.push(
      `#### \`${item.id}\` · ${item.subcapacidad}\n\n`
        + `- Qué se evalúa: ${enUnaLinea(item.objetivo)}\n`
        + `- Niveles de madurez:\n${niveles}\n`
        + (preguntas ? `- Preguntas clave:\n${preguntas}\n` : "")
        + (item.evidencias ? `- Documentación que la respalda: ${enUnaLinea(item.evidencias)}\n` : "")
        + `- **Puntuación actual**: ${puntuacionActual(item)}\n`
        + `- **Notas actuales del equipo**: ${notas || "ninguna"}\n`,
    );
  });

  return partes.join("\n");
}


/**
 * El ejemplo del bloque, con el id de la primera subcapacidad del dominio.
 * tests/casos-propuesta.js lo pasa por leerPropuesta(): tiene que leerse sin
 * ningun problema.
 */
export function ejemploDeRespuesta(dominio, items) {
  return {
    formato: FORMATO_DE_PROPUESTA,
    dominio: dominio.id,
    subcapacidades: [
      {
        id: items[0]?.id || `${dominio.id}-1-1`,
        scores: { procesos: 2, tecnologia: 1, organizacion: null },
        confianza: "alta",
        evidencias: [
          {
            palanca: "procesos",
            minuto: "00:34:10",
            quien: "Director financiero",
            fuente: "transcripcion",
            cita: "Texto literal de lo que se dijo",
          },
        ],
        nota: "De una a tres frases con hechos dichos en la sesión.",
        incoherencias: [
          {
            tipo: "puntuacion-vs-sesion",
            palanca: "procesos",
            actual: 4,
            propuesto: 2,
            detalle: "Por qué no cuadra, en una frase.",
          },
        ],
      },
    ],
  };
}


/**
 * El texto entero, en Markdown.
 *
 * `dominio` es { id, label, title } e `items`, las subcapacidades del dominio
 * con sus campos ya leidos: objetivo, preguntas (lista), evidencias (texto),
 * maturity, scores y comentario.
 */
export function instruccionesParaLaIa({ dominio, items }) {
  const n = items.length;
  const ejemplo = JSON.stringify(ejemploDeRespuesta(dominio, items), null, 2);

  return `# F3M · Instrucciones para ${NOMBRE_DE_LA_IA} · ${dominio.label}

> **Cómo se usa.** ${DONDE}, y adjunta tres archivos:
> este, la transcripción de la sesión en Word (en Teams, la grabación de la reunión → Transcripción → Descargar como .docx) y el acta o las notas del facilitador.
> Después escribe: «${mensajeParaLaIa(dominio)}».
> Lo que conteste se pega en la herramienta, en «Sesión → Rellenar desde la grabación». Nada se guarda hasta que el equipo lo acepta.

## Tu papel

Ayudas a un equipo de Deloitte Finance Strategy a documentar un taller de madurez financiera con la metodología F3M, en el dominio **${dominio.title || dominio.label}**.
Con la transcripción de la sesión y el acta del facilitador, propones la puntuación de cada subcapacidad y sus notas del taller, y señalas las incoherencias.
El equipo revisa tu propuesta antes de guardar nada: es un borrador, no una decisión.

## Lo que recibes

- La transcripción de la sesión, con minutos y, si los hay, los nombres de quien habla.
- El acta o las notas del facilitador.
- Este archivo, con las ${n} subcapacidades del dominio. Cada una trae su **puntuación actual** y las **notas actuales del equipo**: lo que se puntuó en la sala, si se puntuó algo.

## Cómo se puntúa

Cada subcapacidad se puntúa del 1 al 5 en tres palancas, cada una por separado:

${escala()}

Cada subcapacidad trae más abajo sus cinco niveles de madurez descritos. Usa esos niveles para decidir el número, y la escala de la palanca para saber qué mirar en cada una.

Reglas:

1. Puntúa solo con evidencia de la transcripción o del acta. Si de una palanca no se habló, déjala en null. No deduzcas nada de lo que no se dijo.
2. Puntúa lo que existe hoy. Lo que el cliente planea, tiene en proyecto o quiere hacer no sube el nivel.
3. Un nivel se alcanza cuando se cumple lo que describe. Si dudas entre dos, elige el más bajo y dilo en la nota.
4. Cada número lleva al menos una cita literal, con su minuto y el cargo de quien la dijo. Nunca el nombre de una persona. Citas cortas: una o dos frases.
5. Confianza: «alta» si la cita lo dice claramente; «media» si es indirecta o la dice una sola persona sin que nadie la contraste; «baja» si se deduce juntando pistas.
6. Si el acta y la transcripción dicen cosas distintas, manda la transcripción, y lo señalas como incoherencia.
7. La nota del taller son de una a tres frases con hechos dichos en la sesión (sistemas, documentos, volúmenes, plazos), en español, sin valoraciones y sin nombres de personas. Se añade a las notas actuales del equipo: no repitas lo que ya dicen.

## Incoherencias que tienes que señalar

- **puntuacion-vs-sesion**: la puntuación actual de una palanca difiere de lo que respalda la sesión en 1 nivel con evidencia de confianza alta, o en 2 o más con cualquier evidencia.
- **acta-vs-transcripcion**: el acta dice algo que la grabación contradice.
- **contradiccion-entre-personas**: dos personas del cliente dicen lo contrario sobre lo mismo. Di qué cargo dijo cada cosa.
- **palancas-separadas**: en tu propuesta o en la actual, una palanca está 3 o más niveles por encima de otra, o Tecnología está 2 o más por encima de Procesos. Di si la evidencia lo explica.

## Cómo contestar

En español y breve, en este orden:

1. **Resumen**, de tres a cinco líneas: qué se cubrió, qué no, y lo más importante que salió.
2. **Incoherencias**, una por línea, con la subcapacidad, la palanca y el porqué.
3. **Sin información**: los ids de las subcapacidades de las que no se habló.
4. **El bloque para la herramienta**: al final, un solo bloque de código \`json\` con exactamente este formato. Lleva solo las subcapacidades de las que haya información; las demás ya van en el punto 3.

\`\`\`json
${ejemplo}
\`\`\`

${valoresAdmitidos("sesion")}

Dentro de los textos del bloque, usa « » y nunca comillas dobles, para que el bloque se pueda leer. Si el bloque no te cabe en una respuesta, pártelo en dos bloques completos, cada uno con su «formato» y su «dominio».

## Las ${n} subcapacidades de ${dominio.label}

${bloqueDeSubcapacidades(items)}`;
}


/* ------------------------------------------------------- antes de la sesion -- */


/**
 * El ejemplo del bloque de la preparacion. Como el de la grabacion,
 * tests/casos-propuesta.js comprueba que se lee sin ningun problema, y que se
 * lee como hipotesis de la documentacion.
 */
export function ejemploDePreparacion(dominio, items) {
  return {
    formato: FORMATO_DE_PROPUESTA,
    origen: "documentacion",
    dominio: dominio.id,
    subcapacidades: [
      {
        id: items[0]?.id || `${dominio.id}-1-1`,
        scores: { procesos: 3, tecnologia: 2, organizacion: null },
        confianza: "media",
        evidencias: [
          {
            palanca: "procesos",
            fuente: "documento",
            documento: "Nombre del archivo tal como se adjuntó.pdf",
            pagina: "4",
            cita: "Texto literal del documento",
          },
        ],
        nota: "Según la documentación previa (nombre del documento), de una a tres frases con hechos.",
        incoherencias: [
          {
            tipo: "contradiccion-entre-documentos",
            palanca: "procesos",
            detalle: "Qué dice cada documento, en una frase.",
          },
        ],
      },
    ],
  };
}


/**
 * Las instrucciones de antes de la sesion, en Markdown.
 *
 * Lo que mas pesa son las reglas para puntuar con documentos. Un documento
 * dice como deberia funcionar algo, no como funciona: sin la regla 2, la IA
 * puntuaria los manuales y no la realidad, y la sesion acabaria discutiendo un
 * 4 que nadie ha visto. El tope de 3 encaja con la escala: el 3 es
 * «documentado» y el 4, «medido».
 *
 * Lleva lo ya puntuado, como las de la grabacion: si el equipo ha empezado,
 * la IA contrasta los documentos con ello en vez de partir de cero.
 */
export function instruccionesParaLaPreparacion({ dominio, items }) {
  const n = items.length;
  const ejemplo = JSON.stringify(ejemploDePreparacion(dominio, items), null, 2);

  return `# F3M · Preparación de la sesión con ${NOMBRE_DE_LA_IA} · ${dominio.label}

> **Cómo se usa.** ${DONDE}, y adjunta este archivo y los documentos que haya mandado el cliente, desde la carpeta del proyecto.
> Después escribe: «${mensajeParaLaPreparacion(dominio)}».
> Lo que conteste se pega en la herramienta, en «Sesión → Preparar con la documentación». Nada se guarda hasta que el equipo lo acepta.

## Tu papel

Ayudas a un equipo de Deloitte Finance Strategy a preparar un taller de madurez financiera con la metodología F3M, en el dominio **${dominio.title || dominio.label}**, antes de que se celebre.
Con la documentación del cliente propones una hipótesis de puntuación para cada subcapacidad, ajustas las preguntas del taller a lo que has leído y dices dónde merece la pena pasar más tiempo.
La hipótesis es para el equipo, no para el cliente: es un borrador que se valida en la sala.

## Lo que recibes

- Los documentos del cliente: políticas, manuales, procedimientos, calendarios, organigramas, informes, presentaciones, mapas de sistemas o actas. Pueden venir también documentos públicos, como las cuentas anuales.
- Este archivo, con las ${n} subcapacidades del dominio. Cada una trae sus niveles de madurez, las preguntas del modelo, la documentación que la respalda y su **puntuación actual**, que antes del taller suele estar vacía.

## Cómo se puntúa

Cada subcapacidad se puntúa del 1 al 5 en tres palancas, cada una por separado:

${escala()}

Cada subcapacidad trae más abajo sus cinco niveles de madurez descritos. Usa esos niveles para decidir el número, y la escala de la palanca para saber qué mirar en cada una.

Reglas:

1. Puntúa solo con lo que dicen los documentos adjuntos. Si de una palanca no hay evidencia escrita, déjala en null. No uses lo que sepas del sector, de la empresa ni de internet.
2. Un documento prueba que algo está definido, no que se cumpla. Con solo documentos de diseño (políticas, manuales, procedimientos, organigramas, calendarios), Procesos y Organización llegan como mucho a 3, y con confianza media como mucho. Para un 4 o un 5 hace falta evidencia de que se ejecuta y se mide: informes con indicadores, actas de comité, cuadros de mando, resultados de auditoría.
3. Que se nombre un sistema no prueba que se use. Tecnología sube de 2 solo si el documento dice qué parte del proceso soporta ese sistema.
4. Puntúa lo que existe hoy. Lo que está en proyecto, en un plan o en una hoja de ruta no sube el nivel: anótalo como tema para la sesión.
5. Un nivel se alcanza cuando se cumple lo que describe. Si dudas entre dos, elige el más bajo y dilo en la nota.
6. Cada número lleva al menos una cita literal, con el nombre del documento tal como se adjuntó y su página, diapositiva, hoja o apartado. Citas cortas: una o dos frases.
7. Confianza: «alta» si el documento lo dice claramente, está vigente y, para un 4 o un 5, hay evidencia de ejecución; «media» si lo dice un solo documento de diseño o de forma indirecta; «baja» si se deduce juntando pistas. Un documento de hace más de dos años, o sin fecha, baja la confianza un escalón.
8. Nunca el nombre de una persona: su cargo.
9. La nota del taller son de una a tres frases con hechos de los documentos (sistemas, plazos, volúmenes, responsables por cargo), en español y sin valoraciones. Empieza por «Según la documentación previa» y nombra el documento: puede acabar en el acta, y tiene que verse de dónde sale. Se añade a las notas actuales del equipo: no repitas lo que ya dicen.

## Avisos que tienes que señalar

- **puntuacion-vs-documentacion**: ya hay una puntuación y los documentos apuntan a otra: 1 nivel con evidencia de confianza alta, o 2 o más con cualquier evidencia.
- **contradiccion-entre-documentos**: dos documentos dicen lo contrario sobre lo mismo. Di qué dice cada uno.
- **documentacion-antigua**: la evidencia principal tiene más de dos años o no tiene fecha.
- **palancas-separadas**: en tu propuesta o en la actual, una palanca está 3 o más niveles por encima de otra, o Tecnología está 2 o más por encima de Procesos. Di si los documentos lo explican.

## Cómo contestar

En español y breve, en este orden:

1. **Resumen**, de tres a cinco líneas: qué documentos has leído, qué cubren y una primera lectura de la madurez.
2. **Documentos leídos**: una línea por documento, con su fecha y las capacidades que cubre.
3. **Lo que falta pedir**: como mucho un documento por capacidad, sacado de la «documentación que la respalda»: el que más ayudaría a puntuar lo que se queda sin evidencia.
4. **Preguntas para la sesión**, por capacidad: una pregunta de apertura y de dos a cuatro de contraste.
   - La de apertura es abierta y parte de algo concreto de sus documentos, por ejemplo: «En el calendario de este año el presupuesto se cierra en catorce semanas: ¿dónde se va ese tiempo?».
   - Las de contraste van a lo que no está documentado, a lo de confianza baja, a las contradicciones y a lo que el documento dice que pasa y hay que ver si pasa.
   - Cada pregunta lleva entre corchetes los códigos de las subcapacidades que cubre, como [1.1, 1.3]. No preguntes lo que un documento ya contesta, ni uses la jerga del modelo.
5. **Foco de la sesión**: de tres a cinco subcapacidades donde merece la pena pasar más tiempo, y por qué.
6. **Sin evidencia**: los ids de las subcapacidades de las que los documentos no dicen nada.
7. **El bloque para la herramienta**: al final, un solo bloque de código \`json\` con exactamente este formato. Lleva solo las subcapacidades con alguna evidencia; las demás ya van en el punto 6.

\`\`\`json
${ejemplo}
\`\`\`

${valoresAdmitidos("documentacion")}

Dentro de los textos del bloque, usa « » y nunca comillas dobles, para que el bloque se pueda leer.

Si el dominio tiene más de 16 subcapacidades o la respuesta no te cabe, contesta por capacidades: en la primera respuesta, los puntos 1 a 3; después, una capacidad por respuesta, con sus puntos 4 a 7 y su propio bloque completo, y termina cada una con «Escribe sigue para la capacidad siguiente». En la herramienta se pegan todas las respuestas juntas.

Si el equipo te corrige, vuelve a dar entero el bloque de esa capacidad: en la herramienta, lo que se pega sustituye a lo anterior.

## Las ${n} subcapacidades de ${dominio.label}

${bloqueDeSubcapacidades(items)}`;
}
