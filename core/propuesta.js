/**
 * La propuesta de la IA: leer lo que se pega y compararlo con lo puntuado.
 *
 * La herramienta no llama a ninguna IA. Prepara unas instrucciones
 * (informe/instrucciones.js), el consultor las lleva a la IA con su cuenta de
 * Deloitte, y pega aqui lo que contesta. Asi lo
 * que es del cliente no pasa por esta web, ni por GitHub ni por Firebase, y no
 * hace falta servidor ni clave.
 *
 * Hay dos momentos, con el mismo formato y la misma revision:
 *
 * - **Antes de la sesion** («Preparar con la documentacion»): con los
 *   documentos del cliente, una hipotesis de puntuacion. Cada evidencia es un
 *   documento y su pagina.
 * - **Despues** («Rellenar desde la grabacion»): con la transcripcion de Teams
 *   y el acta. Cada evidencia es un minuto y quien lo dijo.
 *
 * El bloque dice de cual es en `origen`, y lo que se pega manda: una hipotesis
 * pegada en la ventana de la grabacion se revisa como hipotesis.
 *
 * Lo que vuelve es texto escrito por una IA y copiado de un chat, y eso manda
 * en como se lee:
 *
 * - **Se busca el bloque, no se exige.** Puede llegar la respuesta entera, solo
 *   el bloque, con o sin las tres comillas, partido en varios bloques si la IA
 *   contesto por capacidades, o con las comillas «tipograficas» que mete un
 *   procesador de textos. Lo que se puede leer se lee.
 * - **Nada se corrige en silencio.** Un score que no es del 1 al 5, una
 *   subcapacidad que no es de este dominio o un id repetido se quedan fuera y
 *   se dicen en `problemas`, como hace revisarEscenario() con una copia.
 * - **Lo que no se dijo no se inventa.** Una palanca sin propuesta se queda
 *   como esta, igual que una subcapacidad que no viene.
 *
 * Y aqui no se guarda nada: esto solo lee y compara. Lo que se acepta lo
 * guarda la aplicacion por el camino de siempre.
 */

import { PALANCAS, toScore } from "./calculo.js?v=41";
import { LIMITES_DE_TEXTO } from "./escenario.js?v=41";


/**
 * Como se llama la IA en pantalla y en las instrucciones. Por debajo es
 * Copilot con la cuenta de Deloitte, pero el nombre ha cambiado dos veces
 * («IA de Deloitte», «Copilot» y ahora «Deloitte AI»), asi que vive aqui y en
 * nada mas: index.html lo lleva en sus [data-nombre-de-la-ia], y
 * tests/casos-propuesta.js comprueba que digan lo mismo.
 */
export const NOMBRE_DE_LA_IA = "Deloitte AI";

/**
 * El agente de Copilot que el equipo monta una vez, con el modelo F3M como
 * conocimiento y sin datos de ningun cliente. Las instrucciones lo nombran
 * para que se abra ese y no una conversacion cualquiera; sin el, funcionan
 * igual en una conversacion nueva.
 */
export const NOMBRE_DEL_AGENTE = `F3M ${NOMBRE_DE_LA_IA}`;

export const FORMATO_DE_PROPUESTA = "f3m-propuesta-1";

/** De donde sale una propuesta: de la sesion, despues, o de la documentacion, antes. */
export const ORIGENES = {
  sesion: "la sesión",
  documentacion: "la documentación",
};

export const CONFIANZAS = ["alta", "media", "baja"];

export const FUENTES = {
  transcripcion: "transcripción",
  acta: "acta",
  documento: "documento",
};

/**
 * Lo que solo puede ver quien ha leido la sesion o los documentos, con su
 * titular. Las reglas de la herramienta (core/coherencia.js) no lo ven.
 */
export const TIPOS_DE_INCOHERENCIA = {
  "puntuacion-vs-sesion": "No cuadra con lo puntuado",
  "acta-vs-transcripcion": "El acta y la grabación no coinciden",
  "contradiccion-entre-personas": "Dos personas dicen lo contrario",
  "puntuacion-vs-documentacion": "No cuadra con lo puntuado",
  "contradiccion-entre-documentos": "Dos documentos dicen lo contrario",
  "documentacion-antigua": "Documentación antigua o sin fecha",
  "palancas-separadas": "Palancas muy separadas",
};

/** Los que se le piden a la IA en cada momento: las instrucciones los enumeran. */
export const INCOHERENCIAS_POR_ORIGEN = {
  sesion: ["puntuacion-vs-sesion", "acta-vs-transcripcion", "contradiccion-entre-personas", "palancas-separadas"],
  documentacion: [
    "puntuacion-vs-documentacion",
    "contradiccion-entre-documentos",
    "documentacion-antigua",
    "palancas-separadas",
  ],
};

/**
 * Hasta donde se lee de cada texto. No van a ningun sitio —solo se ensenan en
 * la revision—, pero una cita de diez mil caracteres dejaria la pantalla
 * inservible, y se recortan diciendolo con «…».
 */
export const LIMITES_DE_PROPUESTA = {
  cita: 600,
  quien: 80,
  minuto: 16,
  documento: 120,
  pagina: 40,
  detalle: 500,
  evidencias: 6,
  incoherencias: 6,
};

const MAXIMO_DE_PROBLEMAS_POR_TIPO = 4;


// Sin Object.hasOwn(): la herramienta se abre en el portatil que haya en la sala.
const tiene = (objeto, clave) => Object.prototype.hasOwnProperty.call(objeto, clave);


/* ------------------------------------------------------------- el bloque -- */


// Lo que cuela un chat o un procesador de textos al copiar y JSON no admite.
function limpiarCopia(texto) {
  return String(texto ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u00A0\u202F]/g, " ");
}


function intentarJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    // Segundo intento: comillas tipograficas en lugar de las rectas, y la coma
    // de mas antes de cerrar, que JSON no admite y una IA escribe a veces.
    try {
      return JSON.parse(
        texto
          .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, "\"")
          .replace(/,\s*([}\]])/g, "$1"),
      );
    } catch {
      return null;
    }
  }
}


/**
 * Desde una llave, hasta la que la cierra. Las llaves dentro de un texto no
 * cuentan: una cita puede llevar una.
 */
function cierreDe(texto, inicio) {
  let profundidad = 0;
  let enTexto = false;

  for (let i = inicio; i < texto.length; i += 1) {
    const caracter = texto[i];

    if (enTexto) {
      if (caracter === "\\") {
        i += 1;
      } else if (caracter === "\"") {
        enTexto = false;
      }

      continue;
    }

    if (caracter === "\"") {
      enTexto = true;
    } else if (caracter === "{") {
      profundidad += 1;
    } else if (caracter === "}") {
      profundidad -= 1;

      if (profundidad === 0) {
        return i;
      }
    }
  }

  return -1;
}


/**
 * Los bloques de propuesta que hay en un texto, en el orden en que aparecen.
 *
 * Un bloque es un objeto JSON con una lista `subcapacidades`. Se prueba desde
 * cada llave que abre, y lo que se lee como propuesta se salta entero; lo que
 * no, se descarta y se sigue desde la llave siguiente, porque el texto de
 * delante puede llevar alguna llave suelta.
 */
export function bloquesDePropuesta(texto) {
  const limpio = limpiarCopia(texto);
  const bloques = [];
  let desde = limpio.indexOf("{");

  while (desde !== -1) {
    const hasta = cierreDe(limpio, desde);

    if (hasta === -1) {
      break;
    }

    const leido = intentarJson(limpio.slice(desde, hasta + 1));

    if (leido && typeof leido === "object" && Array.isArray(leido.subcapacidades)) {
      bloques.push(leido);
      desde = limpio.indexOf("{", hasta + 1);
    } else {
      desde = limpio.indexOf("{", desde + 1);
    }
  }

  return bloques;
}


/* ------------------------------------------------------------ los campos -- */


function textoLimpio(valor, limite) {
  if (valor === null || valor === undefined || typeof valor === "object") {
    return "";
  }

  const texto = String(valor)
    // Los caracteres de control no los escribe nadie; los tabuladores y los
    // saltos de linea si se quedan.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();

  return texto.length > limite ? `${texto.slice(0, limite - 1).trimEnd()}…` : texto;
}


/**
 * Un score de la propuesta. Mas estricto que toScore(): `true` no es un 1, ni
 * "3,5" un 3. Un "3" escrito como texto si vale: es el mismo numero.
 */
function scorePropuesto(valor) {
  if (valor === null || valor === undefined || valor === "") {
    return { score: null, valido: true };
  }

  if (typeof valor === "number" || (typeof valor === "string" && /^\s*[1-5]\s*$/.test(valor))) {
    const score = toScore(Number(valor));

    return { score, valido: score !== null };
  }

  // "null" y "sin información" escritos como texto quieren decir lo mismo que null.
  if (typeof valor === "string" && /^\s*(null|n\/?a|-|–|sin\s+informaci[oó]n)\s*$/i.test(valor)) {
    return { score: null, valido: true };
  }

  return { score: null, valido: false };
}


function confianzaDe(valor) {
  const texto = String(valor ?? "").trim().toLowerCase();

  return CONFIANZAS.includes(texto) ? texto : null;
}


/** «Transcripción», «ACTA» o « documento » valen lo mismo que la clave. */
function clave(valor) {
  return String(valor ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}


function palancaDe(valor) {
  const texto = clave(valor);

  return PALANCAS.find(({ key }) => key === texto)?.key || null;
}


function fuenteDe(valor) {
  const texto = clave(valor);

  return tiene(FUENTES, texto) ? texto : null;
}


/**
 * De que momento es un bloque. Sin `origen`, de la sesion: es lo que habia
 * antes de que existiera la preparacion, y lo que siguen contestando las
 * instrucciones de la grabacion.
 */
function origenDe(bloque) {
  return /^document/.test(clave(bloque?.origen)) ? "documentacion" : "sesion";
}


function evidenciasDe(lista) {
  if (!Array.isArray(lista)) {
    return [];
  }

  return lista
    .filter((evidencia) => evidencia && typeof evidencia === "object")
    .map((evidencia) => ({
      palanca: palancaDe(evidencia.palanca),
      minuto: textoLimpio(evidencia.minuto, LIMITES_DE_PROPUESTA.minuto),
      quien: textoLimpio(evidencia.quien, LIMITES_DE_PROPUESTA.quien),
      documento: textoLimpio(evidencia.documento, LIMITES_DE_PROPUESTA.documento),
      // «página» con tilde tambien: es como lo escribiria cualquiera.
      pagina: textoLimpio(evidencia.pagina ?? evidencia["página"], LIMITES_DE_PROPUESTA.pagina),
      fuente: fuenteDe(evidencia.fuente) || (evidencia.documento ? "documento" : null),
      cita: textoLimpio(evidencia.cita, LIMITES_DE_PROPUESTA.cita),
    }))
    .filter((evidencia) => evidencia.cita)
    .slice(0, LIMITES_DE_PROPUESTA.evidencias);
}


function incoherenciasDe(lista) {
  if (!Array.isArray(lista)) {
    return [];
  }

  return lista
    .filter((incoherencia) => incoherencia && typeof incoherencia === "object")
    .map((incoherencia) => {
      const tipo = clave(incoherencia.tipo);

      return {
        tipo: tiene(TIPOS_DE_INCOHERENCIA, tipo) ? tipo : "otra",
        palanca: palancaDe(incoherencia.palanca),
        actual: scorePropuesto(incoherencia.actual).score,
        propuesto: scorePropuesto(incoherencia.propuesto).score,
        detalle: textoLimpio(incoherencia.detalle, LIMITES_DE_PROPUESTA.detalle),
      };
    })
    .filter((incoherencia) => incoherencia.detalle || incoherencia.tipo !== "otra")
    .slice(0, LIMITES_DE_PROPUESTA.incoherencias);
}


/** «1.3», el prefijo del nombre, para decir de que subcapacidad se habla. */
export function codigoDe(item) {
  return /^\s*(\d+(?:\.\d+)*)/.exec(item?.subcapacidad || "")?.[1] || item?.id || "";
}


/**
 * A que subcapacidad del dominio se refiere una entrada.
 *
 * Por el id, que es lo que se pide. Si no casa, por el id escrito de otra
 * forma («FPA-1.3») o por el prefijo «1.3» del nombre: una IA a veces copia el
 * titulo en vez del id, y el prefijo es justo de donde sale el id.
 */
function resolverId(entrada, items) {
  const id = String(entrada?.id ?? "").trim();
  const exacto = items.find((item) => item.id === id);

  if (exacto) {
    return exacto;
  }

  const comparable = (valor) => String(valor).toLowerCase().replace(/[.\s_]/g, "-");
  const parecido = id && items.find((item) => comparable(item.id) === comparable(id));

  if (parecido) {
    return parecido;
  }

  const nombre = String(entrada?.subcapacidad ?? entrada?.nombre ?? id);
  const prefijo = /^\s*(\d+\.\d+)\b/.exec(nombre)?.[1];

  return prefijo ? items.find((item) => codigoDe(item) === prefijo) || null : null;
}


function decirLista(codigos) {
  const muestra = codigos.slice(0, MAXIMO_DE_PROBLEMAS_POR_TIPO).join(", ");

  return codigos.length > MAXIMO_DE_PROBLEMAS_POR_TIPO
    ? `${muestra} y ${codigos.length - MAXIMO_DE_PROBLEMAS_POR_TIPO} más`
    : muestra;
}


/* ------------------------------------------------------------- la lectura -- */


/**
 * Lee lo que se ha pegado.
 *
 * `dominio` es el id del dominio abierto e `items` sus subcapacidades. Si no
 * se puede leer, devuelve { ok: false, motivo } con uno de:
 *
 * - "vacio": no se ha pegado nada.
 * - "sin-bloque": no hay nada que parezca una propuesta.
 * - "roto": hay algo que lo parece, pero no se puede leer (cortado, sobre todo).
 * - "otro-formato": es una propuesta de otra version.
 * - "otro-dominio": es de otro dominio, que va en `dominio`.
 * - "sin-subcapacidades": se lee, pero ninguna es de este dominio.
 *
 * Si se puede, { ok: true, origen, filas, ausentes, problemas }: de que
 * momento es ("sesion" o "documentacion"), una fila por subcapacidad que
 * viene, en el orden del dominio; los ids de las que no vienen, y lo que se ha
 * dejado fuera, dicho en frases.
 */
export function leerPropuesta(texto, { dominio, items }) {
  if (!String(texto ?? "").trim()) {
    return { ok: false, motivo: "vacio" };
  }

  const bloques = bloquesDePropuesta(texto);

  if (!bloques.length) {
    const loParece = /f3m-propuesta|"subcapacidades"|“subcapacidades”/.test(String(texto));

    return { ok: false, motivo: loParece ? "roto" : "sin-bloque" };
  }

  const problemas = [];

  const deEsteFormato = bloques.filter(
    (bloque) => bloque.formato === undefined || bloque.formato === FORMATO_DE_PROPUESTA,
  );

  if (!deEsteFormato.length) {
    return { ok: false, motivo: "otro-formato", formato: String(bloques[0].formato) };
  }

  const deEsteDominio = deEsteFormato.filter(
    (bloque) => bloque.dominio === undefined || String(bloque.dominio).trim() === dominio,
  );

  if (!deEsteDominio.length) {
    return { ok: false, motivo: "otro-dominio", dominio: String(deEsteFormato[0].dominio).trim() };
  }

  if (deEsteDominio.length < bloques.length) {
    problemas.push(
      `${bloques.length - deEsteDominio.length === 1 ? "Un bloque era" : "Algunos bloques eran"} `
        + "de otro dominio o de otra versión, y se ha dejado fuera.",
    );
  }

  // Una hipotesis de la documentacion y una propuesta de la grabacion no se
  // mezclan: se lee la del primer bloque, y lo otro se dice.
  const origen = origenDe(deEsteDominio[0]);
  const deEsteOrigen = deEsteDominio.filter((bloque) => origenDe(bloque) === origen);

  if (deEsteOrigen.length < deEsteDominio.length) {
    const otro = origen === "sesion" ? "documentacion" : "sesion";

    problemas.push(
      `Venían también bloques de ${ORIGENES[otro]}, y se han dejado fuera: pégalos por separado.`,
    );
  }

  const ajenas = [];
  const repetidas = [];
  const scoresRaros = [];
  const filasPorId = new Map();

  deEsteOrigen
    .flatMap((bloque) => bloque.subcapacidades)
    .filter((entrada) => entrada && typeof entrada === "object")
    .forEach((entrada) => {
      const item = resolverId(entrada, items);

      if (!item) {
        ajenas.push(String(entrada.id ?? entrada.subcapacidad ?? "sin id"));
        return;
      }

      if (filasPorId.has(item.id)) {
        repetidas.push(codigoDe(item));
        return;
      }

      const scores = {};

      PALANCAS.forEach(({ key, label }) => {
        const { score, valido } = scorePropuesto(entrada.scores?.[key]);

        if (!valido) {
          scoresRaros.push(`${label} de ${codigoDe(item)} («${textoLimpio(entrada.scores[key], 20)}»)`);
        }

        scores[key] = score;
      });

      filasPorId.set(item.id, {
        id: item.id,
        scores,
        confianza: confianzaDe(entrada.confianza),
        evidencias: evidenciasDe(entrada.evidencias),
        nota: textoLimpio(entrada.nota, LIMITES_DE_TEXTO.comentario),
        incoherencias: incoherenciasDe(entrada.incoherencias),
      });
    });

  if (!filasPorId.size) {
    return { ok: false, motivo: "sin-subcapacidades", ajenas };
  }

  if (ajenas.length) {
    problemas.push(
      `${ajenas.length === 1 ? "Una subcapacidad que no es" : `${ajenas.length} subcapacidades que no son`} `
        + `de este dominio se ${ajenas.length === 1 ? "ha" : "han"} dejado fuera (${decirLista(ajenas)}).`,
    );
  }

  if (repetidas.length) {
    problemas.push(`Venían repetidas y se ha leído solo la primera vez: ${decirLista(repetidas)}.`);
  }

  if (scoresRaros.length) {
    problemas.push(
      `No son un score del 1 al 5 y esa palanca queda sin propuesta: ${decirLista(scoresRaros)}.`,
    );
  }

  return {
    ok: true,
    origen,
    filas: items.filter((item) => filasPorId.has(item.id)).map((item) => filasPorId.get(item.id)),
    ausentes: items.filter((item) => !filasPorId.has(item.id)).map((item) => item.id),
    problemas,
  };
}


/* -------------------------------------------------------- la comparacion -- */


const comparable = (texto) => String(texto ?? "").toLowerCase().replace(/\s+/g, " ").trim();


/**
 * La nota del taller que queda si se acepta la propuesta.
 *
 * La propuesta se AÑADE a lo que ya hay, en un parrafo aparte: las notas que
 * escribio el facilitador en la sala son suyas, y una IA que las sustituyera
 * borraria justo lo que no estaba en la grabacion. Si la nota propuesta ya
 * esta dentro de las actuales, no se repite. Y si no cabe entera en el limite
 * de las reglas, se recorta con «…» y se dice; si las actuales ya estan en el
 * limite, no se toca nada.
 */
export function notaCombinada(actual, propuesta, limite = LIMITES_DE_TEXTO.comentario) {
  const previa = String(actual ?? "");
  const nueva = String(propuesta ?? "").trim();
  const resultado = { texto: previa, cambia: false, anadida: false, recortada: false, sinSitio: false, yaEstaba: false };

  if (!nueva) {
    return resultado;
  }

  if (comparable(previa).includes(comparable(nueva))) {
    return { ...resultado, yaEstaba: true };
  }

  if (!previa.trim()) {
    return nueva.length <= limite
      ? { ...resultado, texto: nueva, cambia: true }
      : { ...resultado, texto: `${nueva.slice(0, limite - 1).trimEnd()}…`, cambia: true, recortada: true };
  }

  const base = previa.trimEnd();
  const junta = `${base}\n\n${nueva}`;

  if (junta.length <= limite) {
    return { ...resultado, texto: junta, cambia: true, anadida: true };
  }

  // Al menos unas palabras de la nueva, o no merece la pena recortar.
  if (limite - base.length < 40) {
    return { ...resultado, sinSitio: true };
  }

  return {
    ...resultado,
    texto: `${junta.slice(0, limite - 1).trimEnd()}…`,
    cambia: true,
    anadida: true,
    recortada: true,
  };
}


/**
 * Una fila de la propuesta frente a lo que hay hoy en su subcapacidad.
 *
 * Cada palanca queda como:
 *
 * - "nueva": estaba sin puntuar y ahora tiene propuesta.
 * - "cambia": estaba puntuada y la propuesta es otra.
 * - "coincide": la propuesta es la misma.
 * - "sin-propuesta": de esa palanca no se dijo nada; se queda como esta.
 *
 * Y la fila entera, en `clase`, como la peor de sus palancas: "cambia" si
 * pisa algo puntuado; "nueva" si la subcapacidad estaba entera sin puntuar;
 * "completa" si rellena lo que faltaba; "coincide" si no cambia ningun score
 * (puede traer nota), y "sin-informacion" si no trae ni scores ni nota.
 *
 * `cambios` es lo que se guardaria al aceptarla, y `resultado`, como quedaria
 * la subcapacidad: para pasarle las reglas de coherencia antes de aceptar.
 */
export function compararFila(fila, item, { limiteDeNota = LIMITES_DE_TEXTO.comentario } = {}) {
  const palancas = {};
  const scores = {};
  const scoresResultantes = { ...(item.scores || {}) };

  PALANCAS.forEach(({ key }) => {
    const actual = toScore(item.scores?.[key]);
    const propuesto = fila.scores?.[key] ?? null;

    let estado = "sin-propuesta";

    if (propuesto !== null) {
      estado = actual === null ? "nueva" : actual === propuesto ? "coincide" : "cambia";
    }

    if (estado === "nueva" || estado === "cambia") {
      scores[key] = propuesto;
      scoresResultantes[key] = propuesto;
    }

    palancas[key] = { actual, propuesto, estado };
  });

  const estados = Object.values(palancas).map((palanca) => palanca.estado);
  const estabaPendiente = Object.values(palancas).every((palanca) => palanca.actual === null);
  const nota = notaCombinada(item.comentario, fila.nota, limiteDeNota);

  let clase = "coincide";

  if (estados.includes("cambia")) {
    clase = "cambia";
  } else if (estados.includes("nueva")) {
    clase = estabaPendiente ? "nueva" : "completa";
  } else if (estados.every((estado) => estado === "sin-propuesta") && !nota.cambia) {
    clase = "sin-informacion";
  }

  const cambios = { scores };

  if (nota.cambia) {
    cambios.comentario = nota.texto;
  }

  return {
    palancas,
    clase,
    nota,
    cambios,
    hayCambios: Boolean(Object.keys(scores).length || nota.cambia),
    pisaLoPuntuado: estados.includes("cambia"),
    resultado: { ...item, scores: scoresResultantes, comentario: nota.texto },
  };
}


/**
 * Lo que «Aceptar las de confianza alta» acepta de golpe.
 *
 * Solo lo que no necesita que nadie lo mire: confianza alta, sin ningun aviso
 * —ni de la IA ni de las reglas— y sin pisar nada que el equipo ya hubiera
 * puntuado. Lo que cambia un score puesto en la sala es justo lo que hay que
 * leer antes de aceptar, y va fila a fila.
 */
export function seAceptaDeGolpe(fila, comparacion, avisosDeReglas = []) {
  return fila.confianza === "alta"
    && comparacion.hayCambios
    && !comparacion.pisaLoPuntuado
    && !fila.incoherencias.length
    && !avisosDeReglas.length;
}
