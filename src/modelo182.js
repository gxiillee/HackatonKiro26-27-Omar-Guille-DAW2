import { esRecurrente, nombreDonante, validarNif } from './dominio.js';

// Los donativos del ejercicio cuentan aunque el donante esté de baja o no tenga certificado.
export function resumen182(db, ejercicio) {
  const filas = db.prepare(`
    SELECT d.id, d.nombre, d.apellidos, d.nif, d.tipo, d.cp, d.provincia, d.municipio, d.domicilio,
           COUNT(*) AS donativos, SUM(n.importe_cent) AS total
    FROM donaciones n JOIN donantes d ON d.id = n.donante_id
    WHERE n.fecha >= ? AND n.fecha < ?
    GROUP BY d.id ORDER BY d.apellidos, d.nombre, d.id
  `).all(`${ejercicio}-01-01`, `${ejercicio + 1}-01-01`);
  const historico = new Map();
  for (const r of db.prepare(`
    SELECT donante_id, substr(fecha,1,4) AS anio, SUM(importe_cent) AS total
    FROM donaciones WHERE fecha >= ? AND fecha < ? GROUP BY donante_id, anio
  `).all(`${ejercicio - 3}-01-01`, `${ejercicio}-01-01`)) {
    if (!historico.has(r.donante_id)) historico.set(r.donante_id, {});
    historico.get(r.donante_id)[r.anio] = r.total;
  }
  for (const d of filas) {
    d.recurrente = esRecurrente(historico.get(d.id) || {}, ejercicio);
    d.revisar = [];
    if (!validarNif(d.nif).ok) d.revisar.push('NIF');
    if (!d.nombre.trim() || (d.tipo === 'FISICA' && !d.apellidos?.trim())) d.revisar.push('nombre');
    if (!/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(d.cp)) d.revisar.push('código postal');
    if (![d.domicilio, d.municipio, d.provincia].every(v => v.trim())) d.revisar.push('domicilio');
  }
  return {
    ejercicio, filas, total: filas.reduce((s, d) => s + d.total, 0),
    donativos: filas.reduce((s, d) => s + d.donativos, 0),
    pendientes: filas.filter(d => d.revisar.length).length
  };
}

function celda(valor) {
  const texto = String(valor).replace(/[\r\n\t]/g, ' ').trim();
  // Evitar que una hoja de cálculo interprete nombres como fórmulas.
  return '"' + (/^[=+@-]/.test(texto) ? "'" : '') + texto.replaceAll('"', '""') + '"';
}

export function csv182({ ejercicio, filas }, entidad) {
  const lineas = [
    ['Ejercicio', 'NIF entidad', 'NIF donante', 'Nombre o razón social', 'Tipo', 'Código provincia',
      'Provincia', 'Donativos', 'Importe EUR', 'Recurrente', 'Revisar'],
    ...filas.map(d => [ejercicio, entidad.nif, d.nif, nombreDonante(d), d.tipo,
      d.revisar.includes('código postal') ? '' : d.cp.slice(0, 2), d.provincia, d.donativos,
      Math.floor(d.total / 100) + ',' + String(d.total % 100).padStart(2, '0'),
      d.recurrente ? 'Sí' : 'No', d.revisar.join(', ')])
  ];
  return '\uFEFF' + lineas.map(f => f.map(celda).join(';')).join('\r\n') + '\r\n';
}
