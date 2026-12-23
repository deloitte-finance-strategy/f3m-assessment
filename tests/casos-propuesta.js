/**
 * Pruebas de core/propuesta.js y de informe/instrucciones.js: lo que se le
 * pide a la IA, antes y despues de la sesion, y como se lee lo que contesta.
 *
 * Lo que se pega viene de un chat, y llega como llega: con texto delante, sin
 * las comillas del bloque, partido en dos, con comillas tipograficas. Cada una
 * de esas formas esta aqui porque es como lo va a pegar alguien en un taller.
 */

import {
  FORMATO_DE_PROPUESTA,
  INCOHERENCIAS_POR_ORIGEN,
  NOMBRE_DE_LA_IA,
  NOMBRE_DEL_AGENTE,
  bloquesDePropuesta,
  codigoDe,
  compararFila,
  leerPropuesta,
  notaCombinada,
  seAceptaDeGolpe,
} from "../core/propuesta.js?v=41";
import {
  ejemploDePreparacion,
  ejemploDeRespuesta,
  instruccionesParaLaIa,
  instruccionesParaLaPreparacion,
  mensajeParaLaIa,
  mensajeParaLaPreparacion,
  nombreDeLasInstrucciones,
  nombreDeLasInstruccionesPrevias,
} from "../informe/instrucciones.js?v=41";
import { RUBRICA_GENERAL } from "../informe/preparacion.js?v=41";


const RAIZ = new URL("../", import.meta.url);


/** Lee un archivo de texto del repositorio, en Node y en el navegador. */
async function leerTexto(nombre) {
  const url = new URL(nombre, RAIZ);

  if (typeof window === "undefined") {
    const { readFileSync } = await import("node:fs");
    return readFileSync(url, "utf8");
  }

  const respuesta = await fetch(url);

  if (!respuesta.ok) {
    throw new Error(`No se pudo leer ${nombre}: ${respuesta.status}`);
  }

  return respuesta.text();
}


const indexHtml = await leerTexto("index.html");


const DOMINIO = { id: "fpa", label: "FP&A", title: "Planificación y análisis financiero / FP&A" };

const nivelesDe = (nombre) => ({
  1: `${nombre} inicial`,
  2: `${nombre} estructurado`,
  3: `${nombre} estandarizado`,
  4: `${nombre} optimizado`,
  5: `${nombre} avanzado`,
});

const ITEMS = [
  {
    id: "fpa-1-1",
    capacidad: "Presupuestos y previsiones",
    subcapacidad: "1.1 Gobierno del presupuesto",
    objetivo: "Que el presupuesto tenga calendario.",
    maturity: nivelesDe("Presupuesto"),
    preguntas: ["¿Hay calendario?", "¿Quién lo aprueba?"],
    evidencias: "Calendario; RACI",
    scores: { procesos: 2, tecnologia: 2, organizacion: null },
    comentario: "Cada área entrega en su formato.\nRevisar RACI.",
  },
  {
    id: "fpa-1-2",
    capacidad: "Presupuestos y previsiones",
    subcapacidad: "1.2 Forecast",
    objetivo: "Forecast recurrente.",
    maturity: nivelesDe("Forecast"),
    preguntas: [],
    evidencias: "",
    scores: { procesos: null, tecnologia: null, organizacion: null },
    comentario: "",
  },
  {
    id: "fpa-2-1",
    capacidad: "Reporting",
    subcapacidad: "2.1 Cuadros de mando",
    objetivo: "Cuadros de mando para dirección.",
    maturity: nivelesDe("Reporting"),
    preguntas: ["¿Qué ve el comité?"],
    evidencias: "Cuadro de mando",
    scores: { procesos: 3, tecnologia: 3, organizacion: 3 },
    comentario: "",
  },
];


const fila = (id, scores, extra = {}) => ({
  id,
  scores: { procesos: null, tecnologia: null, organizacion: null, ...scores },
  confianza: "alta",
  evidencias: [{ palanca: "procesos", minuto: "00:12:40", quien: "Controller", fuente: "transcripcion", cita: "Lo mandamos por correo." }],
  nota: "",
  incoherencias: [],
  ...extra,
});

const bloque = (subcapacidades, extra = {}) =>
  JSON.stringify({ formato: FORMATO_DE_PROPUESTA, dominio: "fpa", subcapacidades, ...extra }, null, 2);

const leer = (texto) => leerPropuesta(texto, { dominio: "fpa", items: ITEMS });


export const casos = [
  {
    grupo: "Propuesta de la IA · leerla",
    nombre: "encuentra el bloque al final de la respuesta, con o sin las comillas del código",
    ejecutar: (t) => {
      const json = bloque([fila("fpa-1-2", { procesos: 3 })]);
      const respuesta = `**Resumen**\nSe habló del forecast {sic}.\n\n\`\`\`json\n${json}\n\`\`\`\n`;

      t.igual(leer(respuesta).ok, true, "con el bloque de código");
      t.igual(leer(`Aquí va: ${json} y eso es todo`).ok, true, "sin las comillas, copiado del chat");
      t.igual(leer(respuesta).filas[0].scores.procesos, 3, "lee el score");
      t.igual(leer(respuesta).problemas.length, 0, "sin problemas");
    },
  },
  {
    grupo: "Propuesta de la IA · leerla",
    nombre: "dice por qué no se puede leer, sin confundir los casos",
    ejecutar: (t) => {
      t.igual(leer("").motivo, "vacio", "nada pegado");
      t.igual(leer("La sesión fue bien, gracias.").motivo, "sin-bloque", "solo texto");
      t.igual(leer(bloque([fila("fpa-1-2", { procesos: 3 })]).slice(0, 200)).motivo, "roto", "cortado a la mitad");
      t.igual(leer(bloque([], { formato: "f3m-propuesta-9" })).motivo, "otro-formato", "otra versión");

      const otro = leer(bloque([fila("tes-1-1", { procesos: 3 })], { dominio: "tesoreria" }));

      t.igual(otro.motivo, "otro-dominio", "de otro dominio");
      t.igual(otro.dominio, "tesoreria", "y dice de cuál");
      t.igual(leer(bloque([fila("fpa-9-9", { procesos: 3 })])).motivo, "sin-subcapacidades", "ids que no existen");
    },
  },
  {
    grupo: "Propuesta de la IA · leerla",
    nombre: "admite lo que mete un chat o un Word al copiar",
    ejecutar: (t) => {
      const json = bloque([fila("fpa-1-2", { procesos: 3 })]);
      const tipografico = json.replace(/"/g, (_, i) => (i % 2 ? "\u201C" : "\u201D"));
      const conComaDeMas = json.replace(/"incoherencias": \[\]/, "\"incoherencias\": [],");
      const conEspaciosRaros = json.replace(/ {2}/g, "\u00A0\u00A0");

      t.igual(leer(tipografico).ok, true, "comillas tipográficas");
      t.igual(leer(conComaDeMas).ok, true, "una coma de más");
      t.igual(leer(conEspaciosRaros).ok, true, "espacios de no separación");
      t.igual(leer(`\uFEFF${json}`).ok, true, "una marca de orden de bytes delante");
    },
  },
  {
    grupo: "Propuesta de la IA · leerla",
    nombre: "junta dos bloques si la IA lo partió, y una llave en una cita no lo confunde",
    ejecutar: (t) => {
      const primero = bloque([fila("fpa-1-1", { procesos: 2 })]);
      const segundo = bloque([fila("fpa-2-1", { tecnologia: 4 }, { nota: "Usan {Power BI} y un PDF." })]);
      const leido = leer(`Primera parte:\n${primero}\n\nSigue:\n${segundo}`);

      t.igual(leido.filas.map((f) => f.id).join(), "fpa-1-1,fpa-2-1", "las dos, en el orden del dominio");
      t.igual(leido.filas[1].nota, "Usan {Power BI} y un PDF.", "la llave de la nota no corta el bloque");
      t.igual(leido.ausentes.join(), "fpa-1-2", "la que no viene");
      t.igual(bloquesDePropuesta(`${primero}${segundo}`).length, 2, "pegados sin nada entre medias");
    },
  },
  {
    grupo: "Propuesta de la IA · leerla",
    nombre: "lo que no vale se deja fuera y se dice, sin corregirlo en silencio",
    ejecutar: (t) => {
      const leido = leer(bloque([
        fila("fpa-1-1", { procesos: 6, tecnologia: "3", organizacion: true }),
        fila("fpa-1-1", { procesos: 1 }),
        fila("fpa-9-1", { procesos: 2 }),
        { ...fila("FPA-1.2", { procesos: 2.5, tecnologia: "sin información" }), confianza: "altísima" },
      ]));

      t.igual(leido.ok, true, "se lee lo que se puede");
      t.igual(leido.filas[0].scores.procesos, null, "un 6 no es un score");
      t.igual(leido.filas[0].scores.tecnologia, 3, "un \"3\" escrito como texto sí");
      t.igual(leido.filas[0].scores.organizacion, null, "true no es un 1");
      t.igual(leido.filas[1].id, "fpa-1-2", "el id escrito de otra forma se reconoce");
      t.igual(leido.filas[1].scores.procesos, null, "2,5 no es un score");
      t.igual(leido.filas[1].scores.tecnologia, null, "«sin información» es null, sin queja");
      t.igual(leido.filas[1].confianza, null, "una confianza que no existe");
      t.igual(leido.problemas.length, 3, "la ajena, la repetida y los scores raros");
      t.igual(leido.problemas[0], "Una subcapacidad que no es de este dominio se ha dejado fuera (fpa-9-1).", "la ajena");
      t.igual(leido.problemas[1], "Venían repetidas y se ha leído solo la primera vez: 1.1.", "la repetida");
      t.igual(
        leido.problemas[2],
        "No son un score del 1 al 5 y esa palanca queda sin propuesta: Procesos de 1.1 («6»), Organización de 1.1 («true»), Procesos de 1.2 («2.5»).",
        "los scores raros, con su valor",
      );
    },
  },
  {
    grupo: "Propuesta de la IA · leerla",
    nombre: "reconoce la subcapacidad por el prefijo de su nombre si falta el id",
    ejecutar: (t) => {
      const leido = leer(bloque([{ subcapacidad: "2.1 Cuadros de mando", scores: { procesos: 2 } }]));

      t.igual(leido.filas[0].id, "fpa-2-1", "por «2.1»");
      t.igual(leido.filas[0].confianza, null, "sin confianza");
      t.igual(leido.filas[0].evidencias.length, 0, "sin evidencias");
      t.igual(codigoDe(ITEMS[2]), "2.1", "el código");
    },
  },
  {
    grupo: "Propuesta de la IA · leerla",
    nombre: "recorta los textos larguísimos y quita lo que no se ve",
    ejecutar: (t) => {
      const leido = leer(bloque([fila("fpa-1-2", { procesos: 3 }, {
        nota: `Uno\u0007 dos ${"x".repeat(3000)}`,
        evidencias: [
          { palanca: "Tecnología", minuto: "01:02:03", quien: "CFO", fuente: "ACTA", cita: "y".repeat(900) },
          { palanca: "procesos", cita: "" },
        ],
        incoherencias: [{ tipo: "inventada", detalle: "Algo raro." }, { tipo: "otra" }],
      })]));
      const [filaLeida] = leido.filas;

      t.igual(filaLeida.nota.length, 2000, "la nota, al límite de las reglas");
      t.igual(filaLeida.nota.startsWith("Uno dos"), true, "sin el carácter de control");
      t.igual(filaLeida.nota.endsWith("…"), true, "y dice que se ha recortado");
      t.igual(filaLeida.evidencias.length, 1, "una cita vacía no es evidencia");
      t.igual(filaLeida.evidencias[0].palanca, "tecnologia", "la palanca con tilde y mayúscula");
      t.igual(filaLeida.evidencias[0].fuente, "acta", "la fuente en mayúsculas");
      t.igual(filaLeida.evidencias[0].cita.length, 600, "la cita, recortada");
      t.igual(filaLeida.incoherencias.length, 1, "una incoherencia sin tipo ni detalle no dice nada");
      t.igual(filaLeida.incoherencias[0].tipo, "otra", "un tipo inventado queda como «otra»");
    },
  },
  {
    grupo: "Propuesta de la IA · compararla",
    nombre: "cada palanca: nueva, cambia, coincide o sin propuesta",
    ejecutar: (t) => {
      const comparacion = compararFila(fila("fpa-1-1", { procesos: 2, tecnologia: 1, organizacion: 3 }), ITEMS[0]);

      t.igual(comparacion.palancas.procesos.estado, "coincide", "2 y 2");
      t.igual(comparacion.palancas.tecnologia.estado, "cambia", "2 a 1");
      t.igual(comparacion.palancas.organizacion.estado, "nueva", "sin puntuar a 3");
      t.igual(comparacion.clase, "cambia", "la fila, como la peor");
      t.igual(comparacion.pisaLoPuntuado, true, "pisa lo puntuado");
      t.igual(JSON.stringify(comparacion.cambios.scores), "{\"tecnologia\":1,\"organizacion\":3}", "solo lo que cambia");
      t.igual(comparacion.resultado.scores.tecnologia, 1, "el resultado");
      t.igual(ITEMS[0].scores.tecnologia, 2, "sin tocar la subcapacidad");
    },
  },
  {
    grupo: "Propuesta de la IA · compararla",
    nombre: "la fila entera: nueva, completa, coincide o sin información",
    ejecutar: (t) => {
      t.igual(compararFila(fila("fpa-1-2", { procesos: 3 }), ITEMS[1]).clase, "nueva", "estaba entera sin puntuar");
      t.igual(compararFila(fila("fpa-1-1", { organizacion: 3 }), ITEMS[0]).clase, "completa", "rellena lo que faltaba");
      t.igual(compararFila(fila("fpa-2-1", { procesos: 3 }), ITEMS[2]).clase, "coincide", "lo mismo que había");
      t.igual(compararFila(fila("fpa-2-1", {}), ITEMS[2]).clase, "sin-informacion", "sin scores ni nota");
      t.igual(compararFila(fila("fpa-2-1", {}), ITEMS[2]).hayCambios, false, "nada que aceptar");

      const soloNota = compararFila(fila("fpa-2-1", {}, { nota: "Usan Power BI." }), ITEMS[2]);

      t.igual(soloNota.clase, "coincide", "una nota sin scores no es «sin información»");
      t.igual(soloNota.hayCambios, true, "y se puede aceptar");
      t.igual(soloNota.cambios.comentario, "Usan Power BI.", "con la nota");
    },
  },
  {
    grupo: "Propuesta de la IA · compararla",
    nombre: "la nota se añade a la que hay, nunca la sustituye",
    ejecutar: (t) => {
      t.igual(notaCombinada("", "Nueva.").texto, "Nueva.", "sin nota previa");
      t.igual(notaCombinada("Previa.", "Nueva.").texto, "Previa.\n\nNueva.", "en un párrafo aparte");
      t.igual(notaCombinada("Previa.", "Nueva.").anadida, true, "y lo dice");
      t.igual(notaCombinada("Previa. Nueva.", "nueva.").cambia, false, "si ya está, no se repite");
      t.igual(notaCombinada("Previa.", "").cambia, false, "sin nota propuesta, nada");

      const larga = notaCombinada("a".repeat(1900), "b".repeat(300));

      t.igual(larga.texto.length, 2000, "al límite");
      t.igual(larga.recortada, true, "recortada, y lo dice");
      t.igual(larga.texto.startsWith("a".repeat(1900)), true, "sin tocar la previa");
      t.igual(notaCombinada("a".repeat(1990), "b".repeat(300)).sinSitio, true, "sin sitio no se toca nada");
      t.igual(notaCombinada("a".repeat(1990), "b".repeat(300)).texto, "a".repeat(1990), "ni se recorta la previa");
    },
  },
  {
    grupo: "Propuesta de la IA · compararla",
    nombre: "de golpe solo se acepta lo de confianza alta que no pisa nada ni tiene avisos",
    ejecutar: (t) => {
      const nueva = fila("fpa-1-2", { procesos: 3 });

      t.igual(seAceptaDeGolpe(nueva, compararFila(nueva, ITEMS[1])), true, "alta, nueva y limpia");
      t.igual(seAceptaDeGolpe({ ...nueva, confianza: "media" }, compararFila(nueva, ITEMS[1])), false, "media");
      t.igual(seAceptaDeGolpe(nueva, compararFila(nueva, ITEMS[1]), [{ tipo: "alto-sin-nota" }]), false, "con un aviso de las reglas");

      const conAviso = { ...nueva, incoherencias: [{ tipo: "contradiccion-entre-personas" }] };

      t.igual(seAceptaDeGolpe(conAviso, compararFila(conAviso, ITEMS[1])), false, "con un aviso de la IA");

      const pisa = fila("fpa-1-1", { tecnologia: 1 });

      t.igual(seAceptaDeGolpe(pisa, compararFila(pisa, ITEMS[0])), false, "cambia algo puntuado en la sala");

      const igual = fila("fpa-2-1", { procesos: 3 });

      t.igual(seAceptaDeGolpe(igual, compararFila(igual, ITEMS[2])), false, "no cambia nada");
    },
  },
  {
    grupo: "Propuesta de la IA · las instrucciones",
    nombre: "llevan cada subcapacidad con lo puntuado y las notas, y la escala de la rúbrica",
    ejecutar: (t) => {
      const texto = instruccionesParaLaIa({ dominio: DOMINIO, items: ITEMS });

      t.igual(texto.startsWith(`# F3M · Instrucciones para ${NOMBRE_DE_LA_IA} · FP&A`), true, "el título");
      t.igual(texto.includes(`En ${NOMBRE_DE_LA_IA}, con la cuenta de Deloitte`), true, "con su nombre en cómo se usa");
      t.igual(texto.includes(`abre el agente ${NOMBRE_DEL_AGENTE}`), true, "y el agente que se abre");
      t.igual(texto.includes("Copilot"), false, "y sin el nombre de antes");
      t.igual(texto.includes("#### `fpa-1-1` · 1.1 Gobierno del presupuesto"), true, "cada subcapacidad con su id");
      t.igual(texto.includes("- **Puntuación actual**: Procesos 2 · Tecnología 2 · Organización sin puntuar"), true, "lo puntuado");
      t.igual(texto.includes("- **Notas actuales del equipo**: Cada área entrega en su formato. / Revisar RACI."), true, "las notas, en una línea");
      t.igual(texto.includes("- **Notas actuales del equipo**: ninguna"), true, "sin notas lo dice");
      t.igual(texto.includes("  - 4: Forecast optimizado"), true, "los niveles");
      t.igual(texto.includes(RUBRICA_GENERAL.tecnologia.map((paso, i) => `${i + 1} ${paso}`).join(" · ")), true, "la escala de la rúbrica");
      t.igual(texto.includes("### Capacidad: Reporting"), true, "agrupadas por capacidad");
      t.igual(texto.includes("cuenta de Deloitte (nunca con una personal)"), true, "con qué cuenta");
      t.igual(nombreDeLasInstrucciones(DOMINIO), "F3M-instrucciones-fpa.md", "el nombre del archivo");
      t.igual(texto.includes(mensajeParaLaIa(DOMINIO)), true, "y el mensaje que se escribe en la IA");
      t.igual(texto.includes("contradiccion-entre-documentos"), false, "sin los avisos de la documentación, que no son suyos");
    },
  },
  {
    grupo: "Propuesta de la IA · las instrucciones",
    nombre: "el ejemplo que llevan se lee sin un solo problema",
    ejecutar: (t) => {
      const texto = instruccionesParaLaIa({ dominio: DOMINIO, items: ITEMS });
      const leido = leer(texto);

      t.igual(leido.ok, true, "las instrucciones mismas se leen como propuesta");
      t.igual(leido.problemas.length, 0, "sin problemas");
      t.igual(leido.filas[0].id, "fpa-1-1", "con la primera subcapacidad del dominio");
      t.igual(leido.filas[0].confianza, "alta", "la confianza");
      t.igual(leido.filas[0].evidencias.length, 1, "la evidencia");
      t.igual(leido.filas[0].incoherencias[0].tipo, "puntuacion-vs-sesion", "y la incoherencia");
      t.igual(ejemploDeRespuesta(DOMINIO, ITEMS).formato, FORMATO_DE_PROPUESTA, "el formato es el que se lee");
    },
  },

  {
    grupo: "Propuesta de la IA · antes de la sesión",
    nombre: "las instrucciones previas llevan las reglas para puntuar con documentos y lo que tiene que devolver",
    ejecutar: (t) => {
      const texto = instruccionesParaLaPreparacion({ dominio: DOMINIO, items: ITEMS });

      t.igual(texto.startsWith(`# F3M · Preparación de la sesión con ${NOMBRE_DE_LA_IA} · FP&A`), true, "el título");
      t.igual(texto.includes("Procesos y Organización llegan como mucho a 3"), true, "documentado no es ejecutado");
      t.igual(texto.includes("Que se nombre un sistema no prueba que se use"), true, "nombrar un sistema no basta");
      t.igual(texto.includes("Empieza por «Según la documentación previa»"), true, "la nota dice de dónde sale");
      t.igual(texto.includes("**Preguntas para la sesión**"), true, "las preguntas ajustadas");
      t.igual(texto.includes("**Foco de la sesión**"), true, "el foco");
      t.igual(texto.includes("**Lo que falta pedir**"), true, "lo que falta pedir");
      t.igual(texto.includes("- **Puntuación actual**: Procesos 2 · Tecnología 2 · Organización sin puntuar"), true, "lo ya puntuado");
      t.igual(texto.includes("cuenta de Deloitte (nunca con una personal)"), true, "con qué cuenta");
      t.igual(texto.includes("«Sesión → Preparar con la documentación»"), true, "dónde se pega");
      t.igual(texto.includes(mensajeParaLaPreparacion(DOMINIO)), true, "el mensaje que se escribe");
      t.igual(nombreDeLasInstruccionesPrevias(DOMINIO), "F3M-instrucciones-previas-fpa.md", "otro nombre que las de la grabación");
      INCOHERENCIAS_POR_ORIGEN.documentacion.forEach((tipo) => {
        t.igual(texto.includes(`**${tipo}**`), true, `explica el aviso ${tipo}`);
      });
      t.igual(texto.includes("acta-vs-transcripcion"), false, "sin los avisos de la grabación");
    },
  },
  {
    grupo: "Propuesta de la IA · antes de la sesión",
    nombre: "el ejemplo de las instrucciones previas se lee como hipótesis, sin un solo problema",
    ejecutar: (t) => {
      const leido = leer(instruccionesParaLaPreparacion({ dominio: DOMINIO, items: ITEMS }));
      const [evidencia] = leido.filas[0].evidencias;

      t.igual(leido.ok, true, "se lee");
      t.igual(leido.origen, "documentacion", "como hipótesis de la documentación");
      t.igual(leido.problemas.length, 0, "sin problemas");
      t.igual(leido.filas[0].confianza, "media", "la confianza");
      t.igual(evidencia.fuente, "documento", "la evidencia es un documento");
      t.igual(evidencia.documento, "Nombre del archivo tal como se adjuntó.pdf", "con su nombre");
      t.igual(evidencia.pagina, "4", "y su página");
      t.igual(leido.filas[0].incoherencias[0].tipo, "contradiccion-entre-documentos", "el aviso");
      t.igual(ejemploDePreparacion(DOMINIO, ITEMS).formato, FORMATO_DE_PROPUESTA, "el mismo formato que la grabación");
    },
  },
  {
    grupo: "Propuesta de la IA · antes de la sesión",
    nombre: "sin origen es de la sesión, y una hipótesis no se mezcla con lo de la grabación",
    ejecutar: (t) => {
      const sesion = bloque([fila("fpa-1-1", { procesos: 2 })]);
      const documentos = bloque([fila("fpa-2-1", { procesos: 3 })], { origen: "Documentación" });

      t.igual(leer(sesion).origen, "sesion", "sin origen, de la sesión: lo de antes sigue valiendo");
      t.igual(leer(documentos).origen, "documentacion", "«Documentación», con tilde y mayúscula");

      const mezcla = leer(`${documentos}\n\n${sesion}`);

      t.igual(mezcla.origen, "documentacion", "manda el primer bloque");
      t.igual(mezcla.filas.map((f) => f.id).join(), "fpa-2-1", "y solo se leen los suyos");
      t.igual(
        mezcla.problemas[0],
        "Venían también bloques de la sesión, y se han dejado fuera: pégalos por separado.",
        "lo otro se dice",
      );
    },
  },
  {
    grupo: "Propuesta de la IA · antes de la sesión",
    nombre: "una evidencia de documento se lee con su nombre y su página, aunque falte la fuente",
    ejecutar: (t) => {
      const leido = leer(bloque([fila("fpa-1-2", { procesos: 3 }, {
        evidencias: [
          { palanca: "procesos", documento: "Manual de presupuestación 2026.pdf", "página": "diapositiva 7", cita: "El calendario se aprueba en septiembre." },
          { palanca: "tecnologia", fuente: "Transcripción", minuto: "00:10:00", quien: "CFO", cita: "Usamos Excel." },
        ],
        incoherencias: [{ tipo: "Documentacion-antigua", detalle: "El manual es de 2019." }],
      })], { origen: "documentacion" }));
      const [documento, transcripcion] = leido.filas[0].evidencias;

      t.igual(documento.fuente, "documento", "con documento y sin fuente, es un documento");
      t.igual(documento.pagina, "diapositiva 7", "«página» con tilde también vale");
      t.igual(transcripcion.fuente, "transcripcion", "«Transcripción» con tilde es la transcripción");
      t.igual(leido.filas[0].incoherencias[0].tipo, "documentacion-antigua", "el tipo, sin importar las mayúsculas");
    },
  },
  {
    grupo: "Propuesta de la IA · su nombre",
    nombre: "index.html dice el mismo nombre que la herramienta, y ninguno anterior",
    ejecutar: (t) => {
      const nombres = [...indexHtml.matchAll(/<span data-nombre-de-la-ia>([^<]*)<\/span>/g)].map((m) => m[1]);
      const visible = indexHtml.replace(/<!--[\s\S]*?-->/g, "");

      t.igual(nombres.length >= 5, true, "los dos botones del menú, los dos pasos y la tabla llevan el nombre");
      t.igual(nombres.every((nombre) => nombre === NOMBRE_DE_LA_IA), true, `todos dicen «${NOMBRE_DE_LA_IA}»`);
      t.igual(/Copilot|IA de Deloitte/.test(visible), false, "fuera de los comentarios no queda el nombre de antes");
      t.igual(NOMBRE_DEL_AGENTE, `F3M ${NOMBRE_DE_LA_IA}`, "y el agente lleva el mismo nombre");
    },
  },
];
