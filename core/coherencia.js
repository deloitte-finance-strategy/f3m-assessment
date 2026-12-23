/**
 * Las incoherencias de puntuacion que se ven sin IA y sin grabacion.
 *
 * En un taller se puntua deprisa, y lo que luego cuesta explicar al cliente no
 * suele ser un numero suelto sino una combinacion que no se sostiene: un 5 en
 * Organizacion con un 1 en Tecnologia, una herramienta de nivel 4 sobre un
 * proceso que no existe, o un 4 que nadie apunto por que. Esto lo detecta con
 * reglas fijas, asi que sirve en cualquier sesion, con grabacion o sin ella.
 *
 * Son avisos para el equipo, no errores: una regla no sabe lo que se dijo en
 * la sala, y a veces la combinacion es justo la realidad del cliente. Por eso
 * se dicen y no se corrigen, y no se proyectan: salen en la tarjeta del
 * Assessment, en la lista de antes del acta y en la revision de lo que propone
 * Deloitte AI.
 *
 * Los umbrales son una propuesta para acordar con los socios. Viven aqui, en
 * UMBRALES_DE_COHERENCIA, para que cambiarlos sea tocar un numero.
 */

import { PALANCAS, average, toScore } from "./calculo.js?v=41";
import { formatMedia } from "./presentacion.js?v=41";


export const UMBRALES_DE_COHERENCIA = Object.freeze({
  // Entre la palanca mas alta y la mas baja de una misma subcapacidad.
  palancasSeparadas: 3,
  // Tecnologia por encima de Procesos: automatizar lo que no esta definido.
  tecnologiaSobreProcesos: 2,
  // Entre el score medio de una subcapacidad y el de las demas de su capacidad.
  desentonaConSuCapacidad: 2,
  // Con menos hermanas puntuadas que estas no hay con que comparar: frente a
  // una sola, «desentonar» es solo que las dos son distintas.
  hermanasParaComparar: 2,
  // Desde este score, una palanca pide una nota que lo respalde.
  nivelQuePideNota: 4,
});


/**
 * Los cinco tipos, en el orden en que se ensenan: primero lo que mas cuesta
 * explicar delante del cliente, al final lo que solo es trabajo por hacer.
 */
export const TIPOS_DE_AVISO = [
  "tecnologia-sobre-procesos",
  "palancas-separadas",
  "desentona-con-su-capacidad",
  "alto-sin-nota",
  "a-medias",
];


/**
 * Los que salen en la tarjeta del Assessment. «A medias» no: la tarjeta ya
 * ensena que palanca falta, y como se puntua palanca a palanca, el aviso
 * apareceria y desapareceria con cada clic delante de la sala. Sale en la
 * lista de antes del acta, que es cuando importa.
 */
export const TIPOS_DE_LA_TARJETA = TIPOS_DE_AVISO.filter((tipo) => tipo !== "a-medias");


/** "Procesos", "Procesos y Tecnología", "Procesos, Tecnología y Organización". */
export function enumerar(nombres) {
  if (nombres.length <= 1) {
    return nombres.join("");
  }

  return `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}


function palancasPuntuadas(item) {
  return PALANCAS
    .map(({ key, label }) => ({ key, label, score: toScore(item?.scores?.[key]) }))
    .filter((palanca) => palanca.score !== null);
}


/** El score medio de las palancas puntuadas, como lo calcula el motor. */
export function scoreMedioDe(item) {
  return average(palancasPuntuadas(item).map((palanca) => palanca.score));
}


/**
 * Los avisos de una subcapacidad.
 *
 * `hermanas` son las otras subcapacidades de su misma capacidad, puntuadas o
 * no: las que no lo estan no cuentan. Se pasan desde fuera para que la regla
 * no tenga que saber de dominios, y para poder preguntar «¿y si acepto esta
 * propuesta?» con unos scores que todavia no estan guardados.
 *
 * Devuelve [{ tipo, titulo, detalle }], en el orden de TIPOS_DE_AVISO.
 */
export function avisosDeCoherencia(item, hermanas = [], umbrales = UMBRALES_DE_COHERENCIA) {
  const puntuadas = palancasPuntuadas(item);

  if (!puntuadas.length) {
    return [];
  }

  const avisos = [];
  const procesos = toScore(item.scores?.procesos);
  const tecnologia = toScore(item.scores?.tecnologia);

  const tecnologiaPorEncima = procesos !== null
    && tecnologia !== null
    && tecnologia - procesos >= umbrales.tecnologiaSobreProcesos;

  if (tecnologiaPorEncima) {
    avisos.push({
      tipo: "tecnologia-sobre-procesos",
      titulo: "Tecnología muy por encima de Procesos",
      detalle: `Tecnología ${tecnologia} con Procesos ${procesos}: puede ser automatizar un proceso que aún no está definido.`,
    });
  }

  if (puntuadas.length >= 2) {
    // La mas alta y la mas baja; a igualdad, la primera en el orden de siempre.
    const alta = puntuadas.reduce((mejor, palanca) => (palanca.score > mejor.score ? palanca : mejor));
    const baja = puntuadas.reduce((peor, palanca) => (palanca.score < peor.score ? palanca : peor));
    const diferencia = alta.score - baja.score;

    // Si la distancia es justo Tecnologia sobre Procesos, ya lo dice el aviso
    // de arriba, que explica mejor por que importa. Dos avisos para lo mismo
    // se leen como dos problemas.
    const yaDicho = tecnologiaPorEncima && alta.key === "tecnologia" && baja.key === "procesos";

    if (diferencia >= umbrales.palancasSeparadas && !yaDicho) {
      avisos.push({
        tipo: "palancas-separadas",
        titulo: "Palancas muy separadas",
        detalle: `${alta.label} ${alta.score} y ${baja.label} ${baja.score}: ${diferencia} niveles de diferencia en la misma subcapacidad.`,
      });
    }
  }

  const medias = hermanas
    .filter((hermana) => hermana && hermana.id !== item.id)
    .map(scoreMedioDe)
    .filter((media) => media !== null);

  if (medias.length >= umbrales.hermanasParaComparar) {
    const propia = scoreMedioDe(item);
    const deLasHermanas = average(medias);

    if (Math.abs(propia - deLasHermanas) >= umbrales.desentonaConSuCapacidad) {
      avisos.push({
        tipo: "desentona-con-su-capacidad",
        titulo: "Desentona con su capacidad",
        detalle: `Su score medio es ${formatMedia(propia)} y el de las otras ${medias.length} de «${item.capacidad}», ${formatMedia(deLasHermanas)}.`,
      });
    }
  }

  const altas = puntuadas.filter((palanca) => palanca.score >= umbrales.nivelQuePideNota);

  if (altas.length && !String(item.comentario ?? "").trim()) {
    avisos.push({
      tipo: "alto-sin-nota",
      titulo: altas.length === 1
        ? `Un ${altas[0].score} sin notas del taller`
        : "Puntuaciones altas sin notas del taller",
      detalle: `${enumerar(altas.map((palanca) => `${palanca.label} ${palanca.score}`))}: `
        + "apunta en las notas qué lo respalda antes de enviar el acta.",
    });
  }

  if (puntuadas.length < PALANCAS.length) {
    const faltan = PALANCAS
      .filter(({ key }) => toScore(item.scores?.[key]) === null)
      .map(({ label }) => label);

    avisos.push({
      tipo: "a-medias",
      titulo: "A medias",
      detalle: `${faltan.length === 1 ? "Falta" : "Faltan"} ${enumerar(faltan)}.`,
    });
  }

  return avisos.sort((a, b) => TIPOS_DE_AVISO.indexOf(a.tipo) - TIPOS_DE_AVISO.indexOf(b.tipo));
}


/**
 * Los avisos de todo un dominio, por id de subcapacidad. Solo estan las que
 * tienen alguno.
 *
 * Las hermanas salen de la capacidad de cada una, dentro de `items`: hay que
 * pasar el dominio entero aunque luego se ensene solo lo que dejan los
 * filtros, o una subcapacidad dejaria de desentonar al filtrar las demas.
 */
export function avisosDelDominio(items, umbrales = UMBRALES_DE_COHERENCIA) {
  const porCapacidad = new Map();

  items.forEach((item) => {
    if (!porCapacidad.has(item.capacidad)) {
      porCapacidad.set(item.capacidad, []);
    }

    porCapacidad.get(item.capacidad).push(item);
  });

  const avisos = new Map();

  items.forEach((item) => {
    const deEsta = avisosDeCoherencia(item, porCapacidad.get(item.capacidad), umbrales);

    if (deEsta.length) {
      avisos.set(item.id, deEsta);
    }
  });

  return avisos;
}


/** Solo los de la tarjeta: sin «A medias». */
export function avisosParaLaTarjeta(avisos) {
  return (avisos || []).filter((aviso) => TIPOS_DE_LA_TARJETA.includes(aviso.tipo));
}
