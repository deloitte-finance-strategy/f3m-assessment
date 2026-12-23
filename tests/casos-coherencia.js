/**
 * Pruebas de core/coherencia.js: los avisos de puntuacion que se ven sin IA.
 *
 * Un aviso de mas se aprende a ignorar, y uno de menos deja pasar al acta un 5
 * que nadie sabe explicar. Por eso se prueban los dos lados de cada umbral.
 */

import {
  TIPOS_DE_LA_TARJETA,
  UMBRALES_DE_COHERENCIA,
  avisosDeCoherencia,
  avisosDelDominio,
  avisosParaLaTarjeta,
  enumerar,
} from "../core/coherencia.js?v=41";


const sub = (id, capacidad, procesos, tecnologia, organizacion, comentario = "con nota") => ({
  id,
  capacidad,
  subcapacidad: `${id} nombre`,
  scores: { procesos, tecnologia, organizacion },
  comentario,
});

const tipos = (avisos) => avisos.map((aviso) => aviso.tipo).join(",");


export const casos = [
  {
    grupo: "Coherencia de las puntuaciones",
    nombre: "sin nada puntuado no hay avisos, y bien puntuada tampoco",
    ejecutar: (t) => {
      t.igual(avisosDeCoherencia(sub("a", "C", null, null, null, "")).length, 0, "pendiente");
      t.igual(avisosDeCoherencia(sub("a", "C", 3, 3, 2)).length, 0, "palancas cercanas y con nota");
      t.igual(avisosDeCoherencia({ id: "x", capacidad: "C" }).length, 0, "sin scores");
    },
  },
  {
    grupo: "Coherencia de las puntuaciones",
    nombre: "palancas separadas: desde 3 niveles, con la más alta y la más baja",
    ejecutar: (t) => {
      const avisos = avisosDeCoherencia(sub("a", "C", 2, 2, 5));

      t.igual(tipos(avisos), "palancas-separadas", "5 y 2");
      t.igual(
        avisos[0].detalle,
        "Organización 5 y Procesos 2: 3 niveles de diferencia en la misma subcapacidad.",
        "a igualdad, la primera en el orden de siempre",
      );
      t.igual(tipos(avisosDeCoherencia(sub("a", "C", 2, 3, 4))), "", "a 2 niveles no avisa");
      t.igual(tipos(avisosDeCoherencia(sub("a", "C", 1, null, 4))), "palancas-separadas,a-medias", "también con dos palancas");
    },
  },
  {
    grupo: "Coherencia de las puntuaciones",
    nombre: "Tecnología sobre Procesos: desde 2, y sin repetir el aviso de palancas separadas",
    ejecutar: (t) => {
      t.igual(tipos(avisosDeCoherencia(sub("a", "C", 1, 3, 2))), "tecnologia-sobre-procesos", "3 sobre 1");
      t.igual(tipos(avisosDeCoherencia(sub("a", "C", 2, 3, 2))), "", "3 sobre 2 no");
      t.igual(tipos(avisosDeCoherencia(sub("a", "C", 3, 1, 3))), "", "Procesos por encima no es esto");
      t.igual(
        tipos(avisosDeCoherencia(sub("a", "C", 1, 4, 2))),
        "tecnologia-sobre-procesos",
        "4 con 1 es una sola cosa, no dos",
      );
      t.igual(
        tipos(avisosDeCoherencia(sub("a", "C", 1, 3, 5))),
        "tecnologia-sobre-procesos,palancas-separadas",
        "si la distancia mayor es otra, salen los dos",
      );
      t.igual(
        avisosDeCoherencia(sub("a", "C", 1, 4, 2))[0].detalle,
        "Tecnología 4 con Procesos 1: puede ser automatizar un proceso que aún no está definido.",
        "el detalle",
      );
    },
  },
  {
    grupo: "Coherencia de las puntuaciones",
    nombre: "desentona con su capacidad: a 2 de la media de sus hermanas, con al menos dos puntuadas",
    ejecutar: (t) => {
      const items = [
        sub("a", "Presupuestos", 5, 5, 5),
        sub("b", "Presupuestos", 4, 4, 3),
        sub("c", "Presupuestos", 3, 4, 3),
        sub("d", "Presupuestos", null, null, null, ""),
        sub("e", "Otra", 1, 1, 1),
      ];
      const avisos = avisosDelDominio(items);

      t.igual(tipos(avisos.get("a") || []), "", "5 frente a 3,5 no llega");

      items[1].scores = { procesos: 2, tecnologia: 2, organizacion: 3 };
      items[2].scores = { procesos: 3, tecnologia: 3, organizacion: 2 };

      const ahora = avisosDelDominio(items);

      t.igual(tipos(ahora.get("a")), "desentona-con-su-capacidad", "5 frente a 2,5");
      t.igual(
        ahora.get("a")[0].detalle,
        "Su score medio es 5,00 y el de las otras 2 de «Presupuestos», 2,50.",
        "el detalle dice cuántas y la media",
      );
      t.igual(ahora.has("d"), false, "la pendiente no cuenta ni se avisa");
      t.igual(ahora.has("e"), false, "las de otra capacidad no son hermanas");

      const conUna = avisosDelDominio([sub("a", "X", 5, 5, 5), sub("b", "X", 1, 1, 1)]);

      t.igual(conUna.size, 0, "con una sola hermana puntuada no hay con qué comparar");
    },
  },
  {
    grupo: "Coherencia de las puntuaciones",
    nombre: "un 4 o un 5 sin notas del taller",
    ejecutar: (t) => {
      const uno = avisosDeCoherencia(sub("a", "C", 4, 3, 3, ""));

      t.igual(tipos(uno), "alto-sin-nota", "un 4 sin nota");
      t.igual(uno[0].titulo, "Un 4 sin notas del taller", "el titular");
      t.igual(
        uno[0].detalle,
        "Procesos 4: apunta en las notas qué lo respalda antes de enviar el acta.",
        "el detalle",
      );

      const dos = avisosDeCoherencia(sub("a", "C", 4, 3, 5, "   "));

      t.igual(dos[0].titulo, "Puntuaciones altas sin notas del taller", "dos palancas altas, y espacios no son nota");
      t.igual(dos[0].detalle.startsWith("Procesos 4 y Organización 5:"), true, "las nombra");
      t.igual(tipos(avisosDeCoherencia(sub("a", "C", 4, 4, 4, "Hay un ERP"))), "", "con nota, nada");
      t.igual(tipos(avisosDeCoherencia(sub("a", "C", 3, 3, 3, ""))), "", "un 3 no pide nota");
    },
  },
  {
    grupo: "Coherencia de las puntuaciones",
    nombre: "a medias: sale en la lista, no en la tarjeta",
    ejecutar: (t) => {
      const avisos = avisosDeCoherencia(sub("a", "C", 3, null, null));

      t.igual(tipos(avisos), "a-medias", "una de tres");
      t.igual(avisos[0].detalle, "Faltan Tecnología y Organización.", "dice cuáles");
      t.igual(avisosDeCoherencia(sub("a", "C", 3, 3, null))[0].detalle, "Falta Organización.", "en singular");
      t.igual(avisosParaLaTarjeta(avisos).length, 0, "la tarjeta no lo enseña");
      t.igual(TIPOS_DE_LA_TARJETA.includes("a-medias"), false, "ni está en su lista");
    },
  },
  {
    grupo: "Coherencia de las puntuaciones",
    nombre: "van en el orden de gravedad y los umbrales se pueden cambiar",
    ejecutar: (t) => {
      t.igual(
        tipos(avisosDeCoherencia(sub("a", "C", 1, 5, null, ""))),
        "tecnologia-sobre-procesos,alto-sin-nota,a-medias",
        "lo que más cuesta explicar, primero",
      );
      t.igual(
        tipos(avisosDeCoherencia(sub("a", "C", 2, 2, 4), [], { ...UMBRALES_DE_COHERENCIA, palancasSeparadas: 2 })),
        "palancas-separadas",
        "con otro umbral",
      );
      t.igual(enumerar(["A"]), "A", "uno");
      t.igual(enumerar(["A", "B", "C"]), "A, B y C", "tres");
    },
  },
];
