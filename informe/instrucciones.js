/**
 * Las instrucciones para la IA: lo que se le adjunta junto con la
 * transcripcion de la sesion y el acta del facilitador. En pantalla se llama
 * NOMBRE_DE_LA_IA («Deloitte AI»); por debajo es Copilot con la cuenta de
 * Deloitte.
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

import { PALANCAS, toScore } from "../core/calculo.js?v=40";
import { CONFIANZAS, FORMATO_DE_PROPUESTA, NOMBRE_DE_LA_IA, TIPOS_DE_INCOHERENCIA } from "../core/propuesta.js?v=40";
import { QUE_MIDE, RUBRICA_GENERAL } from "./preparacion.js?v=40";


/** El nombre del archivo que se descarga y que se nombra en el mensaje para la IA. */
export function nombreDeLasInstrucciones(dominio) {
  return `F3M-instrucciones-${dominio.id}.md`;
}


/** Lo que se escribe en la IA junto a los tres adjuntos. */
export function mensajeParaLaIa(dominio) {
  return `Sigue las instrucciones del archivo ${nombreDeLasInstrucciones(dominio)} con la transcripción y el acta que adjunto.`;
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
  const tipos = Object.keys(TIPOS_DE_INCOHERENCIA);
  const ejemplo = JSON.stringify(ejemploDeRespuesta(dominio, items), null, 2);

  return `# F3M · Instrucciones para ${NOMBRE_DE_LA_IA} · ${dominio.label}

> **Cómo se usa.** En ${NOMBRE_DE_LA_IA}, con la cuenta de Deloitte (nunca con una personal), abre una conversación nueva y adjunta tres archivos:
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

Valores admitidos: scores, enteros del 1 al 5 o null; confianza, ${CONFIANZAS.map((valor) => `«${valor}»`).join(", ")} o null; fuente, «transcripcion» o «acta»; tipo, ${tipos.map((tipo) => `«${tipo}»`).join(", ")}.

Dentro de los textos del bloque, usa « » y nunca comillas dobles, para que el bloque se pueda leer. Si el bloque no te cabe en una respuesta, pártelo en dos bloques completos, cada uno con su «formato» y su «dominio».

## Las ${n} subcapacidades de ${dominio.label}

${bloqueDeSubcapacidades(items)}`;
}
