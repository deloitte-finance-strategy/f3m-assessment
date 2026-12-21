/**
 * El ejecutor de los casos. Sin librerias y sin dependencias.
 *
 * Un caso es { grupo, nombre, ejecutar(t) }, y `t.igual(obtenido, esperado,
 * detalle)` es la unica comprobacion que hace falta: todo lo que se prueba aqui
 * son valores simples.
 */

import { casos as casosDeCalculo } from "./casos-calculo.js?v=41";
import { casos as casosDeEscenario } from "./casos-escenario.js?v=41";
import { casos as casosDeReglas } from "./casos-reglas.js?v=41";
import { casos as casosDePresentacion } from "./casos-presentacion.js?v=41";
import { casos as casosDeGraficos } from "./casos-graficos.js?v=41";
import { casos as casosDeObjetivos } from "./casos-objetivos.js?v=41";
import { casos as casosDeCoincidencias } from "./casos-coincidencias.js?v=41";
import { casos as casosDeExportacion } from "./casos-exportacion.js?v=41";
import { casos as casosDeXlsx } from "./casos-xlsx.js?v=41";
import { casos as casosDeInforme } from "./casos-informe.js?v=41";
import { casos as casosDeBiblioteca } from "./casos-biblioteca.js?v=41";
import { casos as casosDeBusqueda } from "./casos-busqueda.js?v=41";
import { casos as casosDePreparacion } from "./casos-preparacion.js?v=41";
import { casos as casosDeActa } from "./casos-acta.js?v=41";
import { casos as casosDeResumen } from "./casos-resumen.js?v=41";
import { casos as casosDeCoherencia } from "./casos-coherencia.js?v=41";
import { casos as casosDePropuesta } from "./casos-propuesta.js?v=41";


/** Todos los casos, en el orden en que se quieren leer. */
export const casos = [
  ...casosDeCalculo,
  ...casosDeObjetivos,
  ...casosDeCoincidencias,
  ...casosDeEscenario,
  ...casosDeReglas,
  ...casosDePresentacion,
  ...casosDeExportacion,
  ...casosDeXlsx,
  ...casosDeGraficos,
  ...casosDeInforme,
  ...casosDePreparacion,
  ...casosDeActa,
  ...casosDeResumen,
  ...casosDeCoherencia,
  ...casosDePropuesta,
  ...casosDeBiblioteca,
  ...casosDeBusqueda,
];


export function ejecutarCasos(aEjecutar = casos) {
  const fallos = [];
  let comprobaciones = 0;

  aEjecutar.forEach((caso) => {
    const t = {
      igual(obtenido, esperado, detalle = "") {
        comprobaciones += 1;

        // Object.is distingue null de undefined y no confunde 0 con -0, que es
        // justo lo que hace falta con scores sin puntuar.
        if (!Object.is(obtenido, esperado)) {
          fallos.push({
            grupo: caso.grupo,
            nombre: caso.nombre,
            detalle,
            esperado,
            obtenido,
          });
        }
      },
    };

    try {
      caso.ejecutar(t);
    } catch (error) {
      fallos.push({
        grupo: caso.grupo,
        nombre: caso.nombre,
        detalle: "excepcion",
        esperado: "sin excepciones",
        obtenido: String(error && error.message ? error.message : error),
      });
    }
  });

  return { casos: aEjecutar.length, comprobaciones, fallos };
}
