#!/usr/bin/env node
// Generador de datos SINTÉTICOS para la demo de "afda · dona".
// - Reproducible: misma semilla → mismos datos (node data/demo/generar-datos.mjs).
// - Sin dependencias: solo Node.js (>= 20).
// - Todos los datos son inventados. Los NIF tienen formato y letra de control válidos,
//   pero se generan al azar y no están vinculados a ninguna persona ni empresa.
// - Nombres y apellidos: combinaciones aleatorias de nombres y apellidos frecuentes en España
//   (tomando como referencia las listas públicas de frecuencia del INE) y otros habituales en Aragón.
// - Municipios y códigos postales: reales (datos públicos), para que funcione el código de
//   provincia del modelo 182. Calles y números: inventados.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEMILLA = 20261215;
const FECHA_CORTE = '2026-12-14'; // última fecha con donaciones (ningún dato futuro)
const EJERCICIOS = [2022, 2023, 2024, 2025, 2026];
const OUT = dirname(fileURLToPath(import.meta.url));

// ───────────────────────── Aleatoriedad reproducible ─────────────────────────
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEMILLA);
const entre = (min, max) => Math.floor(rnd() * (max - min + 1)) + min;
const elegir = (arr) => arr[Math.floor(rnd() * arr.length)];
const prob = (p) => rnd() < p;
const elegirPonderado = (pares) => {
  const total = pares.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * total;
  for (const [v, w] of pares) { if ((r -= w) < 0) return v; }
  return pares.at(-1)[0];
};
const pad = (n, l = 2) => String(n).padStart(l, '0');
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const diasMes = (y, m) => new Date(y, m, 0).getDate();

// ───────────────────────────── NIF / NIE / CIF ─────────────────────────────
const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const usados = new Set();
function unico(fn) { let v; do { v = fn(); } while (usados.has(v)); usados.add(v); return v; }
const dni = () => unico(() => { const n = entre(10_000_000, 79_999_999); return `${n}${LETRAS_DNI[n % 23]}`; });
const nie = () => unico(() => {
  const p = elegir(['X', 'Y']); const n = entre(1_000_000, 9_999_999);
  const num = Number(`${{ X: 0, Y: 1, Z: 2 }[p]}${n}`);
  return `${p}${pad(n, 7)}${LETRAS_DNI[num % 23]}`;
});
function controlCif(d7) {
  let suma = 0;
  [...d7].forEach((c, i) => {
    const d = Number(c);
    if (i % 2 === 0) { const x = d * 2; suma += Math.floor(x / 10) + (x % 10); } else suma += d;
  });
  return (10 - (suma % 10)) % 10;
}
const cif = (letra) => unico(() => { const d7 = pad(entre(0, 9_999_999), 7); return `${letra}${d7}${controlCif(d7)}`; });

// Validador (el mismo algoritmo que usará domain/nif.js) para autocomprobación.
export function nifValido(nif) {
  if (/^\d{8}[A-Z]$/.test(nif)) return LETRAS_DNI[Number(nif.slice(0, 8)) % 23] === nif[8];
  if (/^[XYZ]\d{7}[A-Z]$/.test(nif)) {
    const n = Number(`${{ X: 0, Y: 1, Z: 2 }[nif[0]]}${nif.slice(1, 8)}`);
    return LETRAS_DNI[n % 23] === nif[8];
  }
  if (/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(nif)) {
    const c = controlCif(nif.slice(1, 8));
    return nif[8] === String(c) || nif[8] === 'JABCDEFGHI'[c];
  }
  return false;
}

// ─────────────────────────────── Catálogos ───────────────────────────────
const NOMBRES_M = ['María', 'Carmen', 'Ana', 'Laura', 'Lucía', 'Isabel', 'Pilar', 'Marta', 'Cristina', 'Elena',
  'Raquel', 'Sara', 'Paula', 'Beatriz', 'Silvia', 'Nuria', 'Rosa', 'Teresa', 'Alba', 'Irene', 'Andrea', 'Inés',
  'Natalia', 'Patricia', 'Eva', 'Sonia', 'Begoña', 'Mercedes', 'Julia', 'Lorena', 'Noelia', 'Ainhoa', 'Montse',
  'María José', 'Ana Belén', 'María Pilar', 'Fátima', 'Andreea', 'Yesenia', 'Mei', 'Amina', 'Ioana'];
const NOMBRES_H = ['Antonio', 'José', 'Manuel', 'Javier', 'Carlos', 'David', 'Daniel', 'Jorge', 'Pablo', 'Sergio',
  'Alberto', 'Luis', 'Miguel', 'Fernando', 'Raúl', 'Adrián', 'Álvaro', 'Iván', 'Rubén', 'Diego', 'Óscar',
  'Alejandro', 'Hugo', 'Marcos', 'Víctor', 'Ignacio', 'Mario', 'Héctor', 'Jaime', 'Pedro', 'Joaquín', 'Ángel',
  'José Luis', 'Juan Carlos', 'Francisco Javier', 'Mohamed', 'Ionuț', 'Wei', 'Yeray', 'Unai'];
const APELLIDOS = ['García', 'Martínez', 'López', 'Sánchez', 'Pérez', 'Gómez', 'Martín', 'Jiménez', 'Ruiz',
  'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Navarro', 'Torres', 'Gil', 'Serrano', 'Blasco',
  'Gracia', 'Royo', 'Lacasa', 'Lasierra', 'Lanuza', 'Sanz', 'Pardo', 'Lafuente', 'Lázaro', 'Lahoz', 'Artigas',
  'Aznar', 'Bielsa', 'Cebrián', 'Escartín', 'Labarta', 'Marín', 'Pueyo', 'Sancho', 'Tena', 'Urrea', 'Villanueva',
  'Ibáñez', 'Castillo', 'Ortega', 'Rubio', 'Molina', 'Delgado', 'Morales', 'Ortiz', 'Bernad', 'Gimeno', 'Usón',
  'Casaus', 'Lorente', 'Ramos', 'Vicente', 'Herrero', 'Iglesias', 'Cortés'];
const VIAS = ['Calle', 'Calle', 'Calle', 'Avenida', 'Paseo', 'Plaza', 'Camino'];
const NOMBRES_VIA = ['de los Almendros', 'del Cierzo', 'de la Huerta', 'Mayor', 'del Moncayo', 'de las Eras',
  'del Pilar', 'de la Ribera', 'de los Olivos', 'del Sol', 'de la Fuente', 'de San Miguel', 'del Ebro',
  'de las Acacias', 'del Molino', 'de la Paz', 'de los Tilos', 'del Gállego', 'de la Estación', 'del Carmen',
  'de Goya', 'de los Pinos', 'de la Libertad', 'del Huerva', 'de las Moreras'];
// [municipio, provincia, [cp...], peso]
const MUNICIPIOS = [
  ['Zaragoza', 'Zaragoza', ['50001', '50002', '50003', '50004', '50005', '50006', '50007', '50008', '50009', '50010', '50011', '50012', '50013', '50014', '50015', '50017', '50018'], 48],
  ['Utebo', 'Zaragoza', ['50180'], 3], ['Cuarte de Huerva', 'Zaragoza', ['50410'], 3], ['Zuera', 'Zaragoza', ['50800'], 1],
  ['Calatayud', 'Zaragoza', ['50300'], 2], ['Ejea de los Caballeros', 'Zaragoza', ['50600'], 2], ['Tarazona', 'Zaragoza', ['50500'], 1],
  ['Caspe', 'Zaragoza', ['50700'], 1], ['Alagón', 'Zaragoza', ['50630'], 1], ['María de Huerva', 'Zaragoza', ['50430'], 2],
  ['Villanueva de Gállego', 'Zaragoza', ['50830'], 1], ['La Muela', 'Zaragoza', ['50196'], 1],
  ['Huesca', 'Huesca', ['22001', '22002', '22003', '22004', '22005'], 5], ['Jaca', 'Huesca', ['22700'], 1],
  ['Monzón', 'Huesca', ['22400'], 1], ['Barbastro', 'Huesca', ['22300'], 1], ['Fraga', 'Huesca', ['22520'], 1],
  ['Teruel', 'Teruel', ['44001', '44002', '44003'], 2], ['Alcañiz', 'Teruel', ['44600'], 1], ['Andorra', 'Teruel', ['44500'], 1],
  ['Madrid', 'Madrid', ['28004', '28010', '28015', '28029', '28045'], 3], ['Barcelona', 'Barcelona', ['08011', '08014', '08025', '08036'], 2],
  ['Pamplona', 'Navarra', ['31002', '31008', '31011'], 1], ['Valencia', 'Valencia', ['46004', '46010', '46022'], 1],
  ['Logroño', 'La Rioja', ['26002', '26005'], 1], ['Lleida', 'Lleida', ['25001', '25006'], 1],
];
const EMPRESAS = [
  ['Talleres Moncayo Norte SL', 'B'], ['Hortalizas del Huerva SL', 'B'],
  ['Farmacia Delicias Ficticia SL', 'B'], ['Construcciones Ribera Alta SA', 'A'], ['Panadería Las Eras SL', 'B'],
  ['Asesoría Lanuza y Asociados SL', 'B'], ['Clínica Dental Sonrisa Ficticia SL', 'B'],
  ['Fundación Ejemplo Bienestar Aragón', 'G'], ['Asociación Vecinal Barrio Ficticio', 'G'], ['Cooperativa Agraria Valle Inventado', 'F'],
  ['Librería El Rincón Imaginario SL', 'B'], ['Gestoría Pirineo Ficticia SL', 'B'], ['Seguros Ficticios del Ebro SA', 'A'],
];
const QUITAR_TILDES = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z ]/g, '');

function domicilio() {
  const [municipio, provincia, cps] = elegirPonderado(MUNICIPIOS.map((m) => [m, m[3]]));
  const num = entre(1, 140);
  const piso = prob(0.7) ? `, ${entre(1, 9)}º ${elegir(['A', 'B', 'C', 'D', 'Izda.', 'Dcha.'])}` : '';
  return { domicilio: `${elegir(VIAS)} ${elegir(NOMBRES_VIA)}, ${num}${piso}`, cp: elegir(cps), municipio, provincia };
}

// ─────────────────────────────── Generación ───────────────────────────────
const donantes = [];
const periodicas = [];
const donaciones = [];
let idDonante = 0, idPeriodica = 0;

function privacidad(fechaAlta) {
  return fechaAlta < '2025-06-01' ? { privacidad_version: '1.0', privacidad_fecha: fechaAlta } : { privacidad_version: '1.1', privacidad_fecha: fechaAlta };
}

function nuevoDonanteFisico(extra = {}) {
  const mujer = prob(0.55);
  const nombre = elegir(mujer ? NOMBRES_M : NOMBRES_H);
  const apellidos = `${elegir(APELLIDOS)} ${elegir(APELLIDOS)}`;
  const nif = prob(0.08) ? nie() : dni();
  const email = prob(0.55) ? `${QUITAR_TILDES(nombre).toLowerCase().replace(/ /g, '')}.${QUITAR_TILDES(apellidos.split(' ')[0]).toLowerCase()}${entre(1, 99)}@example.com` : null;
  return { tipo: 'FISICA', nombre, apellidos, nif, ...domicilio(), email, ...extra };
}

function alta(d, fechaAlta) {
  const donante = { id: ++idDonante, ref: `DON-${pad(idDonante, 4)}`, ...d, ...privacidad(fechaAlta), activo: d.activo ?? 1, creado_en: fechaAlta };
  delete donante.perfil;
  donantes.push(donante);
  return donante;
}

function donar(donante, fecha, importeCent, formaPago, periodicaId = null) {
  if (fecha > FECHA_CORTE) return;
  donaciones.push({ donante_id: donante.id, fecha, importe_cent: importeCent, forma_pago: formaPago, periodica_id: periodicaId });
}

function fechaEstacional(y) {
  // Picos: Navidad / Giving Tuesday (dic), Día Mundial de la Salud Mental (10 oct), cuesta de enero, primavera.
  const m = elegirPonderado([[12, 22], [10, 12], [1, 7], [3, 6], [4, 6], [5, 7], [6, 6], [9, 7], [11, 9], [2, 5], [7, 3], [8, 2]]);
  const d = m === 10 && prob(0.5) ? entre(8, 12) : entre(1, diasMes(y, m));
  return iso(y, m, d);
}

const noAntesDe = (f, min) => (f < min ? min : f);
const IMPORTES_PUNTUALES = [1500, 2000, 2500, 3000, 3750, 4000, 5000, 6000, 7500, 10000, 12000, 15000, 20000, 25000, 30000];

// 1) Casos de demo diseñados a mano (resultados esperados en casos-demo.md)
const CASOS = [];
function caso(clave, descripcion, datos, porAnio, formaPago = 'TRANSFERENCIA', fechaAlta = '2022-03-14') {
  const d = alta(datos, fechaAlta);
  for (const [y, eur, fechas] of porAnio) {
    const lista = fechas ?? [fechaEstacional(y)];
    const parte = Math.round((eur * 100) / lista.length);
    lista.forEach((f) => donar(d, f, parte, formaPago));
  }
  CASOS.push({ clave, descripcion, donante: d });
  return d;
}
caso('recurrente-500', 'Recurrente que dona 500 € en 2026 (ejemplo del pitch).',
  { tipo: 'FISICA', nombre: 'Carmen', apellidos: 'Royo Lasierra', nif: dni(), ...domicilio(), email: 'carmen.royo@example.com' },
  [[2023, 300, ['2023-12-04']], [2024, 300, ['2024-12-03']], [2025, 400, ['2025-12-02']], [2026, 500, ['2026-12-01']]]);
caso('recurrente-cuotas', 'Socia con cuota mensual creciente: recurrente y certificado anual con 12 donaciones.',
  { tipo: 'FISICA', nombre: 'Laura', apellidos: 'Gil Lacasa', nif: dni(), ...domicilio(), email: 'laura.gil@example.com' },
  [[2023, 120, Array.from({ length: 12 }, (_, i) => iso(2023, i + 1, 5))], [2024, 150, Array.from({ length: 12 }, (_, i) => iso(2024, i + 1, 5))],
    [2025, 180, Array.from({ length: 12 }, (_, i) => iso(2025, i + 1, 5))], [2026, 300, Array.from({ length: 12 }, (_, i) => iso(2026, i + 1, 5))]], 'DOMICILIACION');
caso('casi-recurrente', 'Bajó su donación en 2025: en 2026 NO es recurrente (aviso E-15).',
  { tipo: 'FISICA', nombre: 'Sergio', apellidos: 'Pardo Escartín', nif: dni(), ...domicilio(), email: null },
  [[2024, 200, ['2024-10-10']], [2025, 150, ['2025-10-09']], [2026, 400, ['2026-10-10']]], 'BIZUM');
caso('hueco', 'Donó en 2024 y 2026 pero no en 2025: NO es recurrente.',
  { tipo: 'FISICA', nombre: 'Fátima', apellidos: 'Lahoz Ortega', nif: nie(), ...domicilio(), email: 'fatima.lahoz@example.com' },
  [[2024, 100, ['2024-05-20']], [2026, 100, ['2026-05-18']]]);
caso('nuevo-grande', 'Primer donativo en 2026 de 1.000 € (tramos 80 % + 40 %).',
  { tipo: 'FISICA', nombre: 'Javier', apellidos: 'Lanuza Bernad', nif: dni(), ...domicilio(), email: 'javier.lanuza@example.com' },
  [[2026, 1000, ['2026-03-27']]], 'TRANSFERENCIA', '2026-03-27');
caso('bajo-minimo', 'Donación de 10 € por Bizum: por debajo del mínimo de 15 € para el certificado.',
  { tipo: 'FISICA', nombre: 'Unai', apellidos: 'Sancho Pueyo', nif: dni(), ...domicilio(), email: null },
  [[2026, 10, ['2026-10-10']]], 'BIZUM', '2026-10-10');
caso('empresa-recurrente', 'Empresa recurrente: Impuesto sobre Sociedades al 50 %.',
  { tipo: 'JURIDICA', nombre: 'Logística Ebro Verde Demo SL', apellidos: null, nif: cif('B'), ...domicilio(), email: 'rsc@example.com' },
  [[2023, 1000, ['2023-12-15']], [2024, 1200, ['2024-12-13']], [2025, 1500, ['2025-12-12']], [2026, 1500, ['2026-12-11']]]);
caso('empresa-nueva', 'Empresa que dona por primera vez: Impuesto sobre Sociedades al 40 %.',
  { tipo: 'JURIDICA', nombre: 'Cierzo Digital Estudio Demo SL', apellidos: null, nif: cif('B'), ...domicilio(), email: 'admin@example.com' },
  [[2026, 2000, ['2026-06-30']]], 'TRANSFERENCIA', '2026-06-30');
caso('baja-rgpd', 'Donante que pidió la baja: bloqueado (activo = 0) porque tiene donaciones a conservar.',
  { tipo: 'FISICA', nombre: 'Andreea', apellidos: 'Ionescu Marín', nif: nie(), ...domicilio(), email: null, activo: 0 },
  [[2024, 50, ['2024-12-20']]], 'BIZUM', '2024-12-20');

// 2) Donantes generados (perfiles realistas para una asociación pequeña)
const N_FISICAS = 125;
for (let i = 0; i < N_FISICAS; i++) {
  const perfil = elegirPonderado([['socio', 25], ['anual', 38], ['esporadico', 22], ['bizum', 15]]);
  const anioAlta = elegirPonderado([[2022, 16], [2023, 17], [2024, 20], [2025, 22], [2026, 25]]);
  const fechaAlta = iso(anioAlta, entre(1, anioAlta === 2026 ? 11 : 12), entre(1, 28));
  const d = alta(nuevoDonanteFisico(), fechaAlta);
  const [ya, ma] = fechaAlta.split('-').map(Number);

  if (perfil === 'socio') {
    let cuota = elegir([1000, 1200, 1500, 1500, 2000, 2000, 2500, 3000]);
    const fin = prob(0.2) ? iso(entre(ya, 2026), entre(1, 12), 28) : null;
    let [yi, mi] = [ya, ma];
    if (iso(yi, mi, 5) < fechaAlta) { mi += 1; if (mi > 12) { mi = 1; yi += 1; } }
    const per = { id: ++idPeriodica, donante_id: d.id, importe_cent: cuota, periodicidad: 'MENSUAL', forma_pago: 'DOMICILIACION', inicio: iso(yi, mi, 5), fin: fin && fin < iso(yi, mi, 5) ? null : fin, activa: fin && fin >= iso(yi, mi, 5) ? 0 : 1 };
    periodicas.push(per);
    for (let y = yi; y <= 2026; y++) {
      if (y > yi && prob(0.25)) cuota += 500; // a veces sube la cuota en enero
      for (let m = y === yi ? mi : 1; m <= 12; m++) {
        const f = iso(y, m, 5);
        if (per.fin && f > per.fin) break;
        donar(d, f, cuota, 'DOMICILIACION', per.id);
      }
    }
  } else if (perfil === 'anual') {
    let base = elegir(IMPORTES_PUNTUALES.slice(2, 12));
    for (let y = ya; y <= 2026; y++) {
      if (!prob(y === ya ? 1 : 0.78)) continue;
      if (prob(0.3)) base = elegir(IMPORTES_PUNTUALES.filter((v) => v >= base)) ?? base;
      donar(d, noAntesDe(fechaEstacional(y), fechaAlta), base, elegirPonderado([['TRANSFERENCIA', 60], ['BIZUM', 20], ['TARJETA', 15], ['EFECTIVO', 5]]));
      if (prob(0.15)) donar(d, noAntesDe(fechaEstacional(y), fechaAlta), elegir(IMPORTES_PUNTUALES.slice(0, 6)), 'BIZUM');
    }
  } else if (perfil === 'esporadico') {
    donar(d, fechaAlta, elegir(IMPORTES_PUNTUALES), elegirPonderado([['TRANSFERENCIA', 50], ['TARJETA', 30], ['EFECTIVO', 20]]));
    if (prob(0.35)) { const y = entre(ya, 2026); const f = fechaEstacional(y); if (f > fechaAlta) donar(d, f, elegir(IMPORTES_PUNTUALES), 'TRANSFERENCIA'); }
  } else {
    // Campañas Bizum pequeñas (Día de la Salud Mental, Navidad)
    for (let y = ya; y <= 2026; y++) {
      if (prob(0.6)) donar(d, noAntesDe(iso(y, 10, entre(8, 12)), fechaAlta), elegir([500, 1000, 1000, 1500, 2000, 2500]), 'BIZUM');
      if (prob(0.45)) donar(d, noAntesDe(iso(y, 12, entre(1, 23)), fechaAlta), elegir([500, 1000, 1500, 2000]), 'BIZUM');
    }
  }
}
// Empresas y entidades
for (const [nombre, letra] of EMPRESAS) {
  const anioAlta = elegir([2022, 2023, 2024, 2025]);
  const fechaAlta = iso(anioAlta, entre(1, 12), entre(1, 28));
  const d = alta({ tipo: 'JURIDICA', nombre, apellidos: null, nif: cif(letra), ...domicilio(), email: prob(0.7) ? `contacto${idDonante}@example.com` : null }, fechaAlta);
  let base = elegir([30000, 50000, 60000, 75000, 100000, 150000, 200000, 300000]);
  for (let y = anioAlta; y <= 2026; y++) {
    if (!prob(y === anioAlta ? 1 : 0.8)) continue;
    if (prob(0.35)) base += 10000;
    const f = iso(y, 12, entre(1, 12)); // campaña de fin de año (antes de la fecha de corte)
    donar(d, noAntesDe(f, fechaAlta), base, 'TRANSFERENCIA');
  }
}

// Orden cronológico + ids
donaciones.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.donante_id - b.donante_id);
donaciones.forEach((d, i) => { d.id = i + 1; });

// ─────────────────────────── Fiscalidad (autocomprobación) ───────────────────────────
const totalAnio = (id, y) => donaciones.filter((d) => d.donante_id === id && d.fecha.startsWith(String(y))).reduce((s, d) => s + d.importe_cent, 0);
// Interpretación usada (verificar en la AEAT): recurrente en N si donó en N-1 y N-2,
// con total(N-1) >= total(N-2) y total(N-2) >= total(N-3).
export function esRecurrente(id, y) {
  const s1 = totalAnio(id, y - 1), s2 = totalAnio(id, y - 2), s3 = totalAnio(id, y - 3);
  return s1 > 0 && s2 > 0 && s1 >= s2 && s2 >= s3;
}
function deduccion(donante, y) {
  const base = totalAnio(donante.id, y);
  const rec = esRecurrente(donante.id, y);
  if (donante.tipo === 'JURIDICA') return { base, rec, ded: Math.round(base * (rec ? 0.5 : 0.4)) };
  const tramo1 = Math.min(base, 25000);
  return { base, rec, ded: Math.round(tramo1 * 0.8 + (base - tramo1) * (rec ? 0.45 : 0.4)) };
}

// ─────────────────────────────── Validaciones ───────────────────────────────
const errores = [];
const nifs = new Set();
for (const d of donantes) {
  if (!nifValido(d.nif)) errores.push(`NIF inválido ${d.nif}`);
  if (nifs.has(d.nif)) errores.push(`NIF duplicado ${d.nif}`);
  nifs.add(d.nif);
  if (!/^\d{5}$/.test(d.cp)) errores.push(`CP inválido ${d.cp}`);
}
for (const d of donaciones) {
  if (d.fecha > FECHA_CORTE) errores.push(`Fecha futura ${d.fecha}`);
  if (!Number.isInteger(d.importe_cent) || d.importe_cent <= 0) errores.push(`Importe inválido ${d.importe_cent}`);
  const don = donantes.find((x) => x.id === d.donante_id);
  if (d.fecha < don.creado_en) errores.push(`Donación anterior al alta (${don.ref} ${d.fecha})`);
}

// ─────────────────────────────── Entidad y usuarios ───────────────────────────────
const entidad = {
  denominacion: 'AFDA – Asociación de apoyo a personas con ansiedad y depresión (DATOS DE DEMO)',
  nif: cif('G'),
  nif_es_ficticio: true,
  acogida_ley_49_2002: 1,
  domicilio: 'Calle Ficticia de la Demo, 1', cp: '50001', municipio: 'Zaragoza', provincia: 'Zaragoza',
  firmante_nombre: 'Elena Gracia Lorente (persona ficticia)', firmante_cargo: 'Secretaria',
  importe_minimo_certificado_cent: 1500,
};
if (!nifValido(entidad.nif)) errores.push('NIF de la entidad inválido');

const usuarios = [
  { email: 'admin@afda-demo.test', nombre: 'Elena Gracia (demo)', rol: 'ADMIN', password_demo: 'Demo-Admin-2026!' },
  { email: 'gestion@afda-demo.test', nombre: 'María Usón (demo)', rol: 'GESTION', password_demo: 'Demo-Gestion-2026!' },
];

if (errores.length) { console.error('❌ Errores:\n' + errores.slice(0, 30).join('\n')); process.exit(1); }

// ─────────────────────────────── Escritura ───────────────────────────────
mkdirSync(OUT, { recursive: true });
const json = (f, data) => writeFileSync(join(OUT, f), JSON.stringify(data, null, 2) + '\n', 'utf8');
const csv = (f, filas, cols) => {
  const esc = (v) => (v === null || v === undefined ? '' : /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  writeFileSync(join(OUT, f), '﻿' + [cols.join(';'), ...filas.map((r) => cols.map((c) => esc(r[c])).join(';'))].join('\n') + '\n', 'utf8');
};
// Ojo: en es-ES, Intl no agrupa los miles de 4 cifras por defecto (1000,00); forzamos 'always' → 1.000,00
const eur = (c) => (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });

json('entidad.json', entidad);
json('usuarios.json', usuarios);
json('donantes.json', donantes);
json('donaciones_periodicas.json', periodicas);
json('donaciones.json', donaciones);
csv('donantes.csv', donantes, ['id', 'ref', 'tipo', 'nombre', 'apellidos', 'nif', 'domicilio', 'cp', 'municipio', 'provincia', 'email', 'privacidad_version', 'privacidad_fecha', 'activo', 'creado_en']);
csv('donaciones.csv', donaciones.map((d) => ({ ...d, importe_eur: eur(d.importe_cent) })), ['id', 'donante_id', 'fecha', 'importe_cent', 'importe_eur', 'forma_pago', 'periodica_id']);

// Resumen y casos de demo con resultados calculados
const porAnio = EJERCICIOS.map((y) => {
  const ds = donaciones.filter((d) => d.fecha.startsWith(String(y)));
  const ids = new Set(ds.map((d) => d.donante_id));
  const rec = [...ids].filter((id) => esRecurrente(id, y)).length;
  return `| ${y} | ${ds.length} | ${ids.size} | ${rec} | ${eur(ds.reduce((s, d) => s + d.importe_cent, 0))} € |`;
});
const formas = Object.entries(donaciones.reduce((a, d) => ((a[d.forma_pago] = (a[d.forma_pago] || 0) + 1), a), {}))
  .map(([k, v]) => `${k} ${Math.round((v * 100) / donaciones.length)} %`).join(' · ');
const filasCasos = CASOS.map(({ clave, descripcion, donante: d }) => {
  const r = deduccion(d, 2026);
  const nombre = d.apellidos ? `${d.nombre} ${d.apellidos}` : d.nombre;
  const pct = d.tipo === 'JURIDICA' ? (r.rec ? '50 %' : '40 %') : (r.base <= 25000 ? '80 %' : `80 % + ${r.rec ? '45' : '40'} %`);
  return `| \`${clave}\` | ${d.ref} · ${nombre} | \`${d.nif}\` | ${descripcion} | ${eur(r.base)} € | ${r.rec ? 'Sí' : 'No'} | ${r.base ? pct : '—'} | ${eur(r.ded)} € | ${eur(r.base - r.ded)} € |`;
});
writeFileSync(join(OUT, 'casos-demo.md'), `# Casos de demo (generado automáticamente: no editar a mano)

Ejercicio de referencia: **2026**. Todos los datos son ficticios. Las deducciones son orientativas (IRPF: 80 % de los primeros 250 € y 40 %/45 % del resto; IS: 40 %/50 %) y no tienen en cuenta los límites sobre la base liquidable ni las deducciones autonómicas.

| Caso | Donante | NIF (ficticio) | Para qué sirve | Donado en 2026 | ¿Recurrente? | % aplicado | Deducción estimada | Coste real |
|---|---|---|---|---|---|---|---|---|
${filasCasos.join('\n')}

Para la demo en directo: NIF **inválido** para provocar el error: \`12345678A\` (letra incorrecta).

## Resumen del conjunto

| Ejercicio | Donaciones | Donantes activos | Recurrentes | Total recaudado |
|---|---|---|---|---|
${porAnio.join('\n')}

- Donantes: **${donantes.length}** (${donantes.filter((d) => d.tipo === 'FISICA').length} personas físicas, ${donantes.filter((d) => d.tipo === 'JURIDICA').length} empresas/entidades) · cuotas periódicas: **${periodicas.length}**
- Formas de pago: ${formas}
- Semilla: \`${SEMILLA}\` · fecha de corte: \`${FECHA_CORTE}\`
`, 'utf8');

console.log(`✅ ${donantes.length} donantes · ${periodicas.length} periódicas · ${donaciones.length} donaciones → ${OUT}`);
