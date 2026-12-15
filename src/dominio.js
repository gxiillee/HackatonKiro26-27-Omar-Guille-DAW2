// afda · dona — Reglas de negocio puras: NIF, recurrencia, deducción y formatos.
const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';

/** Valida DNI, NIE y CIF con su control. Devuelve { ok, tipo, limpio } o { ok:false, msg }. */
export function validarNif(bruto) {
  const v = String(bruto || '').toUpperCase().replace(/[\s.-]/g, '');
  if (!v) return { ok: false, msg: 'Escribe el NIF.' };
  let m = v.match(/^([XYZ]?)(\d{7,8})([A-Z])$/);
  if (m) {
    const num = (m[1] ? 'XYZ'.indexOf(m[1]) : '') + m[2];
    if (num.length !== 8) return { ok: false, msg: 'Un DNI lleva 8 números y una letra; un NIE, X, Y o Z + 7 números y una letra.' };
    const letra = LETRAS[+num % 23];
    return letra === m[3] ? { ok: true, tipo: m[1] ? 'NIE' : 'DNI', limpio: v }
      : { ok: false, msg: `Revisa la letra: con estos números debería ser «${letra}».` };
  }
  m = v.match(/^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/);
  if (m) {
    let s = 0;
    m[2].split('').map(Number).forEach((n, i) => { if (i % 2) s += n; else { const x = n * 2; s += Math.floor(x / 10) + (x % 10); } });
    const c = (10 - (s % 10)) % 10, cl = 'JABCDEFGHI'[c];
    return m[3] === String(c) || m[3] === cl ? { ok: true, tipo: 'CIF', limpio: v }
      : { ok: false, msg: `El dígito de control no cuadra: debería ser «${'PQRSNW'.includes(m[1]) ? cl : c}».` };
  }
  return { ok: false, msg: 'El formato no es de NIF: 8 números y una letra (DNI), X/Y/Z + 7 números y letra (NIE) o letra + 7 números + control (CIF).' };
}

/** Recurrente (art. 19 Ley 49/2002): donó los dos ejercicios anteriores, cada uno ≥ al previo. */
export function esRecurrente(totales, ejercicio) {
  const s1 = totales[ejercicio - 1] || 0, s2 = totales[ejercicio - 2] || 0, s3 = totales[ejercicio - 3] || 0;
  return s1 > 0 && s2 > 0 && s1 >= s2 && s2 >= s3;
}

/** Deducción orientativa en céntimos. IRPF: 80 % de los primeros 250 €, 40/45 % del resto. IS: 40/50 %. */
export function deduccion(tipo, baseCent, recurrente) {
  if (tipo === 'JURIDICA') return Math.round(baseCent * (recurrente ? 0.5 : 0.4));
  const t1 = Math.min(baseCent, 25000);
  return Math.round(t1 * 0.8 + (baseCent - t1) * (recurrente ? 0.45 : 0.4));
}

const fEur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
export const eur = (cent) => fEur.format((cent || 0) / 100);
export const num = (n) => new Intl.NumberFormat('es-ES', { useGrouping: 'always' }).format(n);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLarga = (iso) => { const [a, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };
export const fechaCorta = (iso) => { const [, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} ${MESES[m - 1].slice(0, 3)}`; };
export const nombreDonante = (d) => (d.apellidos ? `${d.nombre} ${d.apellidos}` : d.nombre);
export const iniciales = (d) => (d.apellidos ? d.nombre[0] + d.apellidos[0] : d.nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join('')).toUpperCase();
export const nifMascara = (nif) => `***${nif.slice(3, 7)}*`;
export const FORMAS = { DOMICILIACION: 'Domiciliación', TRANSFERENCIA: 'Transferencia', BIZUM: 'Bizum', TARJETA: 'Tarjeta', EFECTIVO: 'Efectivo' };
export const ICONO_FORMA = { DOMICILIACION: 'building-2', TRANSFERENCIA: 'landmark', BIZUM: 'smartphone', TARJETA: 'credit-card', EFECTIVO: 'banknote' };
export const MESES_NOMBRE = MESES;
