/**
 * Pruebas de Anexo3_Automatizacion_v4.gs (herramientas del libro del Anexo 3).
 *
 *   node tests/anexo3automatizacion.test.js
 */
const fs = require("fs"), os = require("os"), path = require("path");
const FUENTE = path.join(__dirname, "..", "apps-script", "Anexo3_Automatizacion_v4.gs");
const destino = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "a3auto-")), "m.js");
fs.writeFileSync(destino, `var SpreadsheetApp = { openById: function () { return { getSheetByName: function () { return globalThis.__anexo1; } }; } };
` +
  fs.readFileSync(FUENTE, "utf8") + `
module.exports = { codigoBaseA3Auto_, separarCodigoA3Auto_, esProductoDeA3Auto_,
  productosDeProcesoA3Auto_, estructuraSubprocesosA3Auto_, procesoDeFilaA3Auto_,
  sufijoFacultadA3Auto_, repararSufijosTextoA3Auto_, actualizarProductosFinalesCore_ };`);
const M = require(destino);

let total = 0, fallas = 0;
function chequear(d, c) { total++; if (!c) { fallas++; console.log("  ✗ " + d); } }
function bloque(t, fn) { console.log("\n" + t); const a = fallas; fn();
  console.log(a === fallas ? "  todo correcto" : "  " + (fallas - a) + " fallas"); }

// Columnas B y C del Anexo 1: un subproceso sin nivel 2 y otro con nivel 2.
const VIEJO = [
  ["PM.01_F02 GESTIÓN DE LA FORMACIÓN ACADÉMICA", ""],
  ["PM.01.01_F02 GESTIÓN CURRICULAR Y NORMATIVA", ""],
  ["PM.01.01.01_F02 DISEÑO Y ACTUALIZACIÓN CURRICULAR", ""],
  ["PM.01.01.01.01_F02 PLAN CURRICULAR DE PREGRADO", "Final / Salida"],
  ["PM.01.01.01.02_F02 PLAN CURRICULAR DE MAESTRÍA", "Final / Salida"],
  ["PM.01.01.01.03_F02 ACTA DE REVISIÓN", "Parcial / Registro"],
  ["PM.01.01.02_F02 REGULACIÓN ACADÉMICA", ""],
  ["PM.01.01.02.01_F02 REGLAMENTO INTERNO", "Final / Salida"],
  ["PM.02_F02 GESTIÓN DE LA INVESTIGACIÓN", ""],
  ["PM.02.01_F02 FOMENTO Y DESARROLLO DE GRUPOS", ""],
  ["PM.02.01.01_F02 SERVICIO DE ASISTENCIA TÉCNICA", "Final / Salida"],
  ["PM.02.01.02_F02 PROGRAMA DE CAPACITACIÓN", "Final / Salida"],
  ["PM.02.05_F02 PRODUCTO COLGADO DEL NIVEL 0", "Final / Salida"],
  ["PM.02.01.04_F02 PRODUCTO AÚN SIN TIPO", "Por llenar"]
];
const NUEVO = VIEJO.map(function (f) {
  const m = f[0].match(/^((?:PM)(?:\.\d{2})+)\.(\d{2})_F02 (.*)$/);
  if (!f[1] || !m) return f;
  return [m[1] + "_F02-P" + m[2] + " " + m[3], f[1]];
});

bloque("Utilidades de código", function () {
  chequear("base sin sufijo", M.codigoBaseA3Auto_("PM.01.01_F02 GESTIÓN") === "PM.01.01");
  const s = M.separarCodigoA3Auto_("PM.01.01_F02-P03 PLAN OPERATIVO");
  chequear("separa código -P y nombre", s.code === "PM.01.01_F02-P03" && s.name === "PLAN OPERATIVO");
  chequear("producto formato anterior", M.esProductoDeA3Auto_("PM.02.01.01_F02 X", "PM.02.01"));
  chequear("producto formato -P", M.esProductoDeA3Auto_("PM.02.01_F02-P01 X", "PM.02.01"));
  chequear("un nieto no es producto directo", !M.esProductoDeA3Auto_("PM.01.01.01.01_F02 X", "PM.01.01"));
  chequear("PM.02.01 no arrastra a PM.02.010", !M.esProductoDeA3Auto_("PM.02.010.01_F02 X", "PM.02.01"));
});

[["formato anterior", VIEJO], ["formato -P##", NUEVO]].forEach(function (caso) {
  const datos = caso[1];
  bloque("Estructura de subprocesos — " + caso[0], function () {
    const pm01 = M.estructuraSubprocesosA3Auto_("PM.01", datos);
    chequear("PM.01.01 tiene dos niveles 2 → dos bloques", pm01.length === 2);
    chequear("F lleva el nivel 1 con su nombre",
      pm01[0].f === "PM.01.01_F02 GESTIÓN CURRICULAR Y NORMATIVA" && pm01[1].f === pm01[0].f);
    chequear("G lleva cada nivel 2 con su nombre",
      pm01[0].g === "PM.01.01.01_F02 DISEÑO Y ACTUALIZACIÓN CURRICULAR" &&
      pm01[1].g === "PM.01.01.02_F02 REGULACIÓN ACADÉMICA");
    chequear("los productos son los del nivel 2", pm01[0].proceso === "PM.01.01.01");

    const pm02 = M.estructuraSubprocesosA3Auto_("PM.02", datos);
    chequear("PM.02.01 sin nivel 2 → código en F y nombre en G",
      pm02.length === 1 && pm02[0].f === "PM.02.01_F02" &&
      pm02[0].g === "FOMENTO Y DESARROLLO DE GRUPOS" && pm02[0].proceso === "PM.02.01");
    chequear("un producto colgado del nivel 0 no se importa como subproceso",
      pm02.every(function (e) { return e.f.indexOf("PM.02.05") === -1; }));

    const fin = M.productosDeProcesoA3Auto_("PM.01.01.01", datos, "FINAL");
    chequear("solo los finales del nivel 2", fin.length === 2 &&
      fin[1].name === "PLAN CURRICULAR DE MAESTRÍA");
    chequear("un producto sin tipo no se vuelve subproceso ni nivel 2",
      pm02.length === 1);
    chequear("los productos de PM.02.01",
      M.productosDeProcesoA3Auto_("PM.02.01", datos, "FINAL").length === 2);
  });
});

bloque("De qué columna sale el proceso de cada fila", function () {
  chequear("nivel 2 en G manda",
    M.procesoDeFilaA3Auto_("PM.01.01_F02 GESTIÓN", "PM.01.01.01_F02 DISEÑO").codigo === "PM.01.01.01");
  chequear("sin nivel 2, F",
    M.procesoDeFilaA3Auto_("PM.02.01_F02", "FOMENTO").codigo === "PM.02.01");
  chequear("fila de un bloque de nivel 2 con F combinada (vacía)",
    M.procesoDeFilaA3Auto_("", "PM.01.01.02_F02 REGULACIÓN").codigo === "PM.01.01.02");
  chequear("fila sin códigos", M.procesoDeFilaA3Auto_("", "") === null);
});

bloque("v3 — sufijo de facultad y reparación de __13", function () {
  chequear("manda el nombre de la pestaña aunque J5 esté mal",
    M.sufijoFacultadA3Auto_("F13_FCF", "PE.01_13") === "F13");
  chequear("formato antiguo de pestaña", M.sufijoFacultadA3Auto_("13. FCF", "") === "F13");
  chequear("sin pestaña válida, del código", M.sufijoFacultadA3Auto_("Otra", "PE.01_13") === "F13");
  chequear("sin nada, F00", M.sufijoFacultadA3Auto_("Otra", "") === "F00");

  chequear("PR.01__13 → PR.01_F13", M.repararSufijosTextoA3Auto_("PR.01__13", "F13") === "PR.01_F13");
  chequear("código de ficha PE.01_13 → PE.01_F13",
    M.repararSufijosTextoA3Auto_("PE.01_13", "F13") === "PE.01_F13");
  chequear("varios códigos en la misma celda",
    M.repararSufijosTextoA3Auto_("BE.01__13\n\nBE.02__13", "F13") === "BE.01_F13\n\nBE.02_F13");
  chequear("un código correcto no cambia",
    M.repararSufijosTextoA3Auto_("EN.07_F13 MALLA", "F13") === "EN.07_F13 MALLA");
  chequear("el -P## de un producto no se toca",
    M.repararSufijosTextoA3Auto_("PE.01.01_F13-P13 X", "F13") === "PE.01.01_F13-P13 X");
  chequear("no pisa el código de otra facultad",
    M.repararSufijosTextoA3Auto_("PR.01_F02", "F13") === "PR.01_F02");
  chequear("FM: _1 no confunde _10",
    M.repararSufijosTextoA3Auto_("PR.01_10", "F01") === "PR.01_10" &&
    M.repararSufijosTextoA3Auto_("PM.03_01", "F01") === "PM.03_F01");
});

bloque("v4 — productos por bloque de nivel 2", function () {
  chequear("un -P de un nieto no es producto del abuelo",
    !M.esProductoDeA3Auto_("PM.01.01.01_F02-P01 PLAN", "PM.01.01"));
  chequear("pero sí de su padre", M.esProductoDeA3Auto_("PM.01.01.01_F02-P01 PLAN", "PM.01.01.01"));

  // La ficha tal como quedó en FDCP: F y H combinadas sobre los tres niveles 2.
  const { crearHoja } = require("./apoyo/hoja_mock.js");
  const valores = {
    87: { 6: "PM.01.01_F02 GESTIÓN CURRICULAR", 7: "PM.01.01.01_F02 DISEÑO",
          8: "VIEJO-1\n\nVIEJO-2\n\nVIEJO-3", 9: "x" },
    89: { 7: "PM.01.01.02_F02 SÍLABOS" },
    92: { 7: "PM.01.01.03_F02 NORMATIVA" }
  };
  const hoja = crearHoja(valores, [[87, 6, 94, 6], [87, 8, 94, 8], [87, 9, 94, 9],
                                   [87, 7, 88, 7], [89, 7, 91, 7], [92, 7, 94, 7]]);
  const a1 = [
    ["PM.01.01.01_F02-P01 PLAN CURRICULAR DE PREGRADO", "Final / Salida"],
    ["PM.01.01.01_F02-P02 PLAN CURRICULAR DE MAESTRÍA", "Final / Salida"],
    ["PM.01.01.02_F02-P01 SÍLABO DE PREGRADO", "Final / Salida"]
  ];
  globalThis.__anexo1 = { getLastRow: function () { return a1.length; },
    getRange: function () { return { getValues: function () { return a1; } }; } };
  const sin = [];
  const n = M.actualizarProductosFinalesCore_(hoja, sin);
  const mergeH = function (fila) {
    return hoja.__merges.filter(function (m) { return m[1] === 8 && fila >= m[0] && fila <= m[2]; })[0];
  };
  chequear("se llenan los dos bloques con productos", n === 2);
  chequear("bloque 1: solo sus productos, H combinada en 87–88",
    hoja.__val(87, 8) === "PM.01.01.01_F02-P01\n\nPM.01.01.01_F02-P02" &&
    mergeH(87)[0] === 87 && mergeH(87)[2] === 88);
  chequear("bloque 2: su producto, H combinada en 89–91",
    hoja.__val(89, 8) === "PM.01.01.02_F02-P01" && mergeH(89)[2] === 91);
  chequear("bloque 3 sin productos: se avisa", sin.length === 1 && /PM\.01\.01\.03/.test(sin[0]));
  chequear("y su H queda combinada solo en 92–94", mergeH(92)[0] === 92 && mergeH(92)[2] === 94);
  chequear("F sigue combinada sobre los tres bloques",
    hoja.__merges.some(function (m) { return m[1] === 6 && m[0] === 87 && m[2] === 94; }));
});

console.log("\n" + total + " comprobaciones, " + fallas + " fallas.");
process.exit(fallas ? 1 : 0);
