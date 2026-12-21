/**
 * Los avisos de coherencia en pantalla: en la tarjeta del Assessment y en la
 * lista de antes de enviar el acta.
 *
 * Las reglas son de core/coherencia.js; aqui solo se dicen. Dos cosas que
 * importan de como se dicen:
 *
 * - **No se proyectan.** Son para el equipo. La tarjeta los enseña en una
 *   franja discreta que no sale con la letra grande de «Presentación» ni al
 *   imprimir, y el modo taller no los pinta. La lista va en «Exportar PDF →
 *   Para el equipo», junto al acta.
 * - **Se calculan con el dominio entero.** Una subcapacidad desentona con su
 *   capacidad aunque el filtro esconda a sus hermanas; si no, el aviso
 *   apareceria y desapareceria al tocar los filtros.
 */

import {
  avisosDelDominio,
  avisosParaLaTarjeta,
} from "../core/coherencia.js?v=39";
import { escapeAttr, escapeHtml } from "../core/presentacion.js?v=39";

import { atraparFoco, updateModalOpenState } from "./avisos.js?v=39";
import { DOMAINS, state } from "./estado.js?v=39";
import { getVisibleItems } from "./filtros.js?v=39";


/**
 * Los avisos del dominio abierto, con las notas tal como estan en pantalla.
 *
 * Una nota se guarda 600 ms despues de la ultima tecla: leyendo solo lo
 * guardado, el aviso «Un 4 sin notas del taller» seguia ahi mientras se
 * escribia la nota que lo resuelve.
 */
function avisosConLoQueSeVe(contenedor) {
  const escritas = new Map(
    [...(contenedor?.querySelectorAll(".notas-taller[data-id]") || [])].map((notas) => [
      notas.dataset.id,
      notas.value,
    ]),
  );

  const items = escritas.size
    ? state.items.map((item) => (escritas.has(item.id) ? { ...item, comentario: escritas.get(item.id) } : item))
    : state.items;

  return avisosDelDominio(items);
}


function avisoHtml(aviso) {
  return `<li><strong>${escapeHtml(aviso.titulo)}.</strong> ${escapeHtml(aviso.detalle)}</li>`;
}


/**
 * La franja «A revisar» de cada tarjeta de un contenedor.
 *
 * Se llama tras pintar la lista y tras cada puntuacion: puntuar una tarjeta
 * puede hacer que otra de su capacidad deje de desentonar, asi que se repasan
 * todas. Son dos docenas de cuentas; solo se toca el DOM de la que cambia.
 */
export function pintarAvisosEnLasTarjetas(contenedor) {
  if (!contenedor) {
    return;
  }

  const avisos = avisosConLoQueSeVe(contenedor);

  contenedor.querySelectorAll(".assessment-card[data-id]").forEach((tarjeta) => {
    const franja = tarjeta.querySelector(".avisos-de-coherencia");

    if (!franja) {
      return;
    }

    const deEsta = avisosParaLaTarjeta(avisos.get(tarjeta.dataset.id));
    const html = deEsta.map(avisoHtml).join("");

    if (franja.dataset.pintado === html) {
      return;
    }

    franja.dataset.pintado = html;
    franja.hidden = !deEsta.length;
    franja.querySelector("ul").innerHTML = html;
  });
}


/**
 * Cuantas subcapacidades de una lista tienen algo que revisar, y cuantos
 * avisos son. Lo usan el menu y el aviso del acta.
 */
export function contarAvisosDeCoherencia(items = getVisibleItems()) {
  const avisos = avisosDelDominio(state.items);
  const conAvisos = items.filter((item) => avisos.has(item.id));

  return {
    subcapacidades: conAvisos.length,
    avisos: conAvisos.reduce((total, item) => total + avisos.get(item.id).length, 0),
  };
}


/* -------------------------------------------- la lista de antes del acta -- */


let alElegirSubcapacidad = null;
let disparador = null;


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
  return document.getElementById("coherenciaModal");
}


/**
 * `alElegir(domainId, itemId)` lleva a la tarjeta. Lo inyecta app.js, que es
 * quien cambia de vista: importarlo de alli cerraria un ciclo.
 */
export function setupListaDeCoherencia({ alElegir }) {
  const elemento = modal();

  if (!elemento) {
    return;
  }

  alElegirSubcapacidad = alElegir;

  elemento.querySelector("[data-cerrar]")?.addEventListener("click", cerrarListaDeCoherencia);

  elemento.addEventListener("click", (event) => {
    if (event.target === elemento) {
      cerrarListaDeCoherencia();
      return;
    }

    const ir = event.target.closest("[data-ir-a]");

    if (ir) {
      const domainId = state.activeDomainId;
      const itemId = ir.dataset.irA;

      cerrarListaDeCoherencia({ devolverFoco: false });
      alElegirSubcapacidad?.(domainId, itemId);
    }
  });

  elemento.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      cerrarListaDeCoherencia();
      return;
    }

    if (event.key === "Tab") {
      atraparFoco(event, elemento);
    }
  });
}


/**
 * La lista: lo que dejan los filtros, como el acta, agrupado por capacidad y
 * en el orden del dominio. Cada fila lleva a su tarjeta.
 */
export function abrirListaDeCoherencia({ items = getVisibleItems() } = {}) {
  const elemento = modal();

  if (!elemento) {
    return;
  }

  disparador = quienLoAbrio();

  const avisos = avisosDelDominio(state.items);
  const conAvisos = items.filter((item) => avisos.has(item.id));
  const dominio = DOMAINS[state.activeDomainId]?.label || "este dominio";
  const total = conAvisos.reduce((suma, item) => suma + avisos.get(item.id).length, 0);
  const filtrado = items.length < state.items.length;

  elemento.querySelector("#coherenciaTitulo").textContent = `Antes de enviar el acta de ${dominio}`;

  elemento.querySelector("[data-coherencia-resumen]").textContent = conAvisos.length
    ? `${conAvisos.length === 1 ? "Una subcapacidad tiene" : `${conAvisos.length} subcapacidades tienen`} `
      + `algo que revisar${total > conAvisos.length ? ` (${total} avisos)` : ""}`
      + `${filtrado ? `, de las ${items.length} que dejan los filtros` : ""}. `
      + "Son reglas fijas, no saben lo que se dijo en la sala: si la combinación es la realidad del cliente, "
      + "basta con que la nota del taller lo explique."
    : `Nada que revisar${filtrado ? " en lo que dejan los filtros" : ""}: ninguna puntuación se sale de las reglas.`;

  const grupos = new Map();

  conAvisos.forEach((item) => {
    if (!grupos.has(item.capacidad)) {
      grupos.set(item.capacidad, []);
    }

    grupos.get(item.capacidad).push(item);
  });

  elemento.querySelector("[data-coherencia-lista]").innerHTML = [...grupos]
    .map(([capacidad, deEsta]) => `
      <section class="coherencia-grupo">
        <h3>${escapeHtml(capacidad)}</h3>
        <ul class="coherencia-filas">
          ${deEsta.map((item) => `
            <li class="coherencia-fila">
              <div>
                <p class="coherencia-nombre">${escapeHtml(item.subcapacidad)}</p>
                <ul class="coherencia-avisos">${avisos.get(item.id).map(avisoHtml).join("")}</ul>
              </div>
              <button class="secondary-button" type="button" data-ir-a="${escapeAttr(item.id)}">
                Ir a la tarjeta<span class="solo-lectores"> de ${escapeHtml(item.subcapacidad)}</span>
              </button>
            </li>
          `).join("")}
        </ul>
      </section>
    `)
    .join("");

  elemento.hidden = false;
  updateModalOpenState();
  elemento.querySelector("[data-cerrar]")?.focus();
}


export function cerrarListaDeCoherencia({ devolverFoco = true } = {}) {
  const elemento = modal();

  if (!elemento || elemento.hidden) {
    return;
  }

  elemento.hidden = true;
  updateModalOpenState();

  if (devolverFoco && disparador?.isConnected) {
    disparador.focus();
  }

  disparador = null;
}
