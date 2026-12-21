/**
 * «Sesión → Rellenar desde la grabación»: lo que propone la IA, fila a fila.
 * En pantalla se llama NOMBRE_DE_LA_IA («Deloitte AI»); por debajo es Copilot
 * con la cuenta de Deloitte.
 *
 * La herramienta no graba ni llama a ninguna IA. Prepara las instrucciones del
 * dominio abierto (informe/instrucciones.js), el consultor las lleva a Copilot
 * con su cuenta de Deloitte junto con la transcripción de Teams y el acta, y
 * pega aquí lo que contesta. La transcripción nunca pasa por esta web.
 *
 * Lo que se pega se lee (core/propuesta.js) y se enseña junto a lo que hay
 * hoy: una fila por subcapacidad, con el score de antes y el propuesto en cada
 * palanca, la cita que lo apoya, la confianza, la nota y los avisos. **Nada se
 * guarda hasta que alguien lo acepta**, y lo aceptado va por el mismo camino
 * que una puntuación de la tarjeta: se guarda en el escenario, se deshace y
 * sale en el acta y en los informes.
 *
 * La propuesta vive solo en la memoria de esta pestaña, por dominio. No va a
 * localStorage ni a Firebase: trae citas literales de la sesión, y lo único que
 * debe salir de aquí es lo que el equipo acepta. Cerrar el modal la conserva
 * —«Cerrar y seguir después»—; recargar la página la pierde, y se vuelve a
 * pegar desde Copilot.
 */

import { avisosDeCoherencia, avisosParaLaTarjeta } from "../core/coherencia.js?v=40";
import { toScore } from "../core/calculo.js?v=40";
import { escapeAttr, escapeHtml } from "../core/presentacion.js?v=40";
import {
  TIPOS_DE_INCOHERENCIA,
  codigoDe,
  compararFila,
  leerPropuesta,
  NOMBRE_DE_LA_IA,
  seAceptaDeGolpe,
} from "../core/propuesta.js?v=40";
import {
  instruccionesParaLaIa,
  mensajeParaLaIa,
  nombreDeLasInstrucciones,
} from "../informe/instrucciones.js?v=40";

import { atraparFoco, showNotice, updateModalOpenState } from "./avisos.js?v=40";
import { getActiveDomainConfig, switchDomain } from "./dominios.js?v=40";
import { DOMAINS, LEVERS, dominioAplica, state } from "./estado.js?v=40";
import { descargarArchivo } from "./exportar.js?v=40";
import { enEscenarioCompartido } from "./firebase.js?v=40";
import { copiarAlPortapapeles } from "./informe.js?v=40";
import { getItemEvidenceText, getItemObjective, getItemQuestions } from "./subcapacidad.js?v=40";
import { aplicarCambiosDeSubcapacidades } from "./vistas/assessment.js?v=40";


/** domainId → { lectura, aceptadas: Map(itemId → { antes, despues }) } */
const propuestas = new Map();

let dominioDelModal = null;
let disparador = null;
let cambiandoDeDominio = false;


const ROTULO_DE_CLASE = {
  nueva: "Sin puntuar hasta ahora",
  completa: "Completa lo que faltaba",
  cambia: "Cambia lo puntuado",
  coincide: "Coincide con lo puntuado",
};

const ROTULO_DE_CONFIANZA = { alta: "Alta", media: "Media", baja: "Baja" };


/**
 * A quien devolver el foco al cerrar. Desde un menu de la cabecera, el boton
 * pulsado se queda dentro de un panel que ya se ha cerrado, y enfocarlo no
 * hace nada: el foco vuelve al boton del menu.
 */
function quienLoAbrio() {
  const activo = document.activeElement;

  return activo?.closest?.(".header-menu-panel")?.closest(".header-menu")?.querySelector("[aria-controls]") || activo;
}


function modal() {
  return document.getElementById("rellenarModal");
}


function parte(selector) {
  return modal()?.querySelector(selector);
}


function etiquetaDePalanca(key) {
  return LEVERS.find((lever) => lever.key === key)?.label || key;
}


/* ---------------------------------------------------------------- abrir -- */


export function setupRellenar() {
  const elemento = modal();

  if (!elemento) {
    return;
  }

  elemento.addEventListener("click", (event) => {
    if (event.target === elemento) {
      cerrarRellenar();
      return;
    }

    const cerrar = event.target.closest("[data-rellenar-cerrar]");

    if (cerrar) {
      cerrarRellenar();
      return;
    }

    const boton = event.target.closest("[data-rellenar]");

    if (boton && !boton.disabled) {
      ACCIONES[boton.dataset.rellenar]?.(boton);
    }
  });

  elemento.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      cerrarRellenar();
      return;
    }

    if (event.key === "Tab") {
      atraparFoco(event, elemento);
    }
  });

  // Pegar ya es pedir que se revise: un clic menos, y si no se puede leer, el
  // porque sale en el momento, con lo pegado delante.
  parte("#rellenarRespuesta")?.addEventListener("paste", () => {
    window.setTimeout(revisar, 0);
  });

  parte("#rellenarRespuesta")?.addEventListener("input", () => mostrarError(""));
}


export function abrirRellenar() {
  const elemento = modal();

  if (!elemento) {
    return;
  }

  if (!state.items.length) {
    showNotice("Este dominio no ha terminado de cargar. Recarga la página y vuelve a intentarlo.", "aviso");
    return;
  }

  disparador = quienLoAbrio();
  dominioDelModal = state.activeDomainId;

  elemento.hidden = false;
  updateModalOpenState();

  if (propuestas.has(dominioDelModal)) {
    mostrarRevision();
    parte("#rellenarTitulo")?.focus();
  } else {
    mostrarPreparacion();
    parte("[data-rellenar='descargar']")?.focus();
  }
}


export function cerrarRellenar() {
  const elemento = modal();

  if (!elemento || elemento.hidden) {
    return;
  }

  elemento.hidden = true;
  updateModalOpenState();

  if (disparador?.isConnected) {
    disparador.focus();
  }

  disparador = null;
}


/**
 * Lo llama renderAll(): lo aceptado, un cambio que llega del escenario
 * compartido o una copia que se abre cambian lo que hay hoy, y la tabla lo
 * compara en vivo.
 */
export function refrescarRellenar() {
  const elemento = modal();

  if (!elemento || elemento.hidden || cambiandoDeDominio) {
    return;
  }

  if (state.activeDomainId !== dominioDelModal) {
    cerrarRellenar();
    return;
  }

  if (!parte("[data-rellenar-paso='revisar']")?.hidden && propuestas.has(dominioDelModal)) {
    pintarRevision();
  }
}


/* ------------------------------------------------------------ preparar -- */


function mostrarPaso(paso) {
  modal().querySelectorAll("[data-rellenar-paso]").forEach((bloque) => {
    bloque.hidden = bloque.dataset.rellenarPaso !== paso;
  });
}


function mostrarPreparacion() {
  const dominio = getActiveDomainConfig();
  const puntuadas = state.items.filter((item) => LEVERS.some((lever) => toScore(item.scores?.[lever.key]) !== null)).length;

  mostrarPaso("preparar");

  parte("#rellenarTitulo").textContent = `Rellenar ${dominio.label} desde la sesión`;
  parte("#rellenarSubtitulo").textContent = `${state.items.length} subcapacidades · `
    + (puntuadas ? `${puntuadas} ya puntuadas: ${NOMBRE_DE_LA_IA} las contrasta con lo que se dijo` : "ninguna puntuada todavía");

  parte("[data-rellenar-instrucciones]").textContent = `Llevan las ${state.items.length} subcapacidades de ${dominio.label} `
    + "con sus niveles y preguntas, la escala de las tres palancas, lo ya puntuado con sus notas y el formato en que "
    + `${NOMBRE_DE_LA_IA} tiene que contestar.`;

  parte("#rellenarMensaje").textContent = mensajeParaLaIa(dominio);
  parte("#rellenarPie").textContent = `La transcripción no pasa por esta herramienta: va solo a ${NOMBRE_DE_LA_IA}. `
    + "Aquí llega lo que pegues, y se guarda solo lo que aceptes.";
  parte("[data-rellenar='descartar']").hidden = true;

  mostrarError("");
}


/** Las subcapacidades del dominio abierto, con los campos que leen las instrucciones. */
function subcapacidadesParaLasInstrucciones() {
  return state.items.map((item) => ({
    ...item,
    objetivo: getItemObjective(item),
    preguntas: getItemQuestions(item),
    evidencias: getItemEvidenceText(item),
  }));
}


function instrucciones() {
  return instruccionesParaLaIa({
    dominio: getActiveDomainConfig(),
    items: subcapacidadesParaLasInstrucciones(),
  });
}


function descargarInstrucciones() {
  const dominio = getActiveDomainConfig();

  descargarArchivo(nombreDeLasInstrucciones(dominio), instrucciones(), "text/markdown;charset=utf-8");
  anunciar(`Instrucciones descargadas: ${nombreDeLasInstrucciones(dominio)}. Adjúntalas en ${NOMBRE_DE_LA_IA}.`);
}


async function copiar(texto, hecho) {
  if (await copiarAlPortapapeles(texto)) {
    anunciar(hecho);
    showNotice(hecho, "info");
  } else {
    showNotice("El navegador no ha dejado copiar. Prueba otra vez desde el botón, sin cambiar de ventana entre medias.", "error");
  }
}


/* -------------------------------------------------------------- revisar -- */


function mostrarError(texto, accion = null) {
  const error = parte("#rellenarError");

  if (!error) {
    return;
  }

  error.hidden = !texto;
  error.innerHTML = texto
    ? `${escapeHtml(texto)}${accion ? ` <button class="secondary-button" type="button" data-rellenar="${escapeAttr(accion.accion)}" data-dominio="${escapeAttr(accion.dominio)}">${escapeHtml(accion.texto)}</button>` : ""}`
    : "";
}


function revisar() {
  const texto = parte("#rellenarRespuesta")?.value || "";
  const dominio = getActiveDomainConfig();
  const lectura = leerPropuesta(texto, { dominio: state.activeDomainId, items: state.items });

  if (!lectura.ok) {
    explicarPorQueNo(lectura, dominio);
    return;
  }

  propuestas.set(state.activeDomainId, { lectura, aceptadas: new Map() });
  mostrarRevision();
  parte("#rellenarTitulo")?.focus();
}


function explicarPorQueNo(lectura, dominio) {
  if (lectura.motivo === "otro-dominio") {
    const otro = DOMAINS[lectura.dominio];

    mostrarError(
      `Esta respuesta es de ${otro?.label || lectura.dominio}, y tienes abierto ${dominio.label}.`,
      otro && dominioAplica(otro.id)
        ? { accion: "abrir-dominio", dominio: otro.id, texto: `Abrir ${otro.label} y revisarla` }
        : null,
    );
    return;
  }

  const motivos = {
    vacio: `Pega primero la respuesta de ${NOMBRE_DE_LA_IA}.`,
    "sin-bloque": "No encuentro el bloque para la herramienta en lo que has pegado. Copia la respuesta entera de "
      + `${NOMBRE_DE_LA_IA}, con el bloque de código del final, y vuelve a pegarla.`,
    roto: `El bloque del final está incompleto: a veces ${NOMBRE_DE_LA_IA} corta las respuestas largas. Pídele «Repite solo el `
      + "bloque json, completo» y pega lo que conteste.",
    "otro-formato": `Ese bloque es de otra versión de las instrucciones. Descarga las de ahora y vuelve a pedírselo a ${NOMBRE_DE_LA_IA}.`,
    "sin-subcapacidades": `Ninguna subcapacidad de la respuesta es de ${dominio.label}. Comprueba que en ${NOMBRE_DE_LA_IA} `
      + "se adjuntaron las instrucciones de este dominio.",
  };

  mostrarError(motivos[lectura.motivo] || motivos["sin-bloque"]);
}


async function abrirOtroDominio(boton) {
  const destino = boton.dataset.dominio;

  if (!DOMAINS[destino]) {
    return;
  }

  cambiandoDeDominio = true;

  try {
    await switchDomain(destino);
  } catch (error) {
    console.error(`No se pudo abrir el dominio ${destino}.`, error);
    mostrarError(`No se ha podido abrir ${DOMAINS[destino].label}. Recarga la página y vuelve a intentarlo.`);
    return;
  } finally {
    cambiandoDeDominio = false;
  }

  dominioDelModal = state.activeDomainId;
  mostrarPreparacion();
  revisar();
}


/**
 * Cada fila de la propuesta con lo que hace falta para pintarla: la
 * subcapacidad de hoy, la comparacion, los avisos de las reglas sobre como
 * quedaria y si ya se acepto.
 */
function filasDeLaPropuesta(propuesta) {
  const porId = new Map(state.items.map((item) => [item.id, item]));

  return propuesta.lectura.filas
    .map((fila) => {
      const item = porId.get(fila.id);

      if (!item) {
        return null;
      }

      const comparacion = compararFila(fila, item);
      const hermanas = state.items.filter((otra) => otra.capacidad === item.capacidad);
      const reglas = avisosParaLaTarjeta(avisosDeCoherencia(comparacion.resultado, hermanas));
      const aceptada = propuesta.aceptadas.get(fila.id) || null;

      return {
        fila,
        item,
        comparacion,
        reglas,
        aceptada,
        deGolpe: !aceptada && seAceptaDeGolpe(fila, comparacion, reglas),
      };
    })
    .filter(Boolean);
}


function mostrarRevision() {
  mostrarPaso("revisar");
  parte("[data-rellenar='descartar']").hidden = false;
  pintarRevision();
}


function pintarRevision() {
  const propuesta = propuestas.get(dominioDelModal);

  if (!propuesta) {
    mostrarPreparacion();
    return;
  }

  const foco = capturarFoco();
  const dominio = getActiveDomainConfig();
  const filas = filasDeLaPropuesta(propuesta);
  const conInformacion = filas.filter((entrada) => entrada.aceptada || entrada.comparacion.clase !== "sin-informacion");
  const sinInformacion = [
    ...filas.filter((entrada) => !conInformacion.includes(entrada)).map((entrada) => entrada.item),
    ...propuesta.lectura.ausentes.map((id) => state.items.find((item) => item.id === id)).filter(Boolean),
  ].sort((a, b) => state.items.indexOf(a) - state.items.indexOf(b));

  parte("#rellenarTitulo").textContent = `Lo que propone ${NOMBRE_DE_LA_IA} para ${dominio.label}`;
  parte("#rellenarSubtitulo").textContent = `${conInformacion.length} de ${state.items.length} subcapacidades con información`
    + (sinInformacion.length ? ` · ${sinInformacion.length} sin información, que se quedan como están` : "");

  pintarResumen(conInformacion);

  const problemas = parte("#rellenarProblemas");

  problemas.hidden = !propuesta.lectura.problemas.length;
  problemas.textContent = propuesta.lectura.problemas.length
    ? `Al leer la respuesta: ${propuesta.lectura.problemas.join(" ")}`
    : "";

  parte("#rellenarFilas").innerHTML = conInformacion.length
    ? conInformacion.map(filaHtml).join("")
    : `<tr><td colspan="7" class="rellenar-vacio">La respuesta no trae ninguna propuesta para ${escapeHtml(dominio.label)}.</td></tr>`;

  const sin = parte("#rellenarSinInformacion");

  sin.hidden = !sinInformacion.length;
  sin.textContent = sinInformacion.length
    ? `Sin información en la sesión: ${enumerarCodigos(sinInformacion)}. Se quedan como están.`
    : "";

  parte("#rellenarPie").textContent = "Nada se guarda hasta que lo aceptas. Lo aceptado se guarda como cualquier "
    + `puntuación, con su nota del taller${enEscenarioCompartido ? ", y lo ve todo el equipo del escenario" : ""}. `
    + `En ámbar, lo que señala ${NOMBRE_DE_LA_IA}; en azul, lo que detectan las reglas de la herramienta.`;

  restaurarFoco(foco);
}


function enumerarCodigos(items) {
  const codigos = items.map(codigoDe);

  return codigos.length > 1
    ? `${codigos.slice(0, -1).join(", ")} y ${codigos[codigos.length - 1]}`
    : codigos.join("");
}


function pintarResumen(filas) {
  const cuenta = (clase) => filas.filter((entrada) => !entrada.aceptada && entrada.comparacion.clase === clase).length;
  const aceptadas = filas.filter((entrada) => entrada.aceptada).length;
  const avisos = filas
    .filter((entrada) => !entrada.aceptada)
    .reduce((total, entrada) => total + entrada.fila.incoherencias.length + entrada.reglas.length, 0);
  const deGolpe = filas.filter((entrada) => entrada.deGolpe).length;

  const chips = [
    [cuenta("nueva"), "nueva", (n) => `${n} sin puntuar que ahora ${n === 1 ? "tiene" : "tienen"} propuesta`],
    [cuenta("completa"), "nueva", (n) => `${n} ${n === 1 ? "completa" : "completan"} lo que faltaba`],
    [cuenta("cambia"), "cambia", (n) => `${n} ${n === 1 ? "cambia" : "cambian"} lo puntuado`],
    [cuenta("coincide"), "", (n) => `${n} ${n === 1 ? "coincide" : "coinciden"}`],
    [avisos, "aviso", (n) => `${n} ${n === 1 ? "aviso" : "avisos"}`],
    [aceptadas, "aceptada", (n) => `✓ ${n} ${n === 1 ? "aceptada" : "aceptadas"}`],
  ];

  parte("#rellenarChips").innerHTML = chips
    .filter(([n]) => n)
    .map(([n, clase, texto]) => `<span class="rellenar-chip ${clase}">${escapeHtml(texto(n))}</span>`)
    .join("");

  const boton = parte("[data-rellenar='aceptar-alta']");

  boton.textContent = `Aceptar las de confianza alta (${deGolpe})`;
  boton.disabled = !deGolpe;

  /* Con el botón apagado, la nota dice por qué: si no, «(0)» parece un fallo. */
  parte(".rellenar-resumen-nota").textContent = deGolpe
    ? "Las que no cambian nada ya puntuado ni tienen avisos. El resto, una a una."
    : "No queda ninguna que se pueda aceptar sin mirarla: el resto, una a una.";
}


/* ----------------------------------------------------------- cada fila -- */


function celdaDePalanca(key, palanca) {
  const { actual, propuesto, estado } = palanca;
  const etiqueta = etiquetaDePalanca(key);
  const viejo = actual === null ? "–" : String(actual);

  if (estado === "sin-propuesta") {
    return `
      <td class="rellenar-palanca">
        <span class="rellenar-par sin-propuesta" aria-hidden="true">
          <span class="rellenar-nombre-de-palanca">${etiqueta}</span>
          <span class="rellenar-viejo">${viejo}</span>
          <span class="rellenar-se-queda">sin propuesta</span>
        </span>
        <span class="solo-lectores">${etiqueta}: ${actual === null ? "sin puntuar" : actual}, sin propuesta</span>
      </td>
    `;
  }

  const lectura = {
    nueva: `sin puntuar, propone ${propuesto}`,
    cambia: `de ${actual} a ${propuesto}`,
    coincide: `${actual}, coincide`,
  }[estado];

  return `
    <td class="rellenar-palanca">
      <span class="rellenar-par ${estado}" aria-hidden="true">
        <span class="rellenar-nombre-de-palanca">${etiqueta}</span>
        <span class="rellenar-viejo">${viejo}</span>
        <span class="rellenar-flecha">→</span>
        <span class="rellenar-nuevo nivel-${propuesto}">${propuesto}</span>
      </span>
      <span class="solo-lectores">${etiqueta}: ${lectura}</span>
    </td>
  `;
}


function citaHtml(evidencia) {
  const datos = [
    evidencia.quien,
    evidencia.minuto ? `minuto ${evidencia.minuto}` : "",
    evidencia.fuente === "acta" ? "en el acta" : "",
    evidencia.palanca ? etiquetaDePalanca(evidencia.palanca) : "",
  ].filter(Boolean).join(" · ");

  return `
    <p class="rellenar-cita">
      <q>${escapeHtml(evidencia.cita)}</q>
      ${datos ? `<span class="rellenar-quien">${escapeHtml(datos)}</span>` : ""}
    </p>
  `;
}


function notaHtml(fila, nota) {
  if (!fila.nota) {
    return "";
  }

  const marca = nota.sinSitio
    ? "No cabe: las notas actuales ya están al límite."
    : nota.yaEstaba
      ? "Ya está en las notas."
      : nota.recortada
        ? "Se añade a las notas actuales, recortada para caber."
        : nota.anadida
          ? "Se añade a las notas actuales."
          : "";

  return `
    <p class="rellenar-nota">
      <span class="rellenar-nota-rotulo">Nota del taller</span>
      ${escapeHtml(fila.nota)}
      ${marca ? `<span class="rellenar-nota-marca">${escapeHtml(marca)}</span>` : ""}
    </p>
  `;
}


function incoherenciaHtml(incoherencia) {
  const palanca = incoherencia.palanca ? etiquetaDePalanca(incoherencia.palanca) : "";
  const detalle = incoherencia.detalle
    || (palanca && incoherencia.actual !== null && incoherencia.propuesto !== null
      ? `${palanca} está en ${incoherencia.actual} y la sesión apunta a ${incoherencia.propuesto}.`
      : "");

  return `
    <div class="rellenar-aviso">
      <b>${escapeHtml(TIPOS_DE_INCOHERENCIA[incoherencia.tipo] || `Aviso de ${NOMBRE_DE_LA_IA}`)}.</b>
      ${escapeHtml(detalle)}
    </div>
  `;
}


function reglaHtml(aviso) {
  return `
    <div class="rellenar-aviso regla">
      <b>${escapeHtml(aviso.titulo)}.</b>
      ${escapeHtml(aviso.detalle)}
    </div>
  `;
}


function accionHtml(entrada) {
  const { fila, item, comparacion, aceptada, deGolpe } = entrada;
  const nombre = `<span class="solo-lectores"> ${escapeHtml(item.subcapacidad)}</span>`;

  if (aceptada) {
    return `
      <span class="rellenar-hecho">✓ Aceptada</span>
      <button class="rellenar-deshacer" type="button" data-rellenar="deshacer" data-id="${escapeAttr(fila.id)}">
        Deshacer${nombre}
      </button>
    `;
  }

  if (!comparacion.hayCambios) {
    return `<span class="rellenar-nada">Nada que cambiar</span>`;
  }

  return `
    <button class="${deGolpe ? "primary-button" : "secondary-button"}" type="button" data-rellenar="aceptar" data-id="${escapeAttr(fila.id)}">
      Aceptar${nombre}
    </button>
  `;
}


function filaHtml(entrada) {
  const { fila, item, comparacion, reglas, aceptada } = entrada;
  const [primera, ...resto] = fila.evidencias;

  return `
    <tr class="${aceptada ? "aceptada" : ""}" data-fila="${escapeAttr(fila.id)}">
      <th scope="row" class="rellenar-sub">
        <b>${escapeHtml(item.subcapacidad)}</b>
        <span>${escapeHtml(item.capacidad)}</span>
        ${aceptada ? "" : `<span class="rellenar-clase ${comparacion.clase}">${escapeHtml(ROTULO_DE_CLASE[comparacion.clase] || "")}</span>`}
      </th>
      ${LEVERS.map((lever) => celdaDePalanca(lever.key, comparacion.palancas[lever.key])).join("")}
      <td>
        ${fila.confianza
          ? `<span class="rellenar-confianza ${fila.confianza}">${ROTULO_DE_CONFIANZA[fila.confianza]}</span>`
          : `<span class="rellenar-confianza">Sin decir</span>`}
      </td>
      <td class="rellenar-sesion">
        ${primera ? citaHtml(primera) : `<p class="rellenar-sin-cita">${escapeHtml(NOMBRE_DE_LA_IA)} no ha dado ninguna cita.</p>`}
        ${resto.length
          ? `<details class="rellenar-mas-citas"><summary>${resto.length === 1 ? "Otra cita" : `${resto.length} citas más`}</summary>${resto.map(citaHtml).join("")}</details>`
          : ""}
        ${notaHtml(fila, comparacion.nota)}
        ${aceptada ? "" : fila.incoherencias.map(incoherenciaHtml).join("")}
        ${aceptada ? "" : reglas.map(reglaHtml).join("")}
      </td>
      <td class="rellenar-accion">${accionHtml(entrada)}</td>
    </tr>
  `;
}


/* ------------------------------------------------------------- aceptar -- */


function aceptar(entradas) {
  const propuesta = propuestas.get(dominioDelModal);

  if (!propuesta || !entradas.length) {
    return 0;
  }

  entradas.forEach(({ fila, item, comparacion }) => {
    const antes = { scores: {} };

    Object.keys(comparacion.cambios.scores).forEach((key) => {
      antes.scores[key] = toScore(item.scores?.[key]);
    });

    if (comparacion.cambios.comentario !== undefined) {
      antes.comentario = item.comentario || "";
    }

    propuesta.aceptadas.set(fila.id, { antes, despues: comparacion.cambios });
  });

  aplicarCambiosDeSubcapacidades(
    entradas.map(({ fila, comparacion }) => ({ itemId: fila.id, ...comparacion.cambios })),
  );

  // aplicarCambiosDeSubcapacidades() repinta, y renderAll() repinta esta
  // tabla. Si no habia nada que cambiar —una nota que ya estaba— no repinta, y
  // la fila tiene que decir igualmente que esta aceptada.
  pintarRevision();

  return entradas.length;
}


function aceptarUna(boton) {
  const propuesta = propuestas.get(dominioDelModal);
  const entrada = propuesta && filasDeLaPropuesta(propuesta).find((fila) => fila.fila.id === boton.dataset.id);

  if (!entrada || entrada.aceptada || !entrada.comparacion.hayCambios) {
    return;
  }

  aceptar([entrada]);
  anunciar(`Aceptada ${entrada.item.subcapacidad}. Se guarda como cualquier puntuación.`);
}


function aceptarDeGolpe() {
  const propuesta = propuestas.get(dominioDelModal);
  const entradas = propuesta ? filasDeLaPropuesta(propuesta).filter((entrada) => entrada.deGolpe) : [];
  const cuantas = aceptar(entradas);

  if (!cuantas) {
    return;
  }

  showNotice(
    `${cuantas === 1 ? "Aceptada una subcapacidad" : `Aceptadas ${cuantas} subcapacidades`} de confianza alta. `
      + "Lo que cambia lo puntuado o tiene avisos sigue en la lista, para aceptarlo una a una.",
    "exito",
  );

  // El boton se apaga al no quedar ninguna, y un boton apagado suelta el foco.
  if (parte("[data-rellenar='aceptar-alta']")?.disabled) {
    parte("#rellenarTitulo")?.focus();
  }
}


/**
 * Deshace una fila aceptada, entera: sus palancas y su nota. Solo si sigue
 * como se dejo: si alguien la ha cambiado despues —en la tarjeta, o otra
 * persona del escenario—, deshacer borraria ese cambio y no el de la propuesta.
 */
function deshacer(boton) {
  const propuesta = propuestas.get(dominioDelModal);
  const registro = propuesta?.aceptadas.get(boton.dataset.id);
  const item = state.items.find((entrada) => entrada.id === boton.dataset.id);

  if (!registro || !item) {
    return;
  }

  const sigueIgual = Object.entries(registro.despues.scores).every(
    ([key, valor]) => toScore(item.scores?.[key]) === valor,
  ) && (registro.despues.comentario === undefined || (item.comentario || "") === registro.despues.comentario);

  if (!sigueIgual) {
    showNotice(
      `«${item.subcapacidad}» ha cambiado después de aceptarla y ya no se puede deshacer desde aquí. Cámbiala en su tarjeta.`,
      "info",
    );
    return;
  }

  propuesta.aceptadas.delete(item.id);
  aplicarCambiosDeSubcapacidades([{ itemId: item.id, ...registro.antes }], { deshaciendo: true });
  pintarRevision();
  anunciar(`Deshecha ${item.subcapacidad}: vuelve a como estaba.`);
}


function descartar() {
  const propuesta = propuestas.get(dominioDelModal);
  const aceptadas = propuesta?.aceptadas.size || 0;

  propuestas.delete(dominioDelModal);

  const respuesta = parte("#rellenarRespuesta");

  if (respuesta) {
    respuesta.value = "";
  }

  mostrarPreparacion();
  parte("#rellenarRespuesta")?.focus();

  showNotice(
    aceptadas
      ? `Propuesta descartada. Lo que ya habías aceptado (${aceptadas}) se queda guardado.`
      : "Propuesta descartada: no se ha guardado nada.",
    "info",
  );
}


const ACCIONES = {
  descargar: descargarInstrucciones,
  "copiar-instrucciones": () => copiar(instrucciones(), `Instrucciones copiadas. Si ${NOMBRE_DE_LA_IA} no las admite pegadas, descárgalas y adjúntalas.`),
  "copiar-mensaje": () => copiar(mensajeParaLaIa(getActiveDomainConfig()), `Mensaje copiado. Pégalo en ${NOMBRE_DE_LA_IA} con los tres archivos adjuntos.`),
  revisar,
  "abrir-dominio": abrirOtroDominio,
  aceptar: aceptarUna,
  "aceptar-alta": aceptarDeGolpe,
  deshacer,
  descartar,
};


/* ----------------------------------------------------------- el foco -- */


/** Que boton de la tabla tenia el foco, para devolverselo tras repintar. */
function capturarFoco() {
  const activo = document.activeElement;

  if (!activo || !parte("#rellenarFilas")?.contains(activo)) {
    return null;
  }

  return { accion: activo.dataset?.rellenar || null, id: activo.closest("[data-fila]")?.dataset.fila || null };
}


/**
 * Al aceptar, el boton «Aceptar» se convierte en «Deshacer», y al deshacer, al
 * reves: el foco pasa al que lo sustituye en la misma fila.
 */
function restaurarFoco(foco) {
  if (!foco?.id) {
    return;
  }

  const fila = parte(`[data-fila="${CSS.escape(foco.id)}"]`);
  const destino = fila?.querySelector(`[data-rellenar="${CSS.escape(foco.accion || "")}"]`)
    || fila?.querySelector("[data-rellenar]");

  if (destino) {
    destino.focus({ preventScroll: true });
  } else if (fila) {
    fila.querySelector("th")?.setAttribute("tabindex", "-1");
    fila.querySelector("th")?.focus({ preventScroll: true });
  }
}


function anunciar(texto) {
  const region = parte("#rellenarAnuncio");

  if (region) {
    region.textContent = "";
    window.setTimeout(() => {
      region.textContent = texto;
    }, 50);
  }
}
