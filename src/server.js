// afda · dona — Servidor Express 5 + SQLite (node:sqlite).
// Las vistas son los mockups aprobados convertidos en plantillas (src/vistas), con el mismo CSS/JS.
import express from 'express';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import { randomBytes, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { abrir } from './db.js';
import { resumen182, csv182 } from './modelo182.js';
import {
  validarNif, esRecurrente, deduccion, eur, num, fechaLarga, fechaCorta, nombreDonante, iniciales,
  nifMascara, FORMAS, ICONO_FORMA, MESES_NOMBRE
} from './dominio.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const db = abrir();
const app = express();
const PUERTO = Number(process.env.PORT) || 3000;
const VERSION = Date.now().toString(36); // rompe la caché de /static en cada arranque

/* ------------------------------ utilidades ------------------------------ */
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const cache = {};
const plantilla = (n) => (process.env.NODE_ENV === 'production' ? (cache[n] ??= leer(n)) : leer(n));
const leer = (n) => readFileSync(join(raiz, 'src', 'vistas', `${n}.html`), 'utf8');
const rellenar = (t, v) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => (v[k] ?? ''));
const ico = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const hoyISO = () => new Date().toISOString().slice(0, 10);
const entidad = () => db.prepare('SELECT * FROM entidad WHERE id = 1').get();
const audita = (req, accion, detalle = '') => db.prepare('INSERT INTO auditoria (usuario_id, accion, detalle) VALUES (?,?,?)').run(req.session.usuario?.id ?? null, accion, detalle);

function totalesPorAnio(donanteId) {
  const t = {};
  for (const r of db.prepare(`SELECT substr(fecha,1,4) a, SUM(importe_cent) s FROM donaciones WHERE donante_id = ? GROUP BY a`).all(donanteId)) t[+r.a] = r.s;
  return t;
}
/** Totales por donante y año de todo el histórico (para recurrencia en bloque). */
function mapaTotales() {
  const m = new Map();
  for (const r of db.prepare(`SELECT donante_id d, substr(fecha,1,4) a, SUM(importe_cent) s FROM donaciones GROUP BY d, a`).all()) {
    if (!m.has(r.d)) m.set(r.d, {});
    m.get(r.d)[+r.a] = r.s;
  }
  return m;
}

function comandos() {
  const donantes = db.prepare('SELECT id, ref, nombre, apellidos, municipio, tipo FROM donantes WHERE activo = 1 ORDER BY id').all();
  return [
    { grupo: 'Acciones', t: 'Registrar una donación', i: 'plus', href: '/donaciones/nueva' },
    { grupo: 'Acciones', t: 'Dar de alta un donante', i: 'user-plus', href: '/donantes/nuevo' },
    { grupo: 'Acciones', t: 'Ver certificados emitidos', i: 'files', href: '/certificados' },
    { grupo: 'Acciones', t: 'Exportar (182)', i: 'download', href: '/exportar/182' },
    ...donantes.map((d) => ({ grupo: 'Donantes', t: nombreDonante(d), sub: `${d.ref} · ${d.municipio}`, i: d.tipo === 'JURIDICA' ? 'building-2' : 'user', href: `/donantes/${d.id}` }))
  ];
}

/** Pinta una página dentro del armazón (barra lateral, cabecera, pie). */
function pagina(req, res, { titulo, ruta, contenido, estilos = '', script = '', estado = 200 }) {
  const u = req.session.usuario;
  let html = rellenar(plantilla('layout'), {
    titulo: esc(titulo), contenido, estilos: estilos ? `<style>${estilos}</style>` : '', script,
    comandos_json: json(comandos()),
    usuario_ini: esc(u.nombre.split(' ').slice(0, 2).map((p) => p[0]).join('')),
    usuario_nombre: esc(u.nombre.replace(' (demo)', '')), usuario_rol: u.rol === 'ADMIN' ? 'Administración' : 'Gestión',
    aviso_flash: flash(req)
  });
  html = html.replace('/static/css/app.css', `/static/css/app.css?v=${VERSION}`).replace(/ aria-current="page"/g, '').replaceAll(`href="${ruta}"`, `href="${ruta}" aria-current="page"`);
  res.status(estado).type('html').send(html);
}
function flash(req) {
  const f = req.session.flash; delete req.session.flash;
  if (!f) return '';
  return `<script>addEventListener('DOMContentLoaded', () => AFDA.toast(${json(f)}));</script>`;
}

/* ------------------------------ middleware ------------------------------ */
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' });
  next();
});
app.use('/assets', express.static(join(raiz, 'docs', 'mockups', 'assets'), { maxAge: '1h' }));
app.use('/mockups', express.static(join(raiz, 'docs', 'mockups')));
app.use('/static', express.static(join(raiz, 'src', 'public'), { maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0 }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
  resave: false, saveUninitialized: false, name: 'afda.sid',
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 8 * 3600 * 1000 }
}));
app.use((req, res, next) => { req.session.csrf ??= randomBytes(24).toString('hex'); next(); });
const csrf = (req, res, next) => {
  const t = req.body?._csrf || req.get('X-CSRF');
  if (t && t === req.session.csrf) return next();
  res.status(403).send('Petición rechazada (CSRF). Vuelve atrás y recarga la página.');
};
const auth = (req, res, next) => (req.session.usuario ? next() : res.redirect('/login'));
const campoCsrf = (req) => `<input type="hidden" name="_csrf" value="${req.session.csrf}">`;

// Enlaces de los mockups (la paleta compartida los usa) → rutas reales
const alias = { '/02-panel.html': '/', '/03-donantes.html': '/donantes', '/04-ficha-donante.html': '/donantes', '/05-nueva-donacion.html': '/donaciones/nueva', '/06-certificado.html': '/certificados', '/00-design-system.html': '/mockups/00-design-system.html' };
for (const [de, a] of Object.entries(alias)) app.get(de, (req, res) => res.redirect(a));

/* ------------------------------ login ------------------------------ */
function vistaLogin(req, res, { email = '', error = null, estado = 200 } = {}) {
  res.status(estado).type('html').send(rellenar(plantilla('login'), { email: esc(email), error_json: json(error) }));
}
app.get('/login', (req, res) => (req.session.usuario ? res.redirect('/') : vistaLogin(req, res)));
app.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase(), clave = String(req.body.clave || '');
  const u = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
  const ahora = Date.now();
  if (u?.bloqueado_hasta && u.bloqueado_hasta > ahora) {
    const min = Math.ceil((u.bloqueado_hasta - ahora) / 60000);
    return vistaLogin(req, res, { email, estado: 429, error: `<strong>Hemos pausado el acceso por seguridad.</strong> Ha habido 5 intentos fallidos. Podrás volver a probar en ${min} min.` });
  }
  if (!u || !bcrypt.compareSync(clave, u.hash)) {
    let quedan = null;
    if (u) {
      const fallos = u.fallos + 1;
      const bloqueo = fallos >= 5 ? ahora + 15 * 60000 : null;
      db.prepare('UPDATE usuarios SET fallos = ?, bloqueado_hasta = ? WHERE id = ?').run(bloqueo ? 0 : fallos, bloqueo, u.id);
      if (bloqueo) return vistaLogin(req, res, { email, estado: 429, error: '<strong>Hemos pausado el acceso por seguridad.</strong> Ha habido 5 intentos fallidos. Podrás volver a probar en 15 min.' });
      quedan = 5 - fallos;
    }
    const resto = quedan === null ? '' : ` ${quedan === 1 ? 'Te queda 1 intento' : `Te quedan ${quedan} intentos`} antes de una pausa de 15 minutos.`;
    return vistaLogin(req, res, { email, estado: 401, error: `<strong>El correo o la contraseña no coinciden.</strong>${resto}` });
  }
  db.prepare('UPDATE usuarios SET fallos = 0, bloqueado_hasta = NULL WHERE id = ?').run(u.id);
  req.session.regenerate(() => {
    req.session.usuario = { id: u.id, nombre: u.nombre, rol: u.rol, email: u.email };
    req.session.csrf = randomBytes(24).toString('hex');
    audita(req, 'LOGIN', u.email);
    res.redirect('/');
  });
});
app.get('/logout', (req, res) => req.session.destroy(() => res.redirect('/login')));

/* ------------------------------ panel ------------------------------ */
function pendientes(anio) {
  const min = entidad().importe_minimo_certificado_cent;
  return db.prepare(`SELECT d.donante_id id, SUM(d.importe_cent) total FROM donaciones d JOIN donantes x ON x.id = d.donante_id
    WHERE substr(d.fecha,1,4) = ? AND x.activo = 1 AND NOT EXISTS (SELECT 1 FROM certificados c WHERE c.donante_id = d.donante_id AND c.ejercicio = ?)
    GROUP BY d.donante_id HAVING total >= ?`).all(String(anio), anio, min);
}
app.get('/', (req, res, next) => (req.session.usuario ? next() : res.redirect('/inicio')), (req, res) => {
  const hoy = new Date(), anio = hoy.getFullYear(), A = String(anio), P = String(anio - 1);
  const ent = entidad();
  const porMes = (a) => {
    const v = Array(12).fill(0);
    for (const r of db.prepare(`SELECT CAST(substr(fecha,6,2) AS INT) m, SUM(importe_cent) s FROM donaciones WHERE substr(fecha,1,4) = ? GROUP BY m`).all(a)) v[r.m - 1] = r.s / 100;
    return v;
  };
  const v26 = porMes(A), v25 = porMes(P);
  const total = v26.reduce((s, x) => s + x, 0), prev = v25.reduce((s, x) => s + x, 0);
  const nDon = db.prepare('SELECT COUNT(*) n FROM donaciones WHERE substr(fecha,1,4) = ?').get(A).n;
  const donantesAnio = db.prepare('SELECT donante_id id, SUM(importe_cent) s FROM donaciones WHERE substr(fecha,1,4) = ? GROUP BY donante_id').all(A);
  const mapa = mapaTotales();
  const nRec = donantesAnio.filter((d) => esRecurrente(mapa.get(d.id) || {}, anio)).length;
  const pend = pendientes(anio).length;
  const nBajo = donantesAnio.filter((d) => d.s < ent.importe_minimo_certificado_cent).length;
  const nEmit = db.prepare('SELECT COUNT(*) n FROM certificados WHERE ejercicio = ?').get(anio).n;
  const mesActual = hoy.getMonth();
  const iTop = v26.indexOf(Math.max(...v26));
  const pctTop = total ? Math.round((v26[iTop] / total) * 100) : 0;
  const nuevos = db.prepare('SELECT COUNT(*) n FROM donantes WHERE substr(creado_en,1,4) = ?').get(A).n;
  const pila = db.prepare(`SELECT x.* FROM donantes x JOIN (SELECT donante_id, MAX(fecha) f FROM donaciones WHERE substr(fecha,1,4) = ? GROUP BY donante_id) u ON u.donante_id = x.id ORDER BY u.f DESC LIMIT 5`).all(A);
  const ultimas = db.prepare(`SELECT d.*, x.nombre, x.apellidos, x.tipo, x.municipio FROM donaciones d JOIN donantes x ON x.id = d.donante_id ORDER BY d.fecha DESC, d.id DESC LIMIT 6`).all();
  const formas = db.prepare(`SELECT forma_pago f, COUNT(*) n FROM donaciones WHERE substr(fecha,1,4) = ? GROUP BY f ORDER BY n DESC`).all(A);
  const ayer = new Date(hoy - 864e5).toISOString().slice(0, 10);
  const dias = (a, b) => Math.ceil((b - a) / 864e5);
  const fin = new Date(anio, 11, 31), m182 = new Date(anio + 1, 0, 31);
  const diaSemana = new Intl.DateTimeFormat('es-ES', { weekday: 'long' }).format(hoy);
  const u = req.session.usuario;
  const html = rellenar(plantilla('panel'), {
    anio: A, prev_anio: P,
    total_num: String(total), total_eur: eur(total * 100), prev_eur: eur(prev * 100),
    var_pct: prev ? `${total >= prev ? '+' : '−'}${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(Math.abs((total / prev - 1) * 100))} %` : '—',
    n_donaciones: num(nDon), media_eur: eur(nDon ? Math.round((total * 100) / nDon) : 0), mes_eur: eur(v26[mesActual] * 100), n_emitidos: num(nEmit),
    meses_csv: v26.join(','), mes_actual: String(mesActual),
    anillo_label: esc(`Anillo-sol de ${anio}: ${v26.filter((x) => x > 0).length} de 12 meses con donaciones. El rayo más largo es ${MESES_NOMBRE[iTop]}, con ${eur(v26[iTop] * 100)}.`),
    n_donantes: String(donantesAnio.length), n_nuevos: String(nuevos),
    pila: pila.map((d, i) => `<span class="avatar${d.tipo === 'JURIDICA' ? ' avatar--emp' : ''}" data-av="${(i % 6) + 1}">${esc(iniciales(d))}</span>`).join('') + (donantesAnio.length > 5 ? `<span class="pila__mas">+${donantesAnio.length - 5}</span>` : ''),
    n_rec: String(nRec), n_pend: String(pend), n_bajo: String(nBajo), minimo_eur: eur(ent.importe_minimo_certificado_cent),
    cert_hecho: pend === 0 ? ' hecho' : '',
    actividad: ultimas.map((d, i) => `<li${d.fecha >= ayer ? ' class="nueva"' : ''}><span class="avatar${d.tipo === 'JURIDICA' ? ' avatar--emp' : ''}" data-av="${(d.donante_id % 6) + 1}" aria-hidden="true">${esc(iniciales(d))}</span>
        <span><a class="nombre" href="/donantes/${d.donante_id}">${esc(nombreDonante(d))}</a><span class="meta">${ico(ICONO_FORMA[d.forma_pago])}${FORMAS[d.forma_pago]} · ${esc(d.municipio)}</span></span>
        <span class="cant">${eur(d.importe_cent)}<small>${d.fecha === hoyISO() ? 'hoy' : d.fecha === ayer ? 'ayer' : fechaCorta(d.fecha)}</small></span></li>`).join(''),
    pagos: formas.map((f, i) => { const p = Math.round((f.n * 100) / nDon); return `<li>${ico(ICONO_FORMA[f.f])}<span>${FORMAS[f.f]}</span><b>${p} %</b><span class="pista" aria-hidden="true"><span style="--w:${p}%;--i:${i}"></span></span></li>`; }).join(''),
    hoy_largo: diaSemana[0].toUpperCase() + diaSemana.slice(1) + ', ' + fechaLarga(hoyISO()),
    dias_fin: String(dias(hoy, fin)), dias_182: String(dias(hoy, m182)),
    nombre_corto: esc(u.nombre.split(' ')[0]),
    usuario_ini: esc(u.nombre.split(' ').slice(0, 2).map((p) => p[0]).join('')),
    usuario_nombre: esc(u.nombre.replace(' (demo)', '')), usuario_rol: u.rol === 'ADMIN' ? 'Administración' : 'Gestión',
    grafico_label: esc(`Gráfico de barras: recaudación de cada mes de ${anio} frente a ${anio - 1}. ${MESES_NOMBRE[iTop]} concentra el ${pctTop} % del año. La tabla tiene los datos exactos.`),
    comandos_json: json(comandos()),
    datos_json: json({ anio, v26, v25, total, prev, mesActual, mesTop: iTop, pctTop, pend, csrf: req.session.csrf })
  });
  res.type('html').send(html.replace('<body class="app amanece">', `<body class="app amanece">${flash(req)}`));
});

/* ------------------------------ modelo 182 ------------------------------ */
function exportar182(req, res) {
  res.set('Cache-Control', 'private, no-store');
  const actual = new Date().getFullYear();
  const descarga = req.method === 'POST';
  const valor = descarga ? req.body?.ejercicio : (req.query.ejercicio ?? String(actual));
  if (typeof valor !== 'string' || !/^\d{4}$/.test(valor) || +valor < 1900 || +valor > actual) {
    return pagina(req, res, { titulo: 'Ejercicio incorrecto', ruta: '/exportar/182', estado: 400,
      contenido: '<h1>Ejercicio incorrecto</h1><p><a href="/exportar/182">Volver a elegir el ejercicio</a></p>' });
  }
  const anio = Number(valor);
  const datos = resumen182(db, anio);
  const { filas, total, donativos, pendientes } = datos;
  if (descarga && filas.length) {
    const csv = csv182(datos, entidad());
    audita(req, 'EXPORTAR_182', `${anio} · ${filas.length} donantes · ${total} céntimos · ${pendientes} por revisar`);
    return res.attachment(`afda-182-revision-${anio}.csv`).type('text/csv').send(csv);
  }
  const ejercicios = new Set([actual, actual - 1, anio]);
  for (const { a } of db.prepare('SELECT DISTINCT substr(fecha,1,4) a FROM donaciones').all()) {
    if (+a >= 1900 && +a <= actual) ejercicios.add(+a);
  }
  const opciones = [...ejercicios].sort((a, b) => b - a).map(a =>
    `<option value="${a}"${a === anio ? ' selected' : ''}>${a}</option>`).join('');
  const contenido = `<section class="modelo182">
    <div class="cab-pagina">
      <div><p class="antetitulo">Modelo 182</p><h1>Exportar donativos de ${anio}</h1></div>
      <form method="get" action="/exportar/182">
        <label class="campo">Ejercicio<select class="select" name="ejercicio">${opciones}</select></label>
        <button class="btn btn--fantasma" type="submit">Ver ejercicio</button>
      </form>
    </div>
    ${!filas.length ? `<div class="vacio"><div data-sol="vacio"></div><h2>Sin donativos en ${anio}</h2>
      <p>Elige otro ejercicio para preparar la descarga.</p></div>` : `
    <div class="tarjeta resumen182">
      <div><p class="antetitulo">Total del ejercicio</p><strong class="cifra-l">${eur(total)}</strong>
        <p>${num(donativos)} ${donativos === 1 ? 'donativo' : 'donativos'} de ${num(filas.length)} ${filas.length === 1 ? 'donante' : 'donantes'}</p></div>
      <form method="post" action="/exportar/182">${campoCsrf(req)}
        <input type="hidden" name="ejercicio" value="${anio}">
        <button class="btn btn--primario" type="submit" aria-describedby="nota182">${ico('download')}Descargar CSV de ${anio}</button>
      </form>
    </div>
    <p id="nota182" class="sec">CSV de revisión · no válido para presentación ante la AEAT. Incluye el NIF completo y todos los donativos del ejercicio, con o sin certificado.</p>
    ${pendientes ? `<p class="aviso aviso--sol">${ico('info')}Hay ${pendientes} ${pendientes === 1 ? 'ficha' : 'fichas'} por revisar. El CSV indica los campos pendientes.</p>` : ''}
    <div class="tabla-marco"><table class="tabla tabla--resp">
      <caption class="sr-only">Donativos por donante en ${anio}</caption>
      <thead><tr><th scope="col">Donante</th><th scope="col">NIF</th><th scope="col" class="num">Donativos</th>
        <th scope="col" class="num">Total</th><th scope="col">Revisar</th></tr></thead>
      <tbody>${filas.map(d => `<tr>
        <th scope="row"><a href="/donantes/${d.id}">${esc(nombreDonante(d))}</a></th>
        <td data-label="NIF">${esc(nifMascara(d.nif))}</td>
        <td data-label="Donativos" class="num">${num(d.donativos)}</td>
        <td data-label="Total" class="num importe">${eur(d.total)}</td>
        <td data-label="Revisar">${d.revisar.join(', ') || '—'}</td>
      </tr>`).join('')}</tbody></table></div>`}
    </section>`;
  pagina(req, res, { titulo: `Modelo 182 · ${anio}`, ruta: '/exportar/182', contenido, estado: descarga ? 422 : 200 });
}
app.get('/exportar/182', auth, exportar182);
app.post('/exportar/182', auth, csrf, exportar182);

/* ------------------------------ certificados ------------------------------ */
/** Número correlativo: el siguiente al último emitido del ejercicio (no el recuento, por si hay huecos). */
function siguienteNumero(anio) {
  const u = db.prepare("SELECT MAX(CAST(substr(numero, 6) AS INTEGER)) m FROM certificados WHERE ejercicio = ?").get(anio).m || 0;
  return `${anio}-${String(u + 1).padStart(4, '0')}`;
}
function emitir(req, donanteId, anio) {
  const ent = entidad();
  if (!ent.acogida_ley_49_2002) throw new Error('La entidad no está acogida a la Ley 49/2002: no puede emitir certificados.');
  const d = db.prepare('SELECT * FROM donantes WHERE id = ?').get(donanteId);
  if (!d) throw new Error('No existe ese donante.');
  const ya = db.prepare('SELECT numero FROM certificados WHERE donante_id = ? AND ejercicio = ?').get(donanteId, anio);
  if (ya) return ya.numero;
  const dons = db.prepare(`SELECT fecha, importe_cent, forma_pago FROM donaciones WHERE donante_id = ? AND substr(fecha,1,4) = ? ORDER BY fecha`).all(donanteId, String(anio));
  const total = dons.reduce((s, x) => s + x.importe_cent, 0);
  if (total < ent.importe_minimo_certificado_cent) throw new Error(`El total de ${anio} (${eur(total)}) no llega al mínimo de ${eur(ent.importe_minimo_certificado_cent)}.`);
  const numero = siguienteNumero(anio);
  const recurrente = esRecurrente(totalesPorAnio(donanteId), anio);
  const snapshot = { numero, ejercicio: anio, emitido: hoyISO(), entidad: ent, donante: d, donaciones: dons, total, recurrente };
  const texto = JSON.stringify(snapshot);
  const codigo = randomBytes(16).toString('base64url');
  db.prepare(`INSERT INTO certificados (numero, ejercicio, donante_id, total_cent, codigo, hash, snapshot, emitido_en, emitido_por) VALUES (?,?,?,?,?,?,?,?,?)`)
    .run(numero, anio, donanteId, total, codigo, createHash('sha256').update(texto).digest('hex'), texto, new Date().toISOString(), req.session.usuario.id);
  audita(req, 'EMITIR_CERTIFICADO', numero);
  return numero;
}
app.post('/certificados', auth, csrf, async (req, res) => {
  const anio = Number(req.body.ejercicio) || new Date().getFullYear();
  const quiereJson = (req.get('accept') || '').includes('application/json');
  try {
    const numero = emitir(req, Number(req.body.donante_id), anio);
    if (quiereJson) {
      const c = db.prepare('SELECT codigo FROM certificados WHERE numero = ?').get(numero);
      const verificar = `${req.protocol}://${req.get('host')}/verificar/${c.codigo}`;
      return res.json({ ok: true, numero, url: `/certificados/${numero}`, verificar, qr: await qrSvg(verificar) });
    }
    res.redirect(`/certificados/${numero}?nuevo=1`);
  } catch (e) {
    if (quiereJson) return res.status(400).json({ ok: false, error: e.message });
    req.session.flash = { tipo: 'error', titulo: 'No se ha emitido', texto: e.message };
    res.redirect(`/donantes/${Number(req.body.donante_id)}`);
  }
});
app.post('/certificados/lote', auth, csrf, (req, res) => {
  const anio = new Date().getFullYear();
  try {
    db.exec('BEGIN');
    const lista = pendientes(anio);
    for (const p of lista) emitir(req, p.id, anio);
    db.exec('COMMIT');
    audita(req, 'EMITIR_LOTE', `${anio}: ${lista.length}`);
    res.json({ ok: true, n: lista.length });
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch {}
    res.status(400).json({ ok: false, error: e.message });
  }
});
app.get('/certificados', auth, (req, res) => {
  const filas = db.prepare(`SELECT c.numero, c.ejercicio, c.total_cent, c.emitido_en, x.id, x.nombre, x.apellidos, x.tipo, x.nif FROM certificados c JOIN donantes x ON x.id = c.donante_id ORDER BY c.ejercicio DESC, c.numero DESC`).all();
  const contenido = `
    <div class="cab-pagina"><div><p class="antetitulo">Certificados fiscales</p><h1>Certificados emitidos</h1>
    <p class="lead">${filas.length ? `${num(filas.length)} certificados con número correlativo y código de verificación.` : 'Aún no hay certificados. Emítelos desde la ficha de cada donante o en lote desde el panel.'}</p></div></div>
    ${filas.length ? `<div class="tabla-marco"><table class="tabla tabla--resp"><caption class="sr-only">Certificados emitidos</caption>
    <thead><tr><th scope="col">Número</th><th scope="col">Donante</th><th scope="col">NIF</th><th scope="col" class="num">Total</th><th scope="col">Emitido</th></tr></thead><tbody>
    ${filas.map((c) => `<tr><th scope="row" data-label="Número"><a href="/certificados/${c.numero}">${c.numero}</a></th><td data-label="Donante">${esc(nombreDonante(c))}</td><td data-label="NIF">${nifMascara(c.nif)}</td><td class="num importe" data-label="Total">${eur(c.total_cent)}</td><td data-label="Emitido">${fechaLarga(c.emitido_en)}</td></tr>`).join('')}
    </tbody></table></div>` : `<div class="vacio"><div data-sol="vacio"></div><p>Todavía no hay ninguno.</p><a class="btn btn--primario" href="/">Ir al panel</a></div>`}`;
  pagina(req, res, { titulo: 'Certificados', ruta: '/certificados', contenido});
});
const qrSvg = (url) => QRCode.toString(url, { type: 'svg', margin: 0, color: { dark: '#0B2B2A', light: '#0000' } });
/** El A4 del certificado: lo usan la previa (borrador) y la vista del emitido. */
function hojaCert({ s, numero, qr, borrador = false }) {
  const e = s.entidad, d = s.donante;
  const donante = `${esc(nombreDonante(d))}, con NIF ${esc(d.nif)} y domicilio fiscal en ${esc(d.domicilio)}, ${esc(d.cp)} ${esc(d.municipio)} (${esc(d.provincia)})`;
  const formas = [...new Set(s.donaciones.map((x) => FORMAS[x.forma_pago].toLowerCase()))].join(' y ');
  return `<article class="cert-hoja${borrador ? ' cert-hoja--borrador' : ''}" aria-label="${borrador ? 'Borrador del certificado' : `Certificado ${numero}`}" lang="es">
      ${borrador ? '<p class="cert-marca-agua" aria-hidden="true">Borrador</p>' : ''}
      <header class="cert-cab"><div><p class="cert-ent">${esc(e.denominacion)}</p><p class="cert-meta">NIF ${esc(e.nif)} · ${esc(e.domicilio)}, ${esc(e.cp)} ${esc(e.municipio)}</p></div>
        <p class="cert-num">Nº <strong id="cert-numero">${numero}</strong></p></header>
      <h2 class="cert-titulo">Certificado de donativos</h2>
      <p class="cert-sub">Ejercicio ${s.ejercicio} · Ley 49/2002, art. 24</p>
      <p class="cert-texto">${esc(e.firmante_nombre)}, en calidad de ${esc(e.firmante_cargo)} de ${esc(e.denominacion)}, con NIF ${esc(e.nif)} y domicilio en ${esc(e.domicilio)}, ${esc(e.cp)} ${esc(e.municipio)},</p>
      <p class="cert-certifica">CERTIFICA</p>
      <p class="cert-texto">que la entidad se encuentra incluida entre las reguladas en el <strong>artículo 16 de la Ley 49/2002</strong>, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo, y que durante el ejercicio ${s.ejercicio} ha recibido de ${donante}, los siguientes donativos dinerarios, mediante ${formas}:</p>
      <table class="cert-tabla"><caption class="sr-only">Donativos de ${s.ejercicio}</caption><thead><tr><th scope="col">Fecha</th><th scope="col">Forma de pago</th><th scope="col" class="num">Importe</th></tr></thead>
        <tbody>${s.donaciones.map((x) => `<tr><td>${fechaLarga(x.fecha)}</td><td>${FORMAS[x.forma_pago]}</td><td class="num">${eur(x.importe_cent)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><th scope="row" colspan="2">Total ${s.ejercicio}</th><td class="num"><strong>${eur(s.total)}</strong></td></tr></tfoot></table>
      <p class="cert-texto">Los donativos tienen carácter <strong>irrevocable</strong>, sin perjuicio de lo establecido en las normas imperativas civiles que regulan la revocación de donaciones.</p>
      <footer class="cert-pie"><div><p>En ${esc(e.municipio)}, a ${fechaLarga(s.emitido)}.</p><p class="cert-firma">${esc(e.firmante_nombre)}<br><span>${esc(e.firmante_cargo)}</span></p></div>
        <div class="cert-verif"><div class="cert-qr" aria-hidden="true">${qr || '<span class="cert-qr__hueco"></span>'}</div><p>Verifica este certificado<br>escaneando el código</p></div></footer>
      ${borrador ? '' : `<div class="sello" data-sol="sello" data-numero="${numero}" aria-hidden="true"></div>`}
    </article>`;
}

app.get('/certificados/previa/:id', auth, (req, res) => {
  const d = db.prepare('SELECT * FROM donantes WHERE id = ?').get(Number(req.params.id));
  if (!d) return res.redirect('/donantes');
  const anio = Number(req.query.ejercicio) || new Date().getFullYear(), ent = entidad();
  const ya = db.prepare('SELECT numero FROM certificados WHERE donante_id = ? AND ejercicio = ?').get(d.id, anio);
  if (ya) return res.redirect(`/certificados/${ya.numero}`);
  const dons = db.prepare(`SELECT fecha, importe_cent, forma_pago FROM donaciones WHERE donante_id = ? AND substr(fecha,1,4) = ? ORDER BY fecha`).all(d.id, String(anio));
  const total = dons.reduce((t, x) => t + x.importe_cent, 0);
  const rec = esRecurrente(totalesPorAnio(d.id), anio);
  const s = { ejercicio: anio, emitido: hoyISO(), entidad: ent, donante: d, donaciones: dons, total, recurrente: rec };
  const fichaUrl = `/donantes/${d.id}`;
  const nif = validarNif(d.nif);
  const checks = [
    [ent.nif && ent.denominacion, 'Entidad identificada', `${ent.denominacion.split(' – ')[0]}, NIF ${ent.nif}.`],
    [!!ent.acogida_ley_49_2002, 'Acogida a la Ley 49/2002', 'Incluida entre las entidades del art. 16.'],
    [nif.ok, 'NIF del donante válido', nif.ok ? `${nif.tipo} con letra de control correcta.` : nif.msg, fichaUrl],
    [!!(d.nombre && (d.tipo === 'JURIDICA' || d.apellidos)), d.tipo === 'JURIDICA' ? 'Razón social' : 'Nombre y apellidos', esc(nombreDonante(d)), fichaUrl],
    [!!(d.domicilio && /^\d{5}$/.test(d.cp) && d.municipio && d.provincia), 'Domicilio fiscal completo', `${esc(d.domicilio)}, ${esc(d.cp)} ${esc(d.municipio)}.`, fichaUrl],
    [dons.length > 0 && dons.every((x) => x.importe_cent > 0 && x.fecha), 'Fecha e importe de cada donativo', `${dons.length} ${dons.length === 1 ? 'donativo' : 'donativos'} en ${anio}.`],
    [total >= ent.importe_minimo_certificado_cent, `Total de al menos ${eur(ent.importe_minimo_certificado_cent)}`, `Suma ${eur(total)}.`],
    [true, 'Carácter irrevocable', 'Incluido en el texto del certificado.'],
    [!!(ent.firmante_nombre && ent.firmante_cargo), 'Firma de quien certifica', `${esc(ent.firmante_nombre)}, ${esc(ent.firmante_cargo.toLowerCase())}.`]
  ];
  const faltan = checks.filter((c) => !c[0]);
  const contenido = `
    <div class="cab-pagina no-imprimir"><div><p class="antetitulo"><a href="${fichaUrl}">${esc(nombreDonante(d))}</a> <span aria-hidden="true">›</span> Certificado ${anio}</p>
      <h1>Revisa y emite</h1><p class="lead">Comprobamos que cumple el art. 24 de la Ley 49/2002 antes de darle número.</p></div></div>
    <div class="emision" id="emision">
      <section class="tarjeta checklist" aria-labelledby="t-check">
        <div id="panel-revisar">
          <h2 id="t-check">Requisitos del art. 24</h2>
          <p class="checklist__resumen" id="check-resumen">${faltan.length ? `<strong>No cumple ${faltan.length === 1 ? '1 requisito' : `${faltan.length} requisitos`}.</strong> Hasta resolverlo no se puede emitir.` : `<strong>Todo en orden.</strong> ${checks.length} de ${checks.length} requisitos cumplidos.`}</p>
          <ol class="checklist__lista">${checks.map(([ok, t, det, arreglo], i) => `<li class="${ok ? 'ok' : 'falta'}" style="--i:${i}">
            <span class="check" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5"/><path d="M7 12.5l3.2 3.2L17 8.8"/></svg></span>
            <span><strong>${t}</strong><span class="sr-only">: ${ok ? 'cumplido' : 'falta'}.</span><br><span class="sec">${det}</span>${!ok && arreglo ? ` <a href="${arreglo}">Corregir</a>` : ''}</span></li>`).join('')}</ol>
          <form method="post" action="/certificados" id="form-emitir">${campoCsrf(req)}<input type="hidden" name="donante_id" value="${d.id}"><input type="hidden" name="ejercicio" value="${anio}">
            <button class="btn btn--emitir btn--lg btn--bloque" type="submit" id="emitir"${faltan.length ? ' disabled aria-describedby="check-resumen"' : ''}>
              <span data-sol="marca" style="display:inline-block;flex:none;width:24px;height:24px" aria-hidden="true"></span><span id="emitir-txt">Emitir certificado nº ${siguienteNumero(anio)}</span></button></form>
          <p class="checklist__nota">Al emitirlo se congela su contenido, se le asigna número correlativo y un código de verificación único.</p>
        </div>
        <div id="panel-hecho" hidden tabindex="-1" aria-labelledby="t-hecho">
          <div data-sol="verificado" class="hecho__sol" aria-hidden="true"></div>
          <h2 id="t-hecho">Certificado <span id="hecho-num"></span> emitido</h2>
          <p class="lead">Ya es válido para la renta de ${esc(nombreDonante(d))}. Cualquiera puede comprobarlo con el QR.</p>
          <div class="hecho__acc">
            <a class="btn btn--primario btn--lg btn--bloque" id="hecho-ver" href="#">${ico('printer')}Ver, imprimir o guardar PDF</a>
            <a class="btn btn--fantasma btn--bloque" id="hecho-verif" href="#" target="_blank" rel="noopener">${ico('external-link')}Abrir verificación pública</a>
            <a class="btn btn--fantasma btn--bloque" href="${fichaUrl}">${ico('arrow-left')}Volver a la ficha</a>
          </div>
        </div>
      </section>
      <div class="cert-escena cert-escena--previa" id="escena">
        <div class="cert-fondo" aria-hidden="true"></div>
        ${hojaCert({ s, numero: 'pendiente', borrador: true })}
      </div>
    </div>`;
  const script = `<script>
  (() => {
    const f = document.getElementById('form-emitir'), b = document.getElementById('emitir'), escena = document.getElementById('escena');
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); if (b.disabled) return;
      b.disabled = true; b.setAttribute('aria-busy', 'true'); document.getElementById('emitir-txt').textContent = 'Emitiendo…';
      try {
        const r = await fetch(f.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(new FormData(f)) });
        const j = await r.json(); if (!j.ok) throw new Error(j.error || 'No se ha podido emitir');
        const hoja = escena.querySelector('.cert-hoja');
        document.getElementById('cert-numero').textContent = j.numero;
        hoja.querySelector('.cert-qr').innerHTML = j.qr;
        const sello = document.createElement('div'); sello.className = 'sello'; sello.dataset.sol = 'sello'; sello.dataset.numero = j.numero; sello.setAttribute('aria-hidden', 'true');
        const rafaga = document.createElement('div'); rafaga.className = 'rafaga'; rafaga.setAttribute('aria-hidden', 'true');
        hoja.append(rafaga, sello); AFDA.pintarSoles && AFDA.pintarSoles(hoja);
        rafaga.style.left = (sello.offsetLeft + sello.offsetWidth / 2 - 140) + 'px'; rafaga.style.top = (sello.offsetTop + sello.offsetHeight / 2 - 140) + 'px';
        hoja.classList.remove('cert-hoja--borrador'); hoja.setAttribute('aria-label', 'Certificado ' + j.numero);
        escena.classList.add('emitido');
        document.getElementById('hecho-num').textContent = j.numero;
        document.getElementById('hecho-ver').href = j.url; document.getElementById('hecho-verif').href = j.verificar;
        const fin = () => {
          document.getElementById('panel-revisar').hidden = true; const h = document.getElementById('panel-hecho'); h.hidden = false;
          AFDA.pintarSoles && AFDA.pintarSoles(h); h.focus();
          AFDA.toast({ tipo: 'sol', titulo: 'Certificado ' + j.numero + ' emitido', texto: 'Sellado, con número correlativo y código de verificación.' });
          history.replaceState(null, '', j.url);
        };
        setTimeout(fin, AFDA.hayMovimiento() ? 1500 : 0);
      } catch (e) {
        b.disabled = false; b.removeAttribute('aria-busy'); document.getElementById('emitir-txt').textContent = 'Reintentar emisión';
        AFDA.toast({ tipo: 'error', titulo: 'No se ha emitido', texto: e.message });
      }
    });
  })();
  </script>`;
  pagina(req, res, { titulo: `Emitir certificado ${anio}`, ruta: '/certificados', contenido, script });
});

app.get('/certificados/:numero', auth, async (req, res) => {
  const c = db.prepare('SELECT * FROM certificados WHERE numero = ?').get(req.params.numero);
  if (!c) return pagina(req, res, { titulo: 'No encontrado', ruta: '/certificados', estado: 404, contenido: '<h1>Certificado no encontrado</h1><p><a href="/certificados">Volver a certificados</a></p>' });
  const s = JSON.parse(c.snapshot), d = s.donante;
  const qr = await qrSvg(`${req.protocol}://${req.get('host')}/verificar/${c.codigo}`);
  const contenido = `
    <div class="cab-pagina no-imprimir"><div><p class="antetitulo">Certificado ${c.numero}</p><h1>Certificado de donativos ${s.ejercicio}</h1>
      <p class="lead">${esc(nombreDonante(d))} · ${eur(c.total_cent)}${s.recurrente ? ' · <span class="insignia insignia--sol"><span data-sol="recurrente" data-anios="3"></span>Recurrente</span>' : ''}</p></div>
      <div class="acciones-cert"><button type="button" class="btn btn--primario" onclick="print()">${ico('printer')}Imprimir o guardar PDF</button>
      <button type="button" class="btn btn--fantasma" id="leer">${ico('volume-2')}Leer en voz alta</button>
      <a class="btn btn--fantasma" href="/verificar/${c.codigo}" target="_blank" rel="noopener">${ico('external-link')}Verificación pública</a></div></div>
    <div class="cert-escena ${req.query.nuevo ? 'emitido' : 'ya-emitido'}">
    ${hojaCert({ s: { ...s, total: c.total_cent }, numero: c.numero, qr })}
    </div>`;
  pagina(req, res, { titulo: `Certificado ${c.numero}`, ruta: '/certificados', contenido, script: `<script>
    document.getElementById('leer')?.addEventListener('click', () => { const t = document.querySelector('.cert-hoja').innerText; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; speechSynthesis.speak(u); });
    ${req.query.nuevo ? `addEventListener('load', () => { AFDA.toast({ tipo: 'sol', titulo: 'Certificado ${c.numero} emitido', texto: 'Con su código de verificación y sello. Ya puedes imprimirlo o guardarlo en PDF.' }); history.replaceState(null, '', location.pathname); });` : ''}
  </script>` });
});

/* ------------------------------ verificación pública ------------------------------ */
app.get('/verificar', (req, res) => {
  const c = String(req.query.codigo || '').trim().split('/').pop();
  res.redirect(c ? `/verificar/${encodeURIComponent(c)}` : '/verificar/-');
});
app.get('/verificar/:codigo', (req, res) => {
  const c = db.prepare('SELECT * FROM certificados WHERE codigo = ?').get(String(req.params.codigo));
  const huella = c ? createHash('sha256').update(c.snapshot).digest('hex') : '';
  const ok = c && huella === c.hash;
  const s = ok ? JSON.parse(c.snapshot) : null;
  const ent = ok ? esc(s.entidad.denominacion.split(' – ')[0]) : '';
  const ahora = new Date().toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid' });
  res.status(ok ? 200 : 404).type('html').send(`<!DOCTYPE html><html lang="es" data-tema="claro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${ok ? 'Certificado auténtico' : 'Certificado no encontrado'} · afda · dona</title><meta name="robots" content="noindex">
  <script>(function(){try{var p=JSON.parse(localStorage.getItem('afda-prefs')||'{}'),d=document.documentElement;d.dataset.tema=p.tema&&p.tema!=='sistema'?p.tema:(matchMedia('(prefers-color-scheme: dark)').matches?'oscuro':'claro');if(p.contraste)d.dataset.contraste='alto';d.dataset.texto=p.texto||'100';if(!p.reducir&&matchMedia('(prefers-reduced-motion: no-preference)').matches)d.classList.add('mov')}catch(e){}})();</script>
  <link rel="stylesheet" href="/assets/css/tokens.css"><link rel="stylesheet" href="/assets/css/base.css"><link rel="stylesheet" href="/assets/css/components.css"><link rel="stylesheet" href="/assets/css/motion.css">
  <style>
  .verif{min-height:calc(100dvh - 36px);display:grid;place-items:center;padding:var(--e-6) var(--margen);position:relative;isolation:isolate;overflow:hidden}
  .verif__caja{position:relative;z-index:1;width:min(100%,540px);text-align:center}
  .verif__sol{position:relative;width:180px;margin:0 auto var(--e-4)}
  .verif__sol::before{content:"";position:absolute;inset:-40px;border-radius:50%;z-index:-1;background:radial-gradient(circle,${ok ? 'rgb(255 209 102 / .55)' : 'rgb(0 187 180 / .18)'} 0,transparent 65%)}
  .verif h1{font-size:clamp(2rem,1.5rem + 2vw,2.75rem);letter-spacing:-.03em}
  .verif__datos{display:grid;gap:0;text-align:left;margin:var(--e-6) 0 0;padding:var(--e-2) var(--e-5);border-radius:var(--r-tarjeta);background:var(--superficie);box-shadow:var(--luz-interior),var(--contorno),var(--sombra-2)}
  .verif__datos div{display:flex;justify-content:space-between;gap:var(--e-4);flex-wrap:wrap;padding:var(--e-3) 0;border-bottom:1px dashed var(--linea)}
  .verif__datos div:last-child{border-bottom:0}
  .verif dt{color:var(--texto-sec);font-weight:700}.verif dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
  .verif__total dd{font-family:var(--f-titulo);font-size:var(--t-3);font-weight:800;color:var(--primario)}
  .verif__pasos{list-style:none;padding:0;margin:var(--e-5) 0 0;display:grid;grid-template-columns:repeat(3,1fr);gap:var(--e-2);font-size:var(--t-meta);color:var(--texto-sec)}
  .verif__pasos li{display:grid;justify-items:center;gap:6px;position:relative}
  .verif__pasos li+li::before{content:"";position:absolute;top:13px;right:calc(50% + 18px);width:calc(100% - 36px);height:2px;background:var(--exito);opacity:.5}
  .verif__pasos .p{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--exito);color:#fff}
  .verif__pasos .p .i{width:16px;height:16px}
  .verif__pasos strong{color:var(--tinta)}
  details.verif__tec{margin-top:var(--e-4);text-align:left;color:var(--texto-sec);font-size:var(--t-meta)}
  details.verif__tec summary{cursor:pointer;font-weight:700;color:var(--primario);min-height:var(--toque);display:flex;align-items:center;justify-content:center}
  .verif__hash{font-family:ui-monospace,Consolas,monospace;word-break:break-all;background:var(--superficie-2);padding:var(--e-3);border-radius:12px;color:var(--tinta)}
  .verif__otro{display:flex;gap:var(--e-2);margin-top:var(--e-6);text-align:left}
  .verif__otro .input{flex:1;min-width:0}
  .verif .sec{margin-top:var(--e-3)}.verif .marca{justify-content:center;margin-bottom:var(--e-6)}
  @media (prefers-reduced-motion:no-preference){
    .mov .verif__sol{animation:asoma 900ms var(--ease) both}
    @keyframes asoma{from{opacity:0;transform:scale(.6) rotate(-30deg)}}
    .mov .verif__sol::before{animation:halo 3.2s ease-in-out 1s infinite}
    @keyframes halo{50%{transform:scale(1.12);opacity:.75}}
    .mov .verif__caja>*:not(.verif__sol){animation:entra var(--d-3) var(--ease) both;animation-delay:calc(450ms + var(--i,0) * 90ms)}
    .mov .verif__datos div{animation:entra var(--d-3) var(--ease) both;animation-delay:calc(800ms + var(--i,0) * 70ms)}
    .mov .verif__pasos .p{animation:pop 420ms var(--ease) both;animation-delay:calc(1.2s + var(--i,0) * 220ms)}
    @keyframes pop{0%{transform:scale(0)}70%{transform:scale(1.15)}}
  }
  </style></head>
  <body><a class="saltar" href="#contenido">Saltar al contenido</a>
  <nav class="barra-marca" aria-label="Web de AFDA"><div class="barra-marca__in"><a href="https://asociacionafda.com/">${ico('arrow-left')}asociacionafda.com</a><span>Verificación de certificados</span></div></nav>
  <main class="verif" id="contenido" tabindex="-1"><div class="aurora"><div class="aurora__capa"></div></div><div class="verif__caja">
  <p class="marca" style="--i:0"><span class="marca__afda">afda<span class="marca__sol" data-sol="marca"></span></span><span class="marca__sep" aria-hidden="true">·</span><span class="marca__dona">dona</span></p>
  ${ok ? `<div class="verif__sol" data-sol="verificado" data-label="Sol con un check: certificado verificado"></div>
    <h1 style="--i:1">Certificado auténtico</h1>
    <p class="lead" style="--i:2">Lo emitió ${ent} y su contenido no ha cambiado ni una coma desde entonces.</p>
    <dl class="verif__datos" style="--i:3">
      <div style="--i:0"><dt>Número</dt><dd>${s.numero}</dd></div>
      <div style="--i:1"><dt>Entidad</dt><dd>${ent} · ${esc(s.entidad.nif)}</dd></div>
      <div style="--i:2"><dt>Donante (NIF)</dt><dd>${nifMascara(s.donante.nif)}</dd></div>
      <div style="--i:3"><dt>Ejercicio</dt><dd>${s.ejercicio}</dd></div>
      <div style="--i:4" class="verif__total"><dt>Importe total</dt><dd>${eur(s.total)}</dd></div>
    </dl>
    <ol class="verif__pasos" aria-label="Historia del certificado" style="--i:4">
      <li><span class="p" style="--i:0" aria-hidden="true">${ico('file-text')}</span><strong>Emitido</strong>${fechaLarga(s.emitido)}</li>
      <li><span class="p" style="--i:1" aria-hidden="true">${ico('lock')}</span><strong>Sellado</strong>Huella SHA-256</li>
      <li><span class="p" style="--i:2" aria-hidden="true">${ico('check')}</span><strong>Comprobado</strong>${esc(ahora)}</li>
    </ol>
    <details class="verif__tec" style="--i:5"><summary>¿Cómo lo comprobamos?</summary>
      <p>Al emitirlo guardamos una huella digital (SHA-256) de todo su contenido. Ahora la hemos vuelto a calcular y coincide, así que nadie lo ha modificado:</p>
      <p class="verif__hash">${huella}</p></details>
    <p class="sec" style="--i:6">Por privacidad solo mostramos los datos mínimos.</p>`
    : `<div class="verif__sol" data-sol="vacio"></div><h1 style="--i:1">No encontramos este certificado</h1>
    <p class="lead" style="--i:2">El código no existe${c ? ' o su contenido no coincide con el original' : ''}. Revisa que lo has copiado entero o escanea de nuevo el QR. Si crees que es un error, contacta con AFDA.</p>`}
  <form class="verif__otro" action="/verificar" method="get" role="search" style="--i:7">
    <label class="sr-only" for="codigo">Código de verificación o enlace del certificado</label>
    <input class="input" id="codigo" name="codigo" placeholder="Pega otro código o enlace" autocomplete="off" spellcheck="false">
    <button class="btn btn--fantasma" type="submit">${ico('shield-check')}Verificar</button>
  </form>
  </div></main>
  <footer class="pie"><div class="pie__in"><nav aria-label="Información legal"><ul><li><a href="/legal">Aviso legal</a></li><li><a href="/legal">Privacidad</a></li><li><a href="/legal">Cookies</a></li><li><a href="/legal">Accesibilidad</a></li></ul></nav></div></footer>
  <script src="/assets/js/iconos.js"></script><script src="/assets/js/sol.js"></script></body></html>`);
});

/* ------------------------------ donantes ------------------------------ */
app.get('/donantes', auth, (req, res) => {
  const anio = new Date().getFullYear(), q = String(req.query.q || '').trim(), filtro = String(req.query.f || 'todos');
  const ANIOS = [anio - 4, anio - 3, anio - 2, anio - 1, anio];
  const mapa = mapaTotales();
  const todos = db.prepare('SELECT * FROM donantes ORDER BY apellidos IS NULL, apellidos, nombre').all().map((d) => {
    const t = mapa.get(d.id) || {};
    return { ...d, t, anio: t[anio] || 0, rec: !!t[anio] && esRecurrente(t, anio), anios: ANIOS.filter((a) => t[a]).length };
  });
  const pasa = {
    todos: () => true, 'este-anio': (d) => d.anio > 0, recurrentes: (d) => d.rec,
    empresas: (d) => d.tipo === 'JURIDICA', 'sin-donar': (d) => d.activo && !d.anio
  };
  const cuenta = Object.fromEntries(Object.entries(pasa).map(([k, f]) => [k, todos.filter(f).length]));
  const n = q.toLowerCase();
  const visible = (d) => (pasa[filtro] || pasa.todos)(d) && (!n || busca(d).includes(n));
  const busca = (d) => `${nombreDonante(d)} ${d.nif} ${d.ref} ${d.municipio} ${d.provincia}`.toLowerCase();
  const nVis = todos.filter(visible).length;
  const totalAnio = todos.reduce((s, d) => s + d.anio, 0);
  const chip = (v, t) => `<a class="chip" data-filtro="${v}" href="/donantes?f=${v}${q ? `&q=${encodeURIComponent(q)}` : ''}" aria-pressed="${filtro === v}"><span class="chip__marca">${ico('check')}</span>${t}<span class="chip__n">${cuenta[v]}</span></a>`;
  const estado = (d) => !d.activo ? '<span class="insignia insignia--neutra">Baja</span>'
    : d.rec ? '<span class="insignia insignia--sol"><span data-sol="recurrente" data-anios="3"></span>Recurrente</span>'
    : d.anio ? '<span class="insignia insignia--exito">Ha donado</span>' : '<span class="insignia insignia--pendiente">Sin donar<span class="sr-only"> este año</span></span>';
  const racha = (d) => {
    const max = Math.max(...ANIOS.map((a) => d.t[a] || 0), 1);
    return `<span class="racha" aria-hidden="true">${ANIOS.map((a) => `<span class="racha__b${d.t[a] ? '' : ' racha__b--0'}" style="--h:${Math.max(12, ((d.t[a] || 0) / max) * 100)}%" title="${a}: ${eur(d.t[a] || 0)}"></span>`).join('')}</span>
      <span class="sr-only">Ha donado ${d.anios} de los últimos 5 años.</span>`;
  };
  const contenido = `
    <section class="cab-donantes" aria-labelledby="titulo" data-entra style="--i:0">
      <div class="aurora"><div class="aurora__capa"></div></div>
      <div class="cab-donantes__txt">
        <p class="antetitulo">Personas y empresas que sostienen AFDA</p>
        <h1 id="titulo">Donantes</h1>
        <dl class="resumen">
          <div><dt>Donantes</dt><dd><span class="contador" data-valor="${todos.length}"><span class="sr-only">${todos.length}</span><span aria-hidden="true">${todos.length}</span></span></dd></div>
          <div><dt>Han donado en ${anio}</dt><dd><span class="contador" data-valor="${cuenta['este-anio']}"><span class="sr-only">${cuenta['este-anio']}</span><span aria-hidden="true">${cuenta['este-anio']}</span></span></dd></div>
          <div><dt>Recaudado en ${anio}</dt><dd><span class="contador" data-valor="${totalAnio / 100}" data-formato="eur"><span class="sr-only">${eur(totalAnio)}</span><span aria-hidden="true">${eur(totalAnio)}</span></span></dd></div>
        </dl>
      </div>
      <a class="btn btn--primario btn--lg" href="/donantes/nuevo">${ico('user-plus')}Nuevo donante</a>
    </section>

    <form class="buscador" role="search" action="/donantes" method="get" data-entra style="--i:1">
      <label class="sr-only" for="q">Buscar donantes por nombre, NIF, referencia o municipio</label>
      <div class="campo__caja buscador__caja">${ico('search')}<input class="input" id="q" name="q" type="search" value="${esc(q)}" placeholder="Busca por nombre, NIF, referencia o municipio" autocomplete="off" aria-describedby="buscador-ayuda" aria-keyshortcuts="/"><kbd class="buscador__kbd" aria-hidden="true">/</kbd></div>
      <input type="hidden" name="f" value="${esc(filtro)}">
      <button class="btn btn--fantasma buscador__ir" type="submit">Buscar</button>
      <p class="sr-only" id="buscador-ayuda">Los resultados se filtran mientras escribes.</p>
    </form>
    <nav class="chips filtros" aria-label="Filtrar donantes" data-entra style="--i:2">${chip('todos', 'Todos')}${chip('este-anio', `Han donado en ${anio}`)}${chip('recurrentes', 'Recurrentes')}${chip('empresas', 'Empresas')}${chip('sin-donar', 'Sin donar este año')}</nav>
    <p class="resultado" id="resultado" role="status" aria-live="polite">${nVis === todos.length ? `Mostrando los ${num(nVis)} donantes` : `${num(nVis)} de ${num(todos.length)} donantes`}${q ? ` para «${esc(q)}»` : ''}</p>

    <div class="tabla-marco lista-donantes" data-entra style="--i:3">
      <table class="tabla tabla--resp">
        <caption class="sr-only">Donantes. Cada fila enlaza a su ficha.</caption>
        <thead><tr><th scope="col">Donante</th><th scope="col">NIF</th><th scope="col">Municipio</th><th scope="col"><abbr title="Últimos 5 años">5 años</abbr></th><th scope="col" class="num">${anio}</th><th scope="col">Estado</th></tr></thead>
        <tbody>
        ${todos.map((d, i) => `<tr class="fila" data-busca="${esc(busca(d))}" data-f="${Object.keys(pasa).filter((k) => pasa[k](d)).join(' ')}"${visible(d) ? '' : ' hidden'} style="--i:${Math.min(i, 14)}">
          <th scope="row" data-label="Donante"><span class="persona"><span class="avatar${d.tipo === 'JURIDICA' ? ' avatar--emp' : ''}" data-av="${(d.id % 6) + 1}" aria-hidden="true">${esc(iniciales(d))}</span>
            <span class="persona__txt"><a class="fila__enlace" href="/donantes/${d.id}">${esc(nombreDonante(d))}</a><span class="sec" data-muni="${esc(d.municipio)}">${d.ref}${d.tipo === 'JURIDICA' ? ' · Empresa' : ''}</span></span></span></th>
          <td data-label="NIF" class="mono">${nifMascara(d.nif)}</td>
          <td data-label="Municipio">${esc(d.municipio)}</td>
          <td data-label="Últimos 5 años">${racha(d)}</td>
          <td class="num importe" data-label="${anio}">${d.anio ? eur(d.anio) : '<span class="sec">—</span>'}</td>
          <td data-label="Estado">${estado(d)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div class="vacio" id="vacio"${nVis ? ' hidden' : ''}><div data-sol="vacio"></div><p><strong>Nadie coincide con esa búsqueda.</strong><br>Prueba con parte del nombre o los últimos dígitos del NIF.</p>
        <p class="acciones-form" style="justify-content:center"><a class="btn btn--fantasma" href="/donantes">Quitar filtros</a><a class="btn btn--primario" href="/donantes/nuevo">${ico('user-plus')}Dar de alta</a></p></div>
    </div>`;
  const script = `<script>
  (() => {
    const q = document.getElementById('q'), filas = [...document.querySelectorAll('.fila')], res = document.getElementById('resultado'),
          vacio = document.getElementById('vacio'), chips = [...document.querySelectorAll('[data-filtro]')], oculto = document.querySelector('input[name=f]');
    let filtro = oculto.value, t;
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
    const aplicar = () => {
      const n = norm(q.value.trim()); let v = 0;
      filas.forEach((f) => { const ok = f.dataset.f.split(' ').includes(filtro) && (!n || norm(f.dataset.busca).includes(n)); f.hidden = !ok; if (ok) v++; });
      vacio.hidden = v > 0;
      res.textContent = (v === filas.length ? 'Mostrando los ' + v + ' donantes' : v + ' de ' + filas.length + ' donantes') + (n ? ' para «' + q.value.trim() + '»' : '');
      const u = new URL(location); u.searchParams.set('f', filtro); if (n) u.searchParams.set('q', q.value.trim()); else u.searchParams.delete('q'); history.replaceState(null, '', u);
    };
    q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(aplicar, 120); });
    chips.forEach((c) => c.addEventListener('click', (e) => {
      e.preventDefault(); filtro = c.dataset.filtro; oculto.value = filtro;
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
      const cambia = () => aplicar();
      if (document.startViewTransition && AFDA.hayMovimiento()) document.startViewTransition(cambia); else cambia();
    }));
    addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); q.select(); } });
    // Toda la fila lleva a la ficha (el enlace accesible sigue siendo el nombre)
    filas.forEach((f) => f.addEventListener('click', (e) => { if (e.target.closest('a')) return; if (getSelection().toString()) return; location.href = f.querySelector('.fila__enlace').href; }));
  })();
  </script>`;
  pagina(req, res, { titulo: 'Donantes', ruta: '/donantes', contenido, script });
});

const PROVINCIAS = ['Zaragoza', 'Huesca', 'Teruel', 'Madrid', 'Barcelona', 'Navarra', 'Valencia', 'La Rioja', 'Lleida', 'Soria', 'Otra'];
function formDonante(req, res, { v = {}, errores = {}, estado = 200 } = {}) {
  const campo = (id, label, extra = '', ayuda = '') => `<div class="campo${errores[id] ? ' es-error' : ''}"><label class="campo__label" for="${id}">${label}</label>${ayuda ? `<p class="campo__ayuda" id="${id}-ayuda">${ayuda}</p>` : ''}
    <input class="input" id="${id}" name="${id}" value="${esc(v[id])}" ${extra}${errores[id] ? ` aria-invalid="true"` : ''} aria-describedby="${id}-error${ayuda ? ` ${id}-ayuda` : ''}">
    <p class="campo__error" id="${id}-error">${ico('circle-alert')}<span class="campo__error-txt">${esc(errores[id] || '')}</span></p></div>`;
  const nErr = Object.keys(errores).length;
  const contenido = `
    <div class="cab-pagina"><div><p class="antetitulo"><a href="/donantes">Donantes</a></p><h1>Nuevo donante</h1><p class="lead">Con estos datos el certificado cumple el art. 24 de la Ley 49/2002.</p></div></div>
    <form class="formulario tarjeta" method="post" action="/donantes/nuevo" novalidate>${campoCsrf(req)}
      ${nErr ? `<div class="aviso aviso--error" role="alert" tabindex="-1" id="resumen">${ico('circle-alert')}<p><strong>Revisa ${nErr === 1 ? '1 campo' : `${nErr} campos`}.</strong> ${Object.keys(errores).map((k) => `<a href="#${k}">${esc(errores[k])}</a>`).join(' ')}</p></div>` : ''}
      <fieldset class="segmentos"><legend>Tipo de donante</legend><div class="segmentos__ops">
        <label><input type="radio" name="tipo" value="FISICA"${v.tipo !== 'JURIDICA' ? ' checked' : ''}><span>${ico('user')}Persona</span></label>
        <label><input type="radio" name="tipo" value="JURIDICA"${v.tipo === 'JURIDICA' ? ' checked' : ''}><span>${ico('building-2')}Empresa o entidad</span></label></div></fieldset>
      <div class="rejilla-2">
        <div class="campo${errores.nif ? ' es-error' : ''}"><label class="campo__label" for="nif">NIF</label><p class="campo__ayuda" id="nif-ayuda">DNI, NIE o CIF. Lo comprobamos mientras escribes.</p>
          <div class="campo__caja">${ico('shield-check')}<input class="input" id="nif" name="nif" data-nif autocomplete="off" spellcheck="false" value="${esc(v.nif)}" required aria-describedby="nif-ayuda nif-error nif-ok"${errores.nif ? ' aria-invalid="true"' : ''}></div>
          <p class="campo__error" id="nif-error">${ico('circle-alert')}<span class="campo__error-txt">${esc(errores.nif || '')}</span></p><p class="campo__ok" id="nif-ok" data-nif-ok aria-live="polite"></p></div>
        ${campo('email', 'Correo electrónico <span class="sec">(opcional)</span>', 'type="email" autocomplete="off"')}
        ${campo('nombre', 'Nombre o razón social', 'required autocomplete="off"')}
        ${campo('apellidos', 'Apellidos <span class="sec">(si es persona)</span>', 'autocomplete="off"')}
        ${campo('domicilio', 'Domicilio fiscal', 'required autocomplete="off"')}
        ${campo('cp', 'Código postal', 'required inputmode="numeric" maxlength="5" autocomplete="off"')}
        ${campo('municipio', 'Municipio', 'required autocomplete="off"')}
        <div class="campo"><label class="campo__label" for="provincia">Provincia</label><select class="select" id="provincia" name="provincia">${PROVINCIAS.map((p) => `<option${(v.provincia || 'Zaragoza') === p ? ' selected' : ''}>${p}</option>`).join('')}</select></div>
      </div>
      <div class="aviso">${ico('info')}<p><strong>Información básica de protección de datos.</strong> Responsable: AFDA. Finalidad: gestionar tu donación y emitir el certificado fiscal. Legitimación: tu consentimiento y obligaciones legales (modelo 182). Puedes ejercer tus derechos escribiendo a AFDA.</p></div>
      <div class="campo${errores.privacidad ? ' es-error' : ''}"><label class="casilla"><input type="checkbox" id="privacidad" name="privacidad" value="1"${v.privacidad ? ' checked' : ''} aria-describedby="privacidad-error"><span>La persona donante ha leído y acepta la información de privacidad (versión 1.1).</span></label>
        <p class="campo__error" id="privacidad-error">${ico('circle-alert')}<span class="campo__error-txt">${esc(errores.privacidad || '')}</span></p></div>
      <div class="acciones-form"><button class="btn btn--primario btn--lg" type="submit">${ico('check')}Guardar donante</button><a class="btn btn--fantasma" href="/donantes">Cancelar</a></div>
    </form>`;
  pagina(req, res, { titulo: 'Nuevo donante', ruta: '/donantes', contenido, estado, script: nErr ? `<script>addEventListener('load',()=>document.getElementById('resumen').focus())</script>` : '' });
}
app.get('/donantes/nuevo', auth, (req, res) => formDonante(req, res, { v: { nombre: String(req.query.nombre || '').slice(0, 120) } }));
app.post('/donantes/nuevo', auth, csrf, (req, res) => {
  const v = Object.fromEntries(['tipo', 'nif', 'email', 'nombre', 'apellidos', 'domicilio', 'cp', 'municipio', 'provincia', 'privacidad'].map((k) => [k, String(req.body[k] ?? '').trim()]));
  const errores = {};
  const r = validarNif(v.nif);
  if (!r.ok) errores.nif = r.msg;
  else if (db.prepare('SELECT 1 FROM donantes WHERE nif = ?').get(r.limpio)) errores.nif = 'Ya hay un donante con este NIF.';
  if (!v.nombre) errores.nombre = 'Escribe el nombre o la razón social.';
  if (v.tipo !== 'JURIDICA' && !v.apellidos) errores.apellidos = 'Escribe los apellidos.';
  if (!v.domicilio) errores.domicilio = 'Escribe el domicilio fiscal: es obligatorio en el certificado.';
  if (!/^\d{5}$/.test(v.cp)) errores.cp = 'El código postal tiene 5 números.';
  if (!v.municipio) errores.municipio = 'Escribe el municipio.';
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errores.email = 'Revisa el correo: le falta la @ o el dominio.';
  if (!v.privacidad) errores.privacidad = 'Marca la casilla: sin consentimiento no podemos guardar los datos.';
  if (Object.keys(errores).length) return formDonante(req, res, { v, errores, estado: 422 });
  const n = db.prepare('SELECT MAX(id) m FROM donantes').get().m + 1;
  const info = db.prepare(`INSERT INTO donantes (ref, tipo, nombre, apellidos, nif, domicilio, cp, municipio, provincia, email, privacidad_version, privacidad_fecha, activo, creado_en) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
    .run(`DON-${String(n).padStart(4, '0')}`, v.tipo === 'JURIDICA' ? 'JURIDICA' : 'FISICA', v.nombre, v.tipo === 'JURIDICA' ? null : v.apellidos, r.limpio, v.domicilio, v.cp, v.municipio, v.provincia || 'Zaragoza', v.email || null, '1.1', hoyISO(), hoyISO());
  audita(req, 'ALTA_DONANTE', r.limpio.slice(-4));
  req.session.flash = { tipo: 'exito', titulo: 'Donante guardado', texto: 'Ya puedes registrar su donación.' };
  res.redirect(`/donaciones/nueva?donante=${info.lastInsertRowid}`);
});

app.get('/donantes/:id/exportar', auth, (req, res) => {
  const d = db.prepare('SELECT * FROM donantes WHERE id = ?').get(Number(req.params.id));
  if (!d) return res.status(404).json({ error: 'No existe' });
  const datos = {
    exportado: new Date().toISOString(), responsable: entidad().denominacion, donante: d,
    donaciones: db.prepare('SELECT fecha, importe_cent, forma_pago FROM donaciones WHERE donante_id = ? ORDER BY fecha').all(d.id),
    certificados: db.prepare('SELECT numero, ejercicio, total_cent, emitido_en FROM certificados WHERE donante_id = ?').all(d.id)
  };
  audita(req, 'EXPORTAR_DATOS', d.ref);
  res.attachment(`datos_${d.ref}.json`).type('json').send(JSON.stringify(datos, null, 2));
});

app.get('/donantes/:id', auth, (req, res) => {
  const d = db.prepare('SELECT * FROM donantes WHERE id = ?').get(Number(req.params.id));
  if (!d) return pagina(req, res, { titulo: 'No encontrado', ruta: '/donantes', estado: 404, contenido: '<h1>Donante no encontrado</h1><p><a href="/donantes">Volver a donantes</a></p>' });
  const anio = new Date().getFullYear(), t = totalesPorAnio(d.id), rec = esRecurrente(t, anio);
  const base = t[anio] || 0, ded = deduccion(d.tipo, base, rec), min = entidad().importe_minimo_certificado_cent;
  const dons = db.prepare('SELECT * FROM donaciones WHERE donante_id = ? ORDER BY fecha DESC').all(d.id);
  const certs = db.prepare('SELECT numero, ejercicio, total_cent FROM certificados WHERE donante_id = ? ORDER BY ejercicio DESC').all(d.id);
  const certAnio = certs.find((c) => c.ejercicio === anio);
  const primero = Math.min(...Object.keys(t).map(Number), anio);
  const anios = []; for (let a = anio; a >= Math.min(primero, anio - 2); a--) anios.push(a);
  const maxT = Math.max(...Object.values(t), 1);
  // Racha: años seguidos donando hasta el ejercicio actual (o el anterior)
  let racha = 0; for (let a = t[anio] ? anio : anio - 1; t[a]; a--) racha++;
  const nombre = nombreDonante(d);
  const accion = certAnio
    ? `<a class="btn btn--primario btn--lg" href="/certificados/${certAnio.numero}">${ico('file-text')}Ver certificado ${certAnio.numero}</a>`
    : base >= min ? `<a class="btn btn--emitir btn--lg" href="/certificados/previa/${d.id}"><span data-sol="marca" style="width:22px;height:22px" aria-hidden="true"></span>Emitir certificado ${anio}</a>`
    : base ? `<p class="aviso">${ico('info')}<span>Lleva ${eur(base)} en ${anio}: no llega al mínimo de ${eur(min)} para el certificado.</span></p>` : '';
  const porAnio = (a) => dons.filter((x) => x.fecha.startsWith(String(a)));
  const linea = anios.map((a, i) => {
    const ds = porAnio(a), tot = t[a] || 0, c = certs.find((x) => x.ejercicio === a);
    return `<li class="hito-anio${tot ? ' hito-anio--si' : ''}${a === anio ? ' hito-anio--actual' : ''}" style="--i:${i}">
      <span class="hito-anio__sol" aria-hidden="true"></span>
      <div class="hito-anio__cuerpo">
        <p class="hito-anio__cab"><strong>${a}</strong>${a === anio ? ' <span class="insignia insignia--info">En curso</span>' : ''}${c ? ` <a class="insignia insignia--exito" href="/certificados/${c.numero}">${ico('file-text')}${c.numero}</a>` : ''}</p>
        ${tot ? `<p class="hito-anio__total">${eur(tot)} <span class="sec">· ${ds.length} ${ds.length === 1 ? 'donación' : 'donaciones'}</span></p>
        <span class="hito-anio__barra" aria-hidden="true"><span style="--w:${Math.max(3, (tot / maxT) * 100)}%"></span></span>
        <details><summary>Ver detalle</summary><ul class="hito-anio__lista">${ds.map((x) => `<li><span>${fechaLarga(x.fecha)}</span><span class="sec">${FORMAS[x.forma_pago]}</span><b>${eur(x.importe_cent)}</b></li>`).join('')}</ul></details>`
        : `<p class="sec">Sin donaciones${a < primero ? ' (aún no era donante)' : ''}.</p>`}
      </div></li>`;
  }).join('');
  const s1 = t[anio - 1] || 0, s2 = t[anio - 2] || 0;
  const sim = { tipo: d.tipo, base, rec, anio, prev: s1, prev2: s2 };
  const contenido = `
    <section class="ficha-hero" aria-labelledby="titulo" data-entra style="--i:0">
      <div class="aurora"><div class="aurora__capa"></div></div>
      <div class="ficha-hero__id">
        <span class="avatar avatar--lg${d.tipo === 'JURIDICA' ? ' avatar--emp' : ''}" data-av="${(d.id % 6) + 1}" aria-hidden="true">${esc(iniciales(d))}</span>
        <div>
          <p class="antetitulo"><a href="/donantes">Donantes</a> <span aria-hidden="true">›</span> ${d.ref}</p>
          <h1 id="titulo">${esc(nombre)}</h1>
          <p class="ficha-hero__meta">${d.tipo === 'JURIDICA' ? `${ico('building-2')}Empresa o entidad` : `${ico('user')}Persona`} <span aria-hidden="true">·</span> ${esc(d.municipio)} (${esc(d.provincia)})
            ${rec ? `<span class="insignia insignia--sol"><span data-sol="recurrente" data-anios="3"></span>Recurrente</span>` : ''}
            ${racha >= 2 ? `<span class="insignia insignia--neutra">${racha} años seguidos</span>` : ''}
            ${!d.activo ? '<span class="insignia insignia--neutra">Baja · datos bloqueados</span>' : ''}</p>
        </div>
      </div>
      <div class="ficha-hero__acc">${accion}<a class="btn btn--fantasma" href="/donaciones/nueva?donante=${d.id}">${ico('plus')}Nueva donación</a></div>
      ${certAnio && certAnio.total_cent !== base ? `<p class="aviso aviso--sol ficha-hero__aviso" role="note">${ico('triangle-alert')}<span><strong>El certificado ${certAnio.numero} se emitió con ${eur(certAnio.total_cent)}</strong> y ahora el total de ${anio} es ${eur(base)}. Habrá que emitir un certificado rectificativo.</span></p>` : ''}
    </section>

    <div class="ficha2">
      <section class="tarjeta tarjeta--destacada spot sim" aria-labelledby="t-sim" data-entra style="--i:1">
        <h2 id="t-sim" class="etiqueta">${ico('euro')}En ${anio}</h2>
        <p class="cifra-xl"><span class="contador" data-valor="${base / 100}" data-formato="eur"><span class="sr-only">${eur(base)}</span><span aria-hidden="true">${eur(base)}</span></span></p>
        <div class="sim__barras" aria-hidden="true"><span class="sim__ded" id="b-ded"></span><span class="sim__coste" id="b-coste"></span></div>
        <dl class="sim__datos">
          <div><dt><span class="punto punto--ded"></span>Desgrava</dt><dd id="s-ded">${eur(ded)}</dd></div>
          <div><dt><span class="punto punto--coste"></span>Le cuesta de verdad</dt><dd id="s-coste">${eur(base - ded)}</dd></div>
        </dl>
        <div class="campo sim__control">
          <label class="campo__label" for="extra">¿Y si dona algo más este año?</label>
          <input type="range" id="extra" min="0" max="1000" step="10" value="0" aria-describedby="extra-valor">
          <p class="sim__extra" id="extra-valor" aria-live="polite">Sin donaciones extra</p>
        </div>
        <p class="sim__tipo" id="s-tipo">${d.tipo === 'JURIDICA' ? `Impuesto sobre Sociedades: ${rec ? '50' : '40'} %.` : `IRPF: 80 % de los primeros 250 € y ${rec ? '45 % del resto (recurrente)' : '40 % del resto'}.`}</p>
        <p class="aviso sim__rec" id="s-rec" aria-live="polite"></p>
        <p class="nota">Orientativo: no incluye el límite del 15 % de la base liquidable ni deducciones autonómicas.</p>
      </section>

      <section class="tarjeta linea" aria-labelledby="t-linea" data-entra style="--i:2">
        <h2 id="t-linea">Su historia con AFDA</h2>
        <ol class="linea__lista">${linea}</ol>
      </section>

      <section class="tarjeta datos-donante" aria-labelledby="t-datos" data-entra style="--i:3">
        <h2 id="t-datos">Datos del certificado</h2>
        <dl class="datos">
          <div><dt>NIF</dt><dd class="nif"><span id="nif-txt" class="mono">${nifMascara(d.nif)}</span>
            <button type="button" class="btn btn--fantasma btn--icono" id="ver-nif" aria-pressed="false" aria-controls="nif-txt" data-nif="${esc(d.nif)}" data-mascara="${nifMascara(d.nif)}">${ico('eye')}<span class="sr-only">Mostrar el NIF completo</span></button></dd></div>
          <div><dt>Domicilio fiscal</dt><dd>${esc(d.domicilio)}<br>${esc(d.cp)} ${esc(d.municipio)} (${esc(d.provincia)})</dd></div>
          <div><dt>Correo</dt><dd>${d.email ? esc(d.email) : '<span class="sec">No nos lo dio</span>'}</dd></div>
          <div><dt>Privacidad</dt><dd>Versión ${esc(d.privacidad_version || '—')}${d.privacidad_fecha ? `, aceptada el ${fechaLarga(d.privacidad_fecha)}` : ''}</dd></div>
          <div><dt>Donante desde</dt><dd>${fechaLarga(d.creado_en)}</dd></div>
        </dl>
        <p class="acciones-form"><a class="btn btn--fantasma" href="/donantes/${d.id}/exportar">${ico('download')}Exportar sus datos (RGPD)</a></p>
      </section>
    </div>`;
  const script = `<script>
  (() => {
    const S = ${json(sim)};
    const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
    const ded = (b) => S.tipo === 'JURIDICA' ? Math.round(b * (S.rec ? .5 : .4)) : Math.round(Math.min(b, 25000) * .8 + Math.max(0, b - 25000) * (S.rec ? .45 : .4));
    const r = document.getElementById('extra'), sd = document.getElementById('s-ded'), sc = document.getElementById('s-coste'),
          bd = document.getElementById('b-ded'), bc = document.getElementById('b-coste'), ev = document.getElementById('extra-valor'), sr = document.getElementById('s-rec');
    const pinta = () => {
      const extra = +r.value * 100, b = S.base + extra, d = ded(b), c = b - d;
      sd.textContent = fmt.format(d / 100); sc.textContent = fmt.format(c / 100);
      bd.style.setProperty('--w', b ? (d / b * 100) + '%' : '0%'); bc.style.setProperty('--w', b ? (c / b * 100) + '%' : '0%');
      ev.textContent = extra ? 'Con ' + fmt.format(extra / 100) + ' más: total ' + fmt.format(b / 100) + ' en ' + S.anio : 'Sin donaciones extra';
      // Recurrencia del año que viene: necesita donar este año al menos lo del anterior
      if (S.tipo && S.prev > 0 && S.prev >= S.prev2) {
        if (b >= S.prev) { sr.className = 'aviso aviso--exito sim__rec'; sr.innerHTML = '<span><strong>Seguirá siendo recurrente en ' + (S.anio + 1) + '.</strong> Ha igualado o superado lo de ' + (S.anio - 1) + ' (' + fmt.format(S.prev / 100) + ').</span>'; }
        else { sr.className = 'aviso aviso--sol sim__rec'; sr.innerHTML = '<span><strong>Le faltan ' + fmt.format((S.prev - b) / 100) + '</strong> para igualar ' + (S.anio - 1) + ' y desgravar más en ' + (S.anio + 1) + ' por ser recurrente.</span>'; }
        sr.hidden = false;
      } else sr.hidden = true;
    };
    r.addEventListener('input', pinta); pinta();
    const v = document.getElementById('ver-nif'), nt = document.getElementById('nif-txt');
    v.addEventListener('click', () => { const on = v.getAttribute('aria-pressed') !== 'true'; v.setAttribute('aria-pressed', String(on)); nt.textContent = on ? v.dataset.nif : v.dataset.mascara; v.querySelector('.sr-only').textContent = on ? 'Ocultar el NIF' : 'Mostrar el NIF completo'; });
  })();
  </script>`;
  pagina(req, res, { titulo: nombre, ruta: '/donantes', contenido, script });
});

/* ------------------------------ donaciones ------------------------------ */
function formDonacion(req, res, { v = {}, errores = {}, estado = 200 } = {}) {
  const anio = new Date().getFullYear(), mapa = mapaTotales(), min = entidad().importe_minimo_certificado_cent;
  const donantes = db.prepare('SELECT * FROM donantes WHERE activo = 1 ORDER BY apellidos IS NULL, apellidos, nombre').all().map((d) => {
    const t = mapa.get(d.id) || {};
    return { id: d.id, ref: d.ref, n: nombreDonante(d), ini: iniciales(d), av: (d.id % 6) + 1, nif: nifMascara(d.nif), tipo: d.tipo, muni: d.municipio,
      b: `${nombreDonante(d)} ${d.nif} ${d.ref} ${d.municipio}`, a: t[anio] || 0, p1: t[anio - 1] || 0, p2: t[anio - 2] || 0, rec: esRecurrente(t, anio) };
  });
  const nErr = Object.keys(errores).length;
  const err = (k) => `<p class="campo__error" id="${k}-error">${ico('circle-alert')}<span class="campo__error-txt">${esc(errores[k] || '')}</span></p>`;
  const contenido = `
    <section class="cab-donantes cab-donacion" aria-labelledby="titulo" data-entra style="--i:0">
      <div class="aurora"><div class="aurora__capa"></div></div>
      <div><p class="antetitulo">Donaciones · ejercicio ${anio}</p><h1 id="titulo">Nueva donación</h1>
      <p class="lead">Se suma al total del año y al certificado del donante. Verás al momento cuánto desgrava.</p></div>
    </section>
    <div class="donacion">
    <form class="formulario tarjeta donacion__form" method="post" action="/donaciones/nueva" novalidate data-entra style="--i:1">${campoCsrf(req)}
      ${nErr ? `<div class="aviso aviso--error" role="alert" tabindex="-1" id="resumen">${ico('circle-alert')}<p><strong>Revisa ${nErr === 1 ? '1 campo' : `${nErr} campos`}.</strong> ${Object.keys(errores).map((k) => `<a href="#${k === 'donante' ? 'donante' : k}">${esc(errores[k])}</a>`).join(' ')}</p></div>` : ''}
      <div class="campo combo${errores.donante ? ' es-error' : ''}">
        <label class="campo__label" for="donante"><span class="paso" aria-hidden="true">1</span>¿Quién dona?</label>
        <p class="campo__ayuda" id="donante-ayuda">Nombre, NIF, referencia o municipio. Flechas para moverte, Intro para elegir.</p>
        <div class="campo__caja">${ico('search')}<input class="input" id="donante" name="donante" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="opciones"
          autocomplete="off" spellcheck="false" value="${esc(v.donante)}" required aria-describedby="donante-ayuda donante-error"${errores.donante ? ' aria-invalid="true"' : ''}>
        <ul class="combo__lista" id="opciones" role="listbox" aria-label="Donantes que coinciden" hidden></ul></div>
        ${err('donante')}
        <p class="combo__nuevo" id="combo-nuevo" hidden>${ico('user-plus')}<span>¿No está? <a id="alta-link" href="/donantes/nuevo">Dar de alta a «<span id="alta-txt"></span>»</a></span></p>
      </div>

      <div class="campo${errores.importe ? ' es-error' : ''}"><span class="campo__label" id="importe-label"><span class="paso" aria-hidden="true">2</span>¿Cuánto?</span>
        <div class="importes" role="group" aria-labelledby="importe-label">${[10, 25, 50, 100, 250].map((i) => `<button type="button" class="importe" data-importe="${i}" aria-pressed="false"><span class="importe__caja"><span class="importe__cifra">${i} €</span></span></button>`).join('')}</div>
        <label class="sr-only" for="importe">Otro importe en euros</label>
        <div class="campo__caja"><input class="input input--importe" id="importe" name="importe" inputmode="decimal" value="${esc(v.importe)}" placeholder="Otro importe" required aria-describedby="importe-error"${errores.importe ? ' aria-invalid="true"' : ''}><span class="campo__sufijo">€</span></div>
        ${err('importe')}</div>

      <fieldset class="segmentos formas"><legend><span class="paso" aria-hidden="true">3</span>¿Cómo ha llegado?</legend><div class="segmentos__ops">
        ${Object.entries(FORMAS).map(([k, t]) => `<label><input type="radio" name="forma_pago" value="${k}"${(v.forma_pago || 'TRANSFERENCIA') === k ? ' checked' : ''}><span>${ico(ICONO_FORMA[k])}${t}</span></label>`).join('')}</div></fieldset>

      <div class="campo campo--fecha${errores.fecha ? ' es-error' : ''}"><label class="campo__label" for="fecha"><span class="paso" aria-hidden="true">4</span>¿Cuándo?</label>
        <input class="input" type="date" id="fecha" name="fecha" max="${hoyISO()}" min="${anio - 4}-01-01" value="${esc(v.fecha || hoyISO())}" aria-describedby="fecha-error">${err('fecha')}</div>

      <div class="acciones-form"><button class="btn btn--primario btn--lg" type="submit" id="registrar">${ico('check')}Registrar donación</button><a class="btn btn--fantasma" href="/">Cancelar</a></div>
    </form>

    <aside class="tarjeta tarjeta--destacada spot impacto" aria-labelledby="t-impacto" data-entra style="--i:2">
      <h2 id="t-impacto" class="etiqueta">${ico('trending-up')}Así queda</h2>
      <div id="imp-vacio" class="impacto__vacio"><div data-sol="marca" aria-hidden="true"></div><p>Elige donante e importe y aquí verás su total del año, lo que desgrava y si llega al certificado.</p></div>
      <div id="imp-lleno" hidden>
        <div class="impacto__quien"><span class="avatar" id="imp-av" aria-hidden="true"></span><div><p class="impacto__nombre" id="imp-nombre"></p><p class="sec" id="imp-meta"></p></div></div>
        <dl class="impacto__cifras">
          <div><dt>Total en ${anio}</dt><dd><span id="imp-antes" class="impacto__antes"></span> <span aria-hidden="true">→</span> <strong id="imp-total"></strong></dd></div>
          <div><dt>Esta donación desgrava</dt><dd><strong id="imp-ded"></strong></dd></div>
          <div><dt>De verdad le cuesta</dt><dd><strong id="imp-coste"></strong></dd></div>
        </dl>
        <ul class="impacto__checks" id="imp-checks"></ul>
      </div>
      <p class="sr-only" aria-live="polite" id="imp-anuncio"></p>
    </aside>
    </div>`;
  const script = `<script>
  (() => {
    const D = ${json(donantes)}, ANIO = ${anio}, MIN = ${min};
    const $ = (id) => document.getElementById(id);
    const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' }), e = (c) => fmt.format(c / 100);
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
    const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const inp = $('donante'), lista = $('opciones'), nuevo = $('combo-nuevo');
    let elegido = null, activo = -1, vistos = [];
    const ref = (v) => (v.match(/DON-\\d{4}/i) || [])[0];
    const porRef = (r) => D.find((d) => d.ref === (r || '').toUpperCase());
    const abrir = (on) => { lista.hidden = !on; inp.setAttribute('aria-expanded', String(on)); if (!on) { inp.removeAttribute('aria-activedescendant'); activo = -1; } };
    const pintaLista = () => {
      const n = norm(inp.value.trim());
      vistos = n ? D.filter((d) => norm(d.b).includes(n)).slice(0, 7) : D.slice(0, 0);
      lista.innerHTML = vistos.map((d, i) => '<li role="option" id="op-' + i + '" aria-selected="false" data-i="' + i + '"><span class="avatar" data-av="' + d.av + '" aria-hidden="true">' + escH(d.ini) + '</span>'
        + '<span class="combo__txt"><span class="combo__n">' + escH(d.n) + '</span><span class="sec">' + d.ref + ' · ' + d.nif + ' · ' + escH(d.muni) + '</span></span>'
        + (d.a ? '<span class="combo__a">' + e(d.a) + '</span>' : '') + '</li>').join('');
      abrir(vistos.length > 0);
      nuevo.hidden = !(n.length > 2 && !vistos.length);
      if (!nuevo.hidden) { $('alta-txt').textContent = inp.value.trim(); $('alta-link').href = '/donantes/nuevo?nombre=' + encodeURIComponent(inp.value.trim()); }
    };
    const marca = (i) => { activo = i; [...lista.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
      if (i >= 0) { inp.setAttribute('aria-activedescendant', 'op-' + i); lista.children[i].scrollIntoView({ block: 'nearest' }); } };
    const elige = (d) => { elegido = d; inp.value = d.ref + ' · ' + d.n; abrir(false); nuevo.hidden = true; inp.closest('.campo').classList.remove('es-error'); inp.removeAttribute('aria-invalid'); calcula(true); };
    inp.addEventListener('input', () => { elegido = porRef(ref(inp.value)) && inp.value === (porRef(ref(inp.value)).ref + ' · ' + porRef(ref(inp.value)).n) ? porRef(ref(inp.value)) : null; pintaLista(); calcula(); });
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (lista.hidden) pintaLista(); marca(Math.min(activo + 1, vistos.length - 1)); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); marca(Math.max(activo - 1, 0)); }
      else if (ev.key === 'Enter' && !lista.hidden && activo >= 0) { ev.preventDefault(); elige(vistos[activo]); }
      else if (ev.key === 'Escape') abrir(false);
    });
    lista.addEventListener('mousedown', (ev) => ev.preventDefault());
    lista.addEventListener('click', (ev) => { const li = ev.target.closest('[role=option]'); if (li) elige(vistos[+li.dataset.i]); });
    inp.addEventListener('blur', () => setTimeout(() => abrir(false), 120));

    const imp = $('importe');
    const cent = () => { const v = parseFloat((imp.value || '').replace(/\\./g, '').replace(',', '.')); return v > 0 ? Math.round(v * 100) : 0; };
    const ded = (tipo, b, rec) => tipo === 'JURIDICA' ? Math.round(b * (rec ? .5 : .4)) : Math.round(Math.min(b, 25000) * .8 + Math.max(0, b - 25000) * (rec ? .45 : .4));
    let ultimo = '';
    function calcula(anima) {
      const c = cent(), d = elegido;
      document.querySelectorAll('[data-importe]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.importe * 100 === c)));
      if (!d || !c) { $('imp-vacio').hidden = false; $('imp-lleno').hidden = true; return; }
      $('imp-vacio').hidden = true; $('imp-lleno').hidden = false;
      const av = $('imp-av'); av.textContent = d.ini; av.dataset.av = d.av; av.classList.toggle('avatar--emp', d.tipo === 'JURIDICA');
      $('imp-nombre').textContent = d.n; $('imp-meta').textContent = d.ref + ' · ' + (d.tipo === 'JURIDICA' ? 'Empresa' : 'Persona') + (d.rec ? ' · Recurrente' : '');
      const tot = d.a + c, dd = ded(d.tipo, tot, d.rec) - ded(d.tipo, d.a, d.rec);
      $('imp-antes').textContent = e(d.a); $('imp-total').textContent = e(tot); $('imp-ded').textContent = e(dd); $('imp-coste').textContent = e(c - dd);
      const ch = [];
      ch.push(tot >= MIN ? ['ok', 'Llega al certificado ' + ANIO + ' (mínimo ' + e(MIN) + ').'] : ['no', 'Aún no llega al certificado: le faltan ' + e(MIN - tot) + '.']);
      if (d.rec) ch.push(['ok', 'Es recurrente: desgrava ' + (d.tipo === 'JURIDICA' ? 'el 50 %' : 'el 45 % por encima de 250 €') + '.']);
      if (d.p1 > 0 && d.p1 >= d.p2) ch.push(tot >= d.p1 ? ['ok', 'Iguala lo de ' + (ANIO - 1) + ': será recurrente en ' + (ANIO + 1) + '.'] : ['no', 'Le faltan ' + e(d.p1 - tot) + ' para ser recurrente en ' + (ANIO + 1) + '.']);
      $('imp-checks').innerHTML = ch.map(([t, x]) => '<li class="' + t + '"><span class="impacto__ico" aria-hidden="true"></span>' + x + '</li>').join('');
      const clave = d.id + ':' + c;
      if (clave !== ultimo) {
        ultimo = clave; $('imp-anuncio').textContent = 'Total ' + e(tot) + '. Desgrava ' + e(dd) + '.';
        if (AFDA.hayMovimiento()) { const l = $('imp-lleno'); l.classList.remove('late'); void l.offsetWidth; l.classList.add('late'); }
      }
    }
    document.querySelectorAll('[data-importe]').forEach((b) => b.addEventListener('click', () => { imp.value = b.dataset.importe; imp.closest('.campo').classList.remove('es-error'); calcula(); }));
    imp.addEventListener('input', () => calcula());
    const ini = porRef(ref(inp.value)); if (ini) elige(ini); else calcula();
    ${nErr ? "addEventListener('load',()=>$('resumen').focus());" : ''}
  })();
  </script>`;
  pagina(req, res, { titulo: 'Nueva donación', ruta: '/donaciones/nueva', contenido, script, estado });
}
app.get('/donaciones/nueva', auth, (req, res) => {
  const d = req.query.donante ? db.prepare('SELECT * FROM donantes WHERE id = ?').get(Number(req.query.donante)) : null;
  formDonacion(req, res, { v: d ? { donante: `${d.ref} · ${nombreDonante(d)}` } : {} });
});
app.post('/donaciones/nueva', auth, csrf, (req, res) => {
  const v = { donante: String(req.body.donante || '').trim(), importe: String(req.body.importe || '').trim(), fecha: String(req.body.fecha || ''), forma_pago: String(req.body.forma_pago || '') };
  const errores = {};
  const ref = v.donante.match(/DON-\d{4}/i)?.[0]?.toUpperCase();
  const d = ref ? db.prepare('SELECT * FROM donantes WHERE ref = ? AND activo = 1').get(ref) : null;
  if (!d) errores.donante = 'Elige un donante de la lista (escribe su nombre o NIF).';
  const cent = Math.round(parseFloat(v.importe.replace(/\./g, '').replace(',', '.')) * 100);
  if (!(cent > 0)) errores.importe = 'Escribe un importe mayor que 0, por ejemplo 25 o 25,50.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.fecha) || v.fecha > hoyISO()) errores.fecha = 'La fecha no puede ser futura.';
  if (!FORMAS[v.forma_pago]) v.forma_pago = 'TRANSFERENCIA';
  if (Object.keys(errores).length) return formDonacion(req, res, { v, errores, estado: 422 });
  db.prepare('INSERT INTO donaciones (donante_id, fecha, importe_cent, forma_pago) VALUES (?,?,?,?)').run(d.id, v.fecha, cent, v.forma_pago);
  audita(req, 'ALTA_DONACION', `${d.ref} ${cent}`);
  req.session.flash = { tipo: 'exito', titulo: 'Donación registrada', texto: `${eur(cent)} de ${nombreDonante(d)}.` };
  res.redirect(`/donantes/${d.id}`);
});

/* ------------------------------ páginas públicas ------------------------------ */
function publica(res, { titulo, contenido, estilos = '', script = '', estado = 200, cuerpo = '' }) {
  res.status(estado).type('html').send(`<!DOCTYPE html><html lang="es" data-tema="claro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${titulo} · afda · dona</title><meta name="description" content="Dona a AFDA: apoyo a personas con ansiedad y depresión en Aragón. Demo con datos ficticios."><meta name="theme-color" content="#00BBB4">
  <script>(function(){try{var p=JSON.parse(localStorage.getItem('afda-prefs')||'{}'),d=document.documentElement;d.dataset.tema=p.tema&&p.tema!=='sistema'?p.tema:(matchMedia('(prefers-color-scheme: dark)').matches?'oscuro':'claro');if(p.contraste)d.dataset.contraste='alto';d.dataset.texto=p.texto||'100';if(!p.reducir&&matchMedia('(prefers-reduced-motion: no-preference)').matches)d.classList.add('mov')}catch(e){}})();</script>
  <link rel="preload" href="/assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/tokens.css"><link rel="stylesheet" href="/assets/css/base.css"><link rel="stylesheet" href="/assets/css/components.css"><link rel="stylesheet" href="/assets/css/motion.css"><link rel="stylesheet" href="/static/css/app.css?v=${VERSION}">
  ${estilos}</head>
  <body class="publica ${cuerpo}"><a class="saltar" href="#contenido">Saltar al contenido</a>
  <nav class="barra-marca" aria-label="Web de AFDA"><div class="barra-marca__in"><a href="https://asociacionafda.com/">${ico('arrow-left')}Volver a asociacionafda.com</a><span>Demo · datos ficticios</span></div></nav>
  <header class="pub-cab"><a class="marca" href="/inicio" aria-label="afda · dona, inicio"><span class="marca__afda">afda<span class="marca__sol" data-sol="marca"></span></span><span class="marca__sep" aria-hidden="true">·</span><span class="marca__dona">dona</span><span class="insignia insignia--sol marca__prov">Provisional</span></a>
    <nav class="pub-nav" aria-label="Principal"><a href="/inicio#como">Cómo funciona</a><a href="/verificar/-">Verificar certificado</a><a class="btn btn--fantasma" href="/login">${ico('lock')}Área de gestión</a><a class="btn btn--primario" href="/dona">Dona</a><div data-prefs></div></nav></header>
  <main id="contenido" class="amanece" tabindex="-1">${contenido}</main>
  <footer class="pie"><div class="pie__in"><nav aria-label="Información legal"><ul><li><a href="/legal">Aviso legal</a></li><li><a href="/legal">Privacidad</a></li><li><a href="/legal">Cookies</a></li><li><a href="/legal">Accesibilidad</a></li></ul></nav><p>afda · dona · demo con datos ficticios · logo provisional</p></div></footer>
  <script>window.AFDA = window.AFDA || {}; AFDA.comandos = [];</script>
  <script src="/assets/js/iconos.js"></script><script src="/assets/js/sol.js"></script><script src="/assets/js/afda.js"></script>${script}</body></html>`);
}

const MINIMO_DONA = 100; // 1 €
function formDona(req, res, { v = {}, errores = {}, estado = 200 } = {}) {
  const nErr = Object.keys(errores).length;
  const err = (k) => `<p class="campo__error" id="${k}-error">${ico('circle-alert')}<span class="campo__error-txt">${esc(errores[k] || '')}</span></p>`;
  const campo = (id, label, extra = '', ayuda = '') => `<div class="campo${errores[id] ? ' es-error' : ''}"><label class="campo__label" for="${id}">${label}</label>${ayuda ? `<p class="campo__ayuda" id="${id}-ayuda">${ayuda}</p>` : ''}
    <input class="input" id="${id}" name="${id}" value="${esc(v[id])}" ${extra}${errores[id] ? ' aria-invalid="true"' : ''} aria-describedby="${id}-error${ayuda ? ` ${id}-ayuda` : ''}">${err(id)}</div>`;
  const imp = v.importe || '25';
  const contenido = `
  <section class="dona">
    <div class="dona__intro" data-entra style="--i:0">
      <div class="aurora"><div class="aurora__capa"></div></div>
      <p class="antetitulo">Dona a AFDA</p>
      <h1>Tu donación es <span class="subrayado">luz</span> para alguien que hoy no la ve.</h1>
      <p class="lead">AFDA acompaña a personas con ansiedad y depresión en Aragón y a sus familias. Con tu ayuda, más grupos de apoyo y más atención cerca de casa.</p>
      <ul class="dona__ventajas">
        <li>${ico('file-text')}<span><strong>Certificado para la renta</strong> cada enero, sin pedirlo.</span></li>
        <li>${ico('trending-up')}<span><strong>Desgrava hasta el 80 %</strong> de los primeros 250 €.</span></li>
        <li>${ico('shield-check')}<span><strong>Verificable</strong> con un código QR único.</span></li>
      </ul>
    </div>
    <form class="tarjeta dona__form" method="post" action="/dona" novalidate data-entra style="--i:1">${campoCsrf(req)}
      ${nErr ? `<div class="aviso aviso--error" role="alert" tabindex="-1" id="resumen">${ico('circle-alert')}<p><strong>Revisa ${nErr === 1 ? '1 campo' : `${nErr} campos`}.</strong> ${Object.keys(errores).map((k) => `<a href="#${k}">${esc(errores[k])}</a>`).join(' ')}</p></div>` : ''}
      <fieldset class="segmentos frecuencia"><legend>¿Cada cuánto?</legend><div class="segmentos__ops">
        <label><input type="radio" name="frecuencia" value="UNICA"${v.frecuencia !== 'MENSUAL' ? ' checked' : ''}><span>Una vez</span></label>
        <label><input type="radio" name="frecuencia" value="MENSUAL"${v.frecuencia === 'MENSUAL' ? ' checked' : ''}><span>${ico('repeat')}Cada mes</span></label></div></fieldset>
      <fieldset class="importes dona__importes${errores.importe ? ' es-error' : ''}"><legend class="campo__label">¿Cuánto quieres donar?</legend>
        ${[[10, 'Un taller de autoestima'], [25, 'Una sesión de grupo'], [50, 'Un mes de acompañamiento']].map(([n, t]) => `<label class="importe"><input type="radio" name="importe_rapido" value="${n}"${imp === String(n) ? ' checked' : ''}><span class="importe__caja"><span class="importe__cifra">${n} €</span><span class="importe__nota">${t}</span></span></label>`).join('')}
        <label class="importe importe--otro"><input type="radio" name="importe_rapido" value="otro"${['10', '25', '50'].includes(imp) ? '' : ' checked'}><span class="importe__caja"><span class="importe__cifra">Otra</span><span class="importe__nota">Tú decides</span></span></label>
      </fieldset>
      <div class="campo dona__otro${errores.importe ? ' es-error' : ''}"${['10', '25', '50'].includes(imp) && !errores.importe ? ' hidden' : ''}><label class="campo__label" for="importe">Importe</label>
        <div class="campo__caja"><input class="input input--importe" id="importe" name="importe" inputmode="decimal" value="${esc(imp)}" aria-describedby="importe-error"${errores.importe ? ' aria-invalid="true"' : ''}><span class="campo__sufijo">€</span></div>${err('importe')}</div>
      <div class="cuesta" aria-live="polite" id="cuesta">
        <p class="cuesta__fila"><span>Donas</span><strong id="c-dona"></strong></p>
        <p class="cuesta__fila"><span>Hacienda te devuelve</span><strong id="c-dev"></strong></p>
        <p class="cuesta__fila cuesta__fila--total"><span>De verdad te cuesta</span><strong id="c-cuesta"></strong></p>
        <div class="cuesta__barra" aria-hidden="true"><span id="c-b1"></span><span id="c-b2"></span></div>
        <p class="nota" id="c-nota">Persona física, IRPF. Orientativo; el límite es el 15 % de tu base liquidable.</p>
      </div>

      <h2 class="dona__h2">Tus datos para el certificado</h2>
      <p class="campo__ayuda">La Ley 49/2002 pide NIF, nombre y domicilio para que puedas desgravar.</p>
      <div class="rejilla-2">
        ${campo('nombre', 'Nombre', 'required autocomplete="given-name"')}
        ${campo('apellidos', 'Apellidos', 'required autocomplete="family-name"')}
        <div class="campo${errores.nif ? ' es-error' : ''}"><label class="campo__label" for="nif">NIF o NIE</label>
          <div class="campo__caja">${ico('shield-check')}<input class="input" id="nif" name="nif" data-nif autocomplete="off" spellcheck="false" value="${esc(v.nif)}" required aria-describedby="nif-error nif-ok"${errores.nif ? ' aria-invalid="true"' : ''}></div>
          <p class="campo__error" id="nif-error">${ico('circle-alert')}<span class="campo__error-txt">${esc(errores.nif || '')}</span></p><p class="campo__ok" id="nif-ok" data-nif-ok aria-live="polite"></p></div>
        ${campo('email', 'Correo electrónico', 'type="email" required autocomplete="email"', 'Te enviaremos el justificante y el certificado.')}
        ${campo('domicilio', 'Domicilio', 'required autocomplete="street-address"')}
        ${campo('cp', 'Código postal', 'required inputmode="numeric" maxlength="5" autocomplete="postal-code"')}
        ${campo('municipio', 'Municipio', 'required autocomplete="address-level2"')}
        <div class="campo"><label class="campo__label" for="provincia">Provincia</label><select class="select" id="provincia" name="provincia" autocomplete="address-level1">${PROVINCIAS.map((x) => `<option${(v.provincia || 'Zaragoza') === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
      </div>
      <div class="aviso">${ico('info')}<p><strong>Protección de datos.</strong> Responsable: AFDA. Finalidad: gestionar tu donación y emitir tu certificado fiscal. Legitimación: tu consentimiento y obligaciones legales (modelo 182). Puedes ejercer tus derechos escribiendo a AFDA. <a href="/legal">Más información</a>.</p></div>
      <div class="campo${errores.privacidad ? ' es-error' : ''}"><label class="casilla"><input type="checkbox" id="privacidad" name="privacidad" value="1"${v.privacidad ? ' checked' : ''} aria-describedby="privacidad-error"><span>He leído y acepto la información de privacidad.</span></label>${err('privacidad')}</div>
      <p class="aviso aviso--sol">${ico('info')}<span><strong>Demo:</strong> no se cobra nada ni se piden datos de pago. En producción, aquí entraría la pasarela de pago del banco.</span></p>
      <button class="btn btn--primario btn--lg btn--bloque dona__enviar" type="submit">${ico('check')}<span id="enviar-txt">Donar 25 €</span></button>
    </form>
  </section>`;
  const script = `<script>
  (() => {
    const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' }), e = (c) => fmt.format(c / 100);
    const imp = document.getElementById('importe'), otro = document.querySelector('.dona__otro');
    const cents = () => { const v = parseFloat((imp.value || '').replace(/\\./g, '').replace(',', '.')); return v > 0 ? Math.round(v * 100) : 0; };
    const pinta = () => {
      const mens = document.querySelector('[name=frecuencia]:checked').value === 'MENSUAL', c = cents(), anual = mens ? c * 12 : c;
      const ded = Math.round(Math.min(anual, 25000) * .8 + Math.max(0, anual - 25000) * .4);
      document.getElementById('c-dona').textContent = c ? e(anual) + (mens ? ' al año' : '') : '—';
      document.getElementById('c-dev').textContent = c ? e(ded) : '—';
      document.getElementById('c-cuesta').textContent = c ? e(anual - ded) : '—';
      document.getElementById('c-b1').style.setProperty('--w', anual ? (ded / anual * 100) + '%' : '0%');
      document.getElementById('c-b2').style.setProperty('--w', anual ? ((anual - ded) / anual * 100) + '%' : '0%');
      document.getElementById('enviar-txt').textContent = c ? 'Donar ' + e(c) + (mens ? ' al mes' : '') : 'Donar';
    };
    document.querySelectorAll('[name=importe_rapido]').forEach((r) => r.addEventListener('change', () => {
      if (r.value === 'otro') { otro.hidden = false; imp.value = ''; imp.focus(); } else { otro.hidden = true; imp.value = r.value; }
      pinta();
    }));
    document.querySelectorAll('[name=frecuencia]').forEach((r) => r.addEventListener('change', pinta));
    imp.addEventListener('input', pinta); pinta();
    ${nErr ? "addEventListener('load',()=>document.getElementById('resumen').focus());" : ''}
  })();
  </script>`;
  publica(res, { titulo: 'Dona a AFDA', contenido, script, estado });
}
app.get('/dona', (req, res) => formDona(req, res, { v: { importe: /^\d{1,5}$/.test(String(req.query.importe || '')) ? String(req.query.importe) : '' } }));
app.post('/dona', csrf, (req, res) => {
  const v = Object.fromEntries(['frecuencia', 'importe', 'nombre', 'apellidos', 'nif', 'email', 'domicilio', 'cp', 'municipio', 'provincia', 'privacidad'].map((k) => [k, String(req.body[k] ?? '').trim()]));
  if (!v.importe && /^\d+$/.test(String(req.body.importe_rapido))) v.importe = String(req.body.importe_rapido);
  const errores = {};
  const cent = Math.round(parseFloat(v.importe.replace(/\./g, '').replace(',', '.')) * 100);
  if (!(cent >= MINIMO_DONA)) errores.importe = 'Escribe un importe de al menos 1 €.';
  else if (cent > 1000000) errores.importe = 'Para donaciones de más de 10.000 € escríbenos y lo gestionamos contigo.';
  if (!v.nombre) errores.nombre = 'Escribe tu nombre.';
  if (!v.apellidos) errores.apellidos = 'Escribe tus apellidos.';
  const r = validarNif(v.nif);
  if (!r.ok) errores.nif = r.msg;
  else if (r.tipo === 'CIF') errores.nif = 'Este formulario es para personas. Si eres una empresa, escríbenos.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errores.email = 'Revisa el correo: le falta la @ o el dominio.';
  if (!v.domicilio) errores.domicilio = 'Escribe tu domicilio: lo pide el certificado.';
  if (!/^\d{5}$/.test(v.cp)) errores.cp = 'El código postal tiene 5 números.';
  if (!v.municipio) errores.municipio = 'Escribe tu municipio.';
  if (!v.privacidad) errores.privacidad = 'Marca la casilla para que podamos guardar tus datos.';
  if (Object.keys(errores).length) return formDona(req, res, { v, errores, estado: 422 });
  let d = db.prepare('SELECT * FROM donantes WHERE nif = ?').get(r.limpio);
  if (!d) {
    const n = db.prepare('SELECT MAX(id) m FROM donantes').get().m + 1;
    const info = db.prepare(`INSERT INTO donantes (ref, tipo, nombre, apellidos, nif, domicilio, cp, municipio, provincia, email, privacidad_version, privacidad_fecha, activo, creado_en) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(`DON-${String(n).padStart(4, '0')}`, 'FISICA', v.nombre, v.apellidos, r.limpio, v.domicilio, v.cp, v.municipio, PROVINCIAS.includes(v.provincia) ? v.provincia : 'Otra', v.email, '1.1', hoyISO(), hoyISO());
    d = db.prepare('SELECT * FROM donantes WHERE id = ?').get(info.lastInsertRowid);
  }
  db.prepare('INSERT INTO donaciones (donante_id, fecha, importe_cent, forma_pago) VALUES (?,?,?,?)').run(d.id, hoyISO(), cent, 'TARJETA');
  db.prepare('INSERT INTO auditoria (usuario_id, accion, detalle) VALUES (NULL, ?, ?)').run('DONACION_WEB', `${d.ref} ${cent}${v.frecuencia === 'MENSUAL' ? ' mensual' : ''}`);
  req.session.gracias = { nombre: v.nombre, cent, mensual: v.frecuencia === 'MENSUAL' };
  res.redirect(303, '/dona/gracias');
});
app.get('/dona/gracias', (req, res) => {
  const g = req.session.gracias; if (!g) return res.redirect('/dona');
  const anual = g.mensual ? g.cent * 12 : g.cent, ded = deduccion('FISICA', anual, false);
  const contenido = `<section class="gracias"><div class="aurora"><div class="aurora__capa"></div></div>
    <div class="gracias__caja">
      <div class="gracias__sol" data-sol="verificado" aria-hidden="true"></div>
      <h1>Gracias, ${esc(g.nombre)}.</h1>
      <p class="lead">Tu donación de <strong>${eur(g.cent)}${g.mensual ? ' al mes' : ''}</strong> ya es luz para alguien. En enero te llegará el certificado para la renta.</p>
      <p class="gracias__cifra">Hacienda te devolverá unos <strong>${eur(ded)}</strong>${g.mensual ? ' al año' : ''}.</p>
      <p class="acciones-form" style="justify-content:center"><a class="btn btn--primario btn--lg" href="/inicio">${ico('house')}Volver al inicio</a><a class="btn btn--fantasma" href="/dona">Hacer otra donación</a></p>
      <p class="nota">Demo: no se ha cobrado nada.</p>
    </div></section>`;
  publica(res, { titulo: 'Gracias', contenido });
});

/* ------------------------------ landing ------------------------------ */
app.get('/inicio', (req, res) => {
  const anio = new Date().getFullYear(), A = String(anio);
  const meses = Array(12).fill(0);
  for (const r of db.prepare(`SELECT CAST(substr(fecha,6,2) AS INT) m, SUM(importe_cent) s FROM donaciones WHERE substr(fecha,1,4) = ? GROUP BY m`).all(A)) meses[r.m - 1] = Math.round(r.s / 100);
  const total = db.prepare('SELECT COALESCE(SUM(importe_cent),0) s FROM donaciones WHERE substr(fecha,1,4) = ?').get(A).s;
  const personas = db.prepare('SELECT COUNT(DISTINCT donante_id) n FROM donaciones WHERE substr(fecha,1,4) = ?').get(A).n;
  const certs = db.prepare('SELECT COUNT(*) n FROM certificados').get().n;
  const mejor = meses.indexOf(Math.max(...meses));
  const cont = (v, txt, fmt = '') => `<span class="contador" data-valor="${v}"${fmt ? ` data-formato="${fmt}"` : ''}><span class="sr-only">${txt}</span><span aria-hidden="true">${txt}</span></span>`;
  const contenido = `
  <section class="lp-hero" aria-labelledby="lp-titulo">
    <div class="aurora"><div class="aurora__capa"></div></div>
    <div class="lp-hero__txt" data-entra style="--i:0">
      <p class="antetitulo">AFDA · Asociación de apoyo a personas con ansiedad y depresión · Aragón</p>
      <h1 id="lp-titulo">Cada donación es <span class="subrayado">luz</span> para alguien.</h1>
      <p class="lead">Dona en un minuto, desgrava hasta el 80 % y recibe tu certificado para la renta sin pedirlo. Y si eres de AFDA, emite todos los certificados del año en un clic.</p>
      <div class="lp-hero__cta">
        <a class="btn btn--primario btn--lg" href="/dona">${ico('euro')}Dona ahora</a>
        <a class="btn btn--fantasma btn--lg" href="/login">${ico('lock')}Soy de AFDA</a>
      </div>
      <p class="lp-hero__confianza">${ico('shield-check')}Certificados conformes al art. 24 de la Ley 49/2002 · verificables con QR</p>
    </div>
    <div class="lp-sol" data-entra style="--i:1" aria-hidden="true"><div data-sol="marca"></div></div>
  </section>

  <section class="lp-cifras" aria-label="${anio} en cifras" data-entra style="--i:2">
    <div><dt>Recaudado en ${anio}</dt><dd>${cont(total / 100, eur(total), 'eur')}</dd></div>
    <div><dt>Personas donantes</dt><dd>${cont(personas, num(personas))}</dd></div>
    <div><dt>Certificados emitidos</dt><dd>${cont(certs, num(certs))}</dd></div>
    <p class="lp-cifras__nota">Datos ficticios de demostración.</p>
  </section>

  <section class="lp-sec lp-como" id="como" aria-labelledby="t-como">
    <p class="antetitulo">Cómo funciona</p>
    <h2 id="t-como">De tu donación al certificado, sin papeleo</h2>
    <ol class="lp-pasos">
      <li style="--i:0"><span class="lp-pasos__n" aria-hidden="true">1</span>${ico('euro')}<h3>Donas</h3><p>Una vez o cada mes, la cantidad que tú quieras. Con tu NIF y domicilio, nada más.</p></li>
      <li style="--i:1"><span class="lp-pasos__n" aria-hidden="true">2</span>${ico('file-text')}<h3>AFDA certifica</h3><p>Con un clic, cada certificado sale con número correlativo, sello y todos los datos del art. 24.</p></li>
      <li style="--i:2"><span class="lp-pasos__n" aria-hidden="true">3</span>${ico('shield-check')}<h3>Cualquiera lo verifica</h3><p>El QR lleva a una página que comprueba que nadie lo ha tocado desde que se emitió.</p></li>
    </ol>
  </section>

  <section class="lp-sec lp-calc" aria-labelledby="t-calc">
    <div class="lp-calc__txt">
      <p class="antetitulo">Tu bolsillo</p>
      <h2 id="t-calc">Donar cuesta menos de lo que crees</h2>
      <p>Hacienda te devuelve el 80 % de los primeros 250 € que dones en el año. Mueve el control y mira.</p>
      <label class="campo__label" for="lp-rango">Si donas al año…</label>
      <input type="range" id="lp-rango" min="10" max="600" step="5" value="150" aria-describedby="lp-res">
    </div>
    <div class="lp-calc__res tarjeta tarjeta--destacada" id="lp-res" aria-live="polite">
      <p class="lp-calc__dona"><span id="lp-dona">150 €</span></p>
      <p class="lp-calc__linea">Hacienda te devuelve <strong id="lp-dev">120 €</strong></p>
      <p class="lp-calc__linea lp-calc__linea--fin">De verdad te cuesta <strong id="lp-cuesta">30 €</strong></p>
      <div class="cuesta__barra" aria-hidden="true"><span id="lp-b1"></span><span id="lp-b2"></span></div>
      <a class="btn btn--primario btn--bloque" href="/dona" id="lp-ir">Donar 150 €</a>
    </div>
  </section>

  <section class="lp-sec lp-anio" aria-labelledby="t-anio">
    <figure class="lp-anio__sol"><div data-sol="meses" data-valores="${meses.join(',')}" data-actual="${new Date().getMonth()}" data-label="Donaciones de ${anio} por mes: el rayo más largo es ${MESES_NOMBRE[mejor]}."></div></figure>
    <div>
      <p class="antetitulo">${anio}, mes a mes</p>
      <h2 id="t-anio">Así ha brillado el año</h2>
      <p>Cada rayo es un mes: cuanto más largo, más donaciones. El que más brilló fue <strong>${MESES_NOMBRE[mejor]}</strong>. Gracias a cada persona que puso su rayo.</p>
      <a class="btn btn--fantasma" href="/dona">${ico('plus')}Pon tu rayo en ${MESES_NOMBRE[new Date().getMonth()]}</a>
    </div>
  </section>

  <section class="lp-sec lp-afda" aria-labelledby="t-afda">
    <p class="antetitulo">Para el equipo de AFDA</p>
    <h2 id="t-afda">Lo que antes llevaba semanas, ahora lleva una mañana</h2>
    <ul class="lp-rejilla">
      <li>${ico('files')}<h3>Todos los certificados, en un clic</h3><p>Emisión en lote con comprobación del art. 24 y número correlativo.</p></li>
      <li>${ico('repeat')}<h3>Recurrentes, al día</h3><p>Detecta quién desgrava el 45 % y quién está a punto de serlo.</p></li>
      <li>${ico('download')}<h3>Preparar el modelo 182</h3><p>Revisa los donativos del año por donante y descarga los datos en CSV.</p></li>
      <li>${ico('accessibility')}<h3>Accesible de verdad</h3><p>Teclado, lector de pantalla, alto contraste, texto grande y modo oscuro.</p></li>
    </ul>
  </section>

  <section class="lp-sec lp-verif" aria-labelledby="t-verif">
    <div><h2 id="t-verif">¿Te han dado un certificado?</h2><p>Pega su código o el enlace del QR y comprueba al momento si es auténtico.</p></div>
    <form class="verif__otro" action="/verificar" method="get" role="search">
      <label class="sr-only" for="lp-codigo">Código de verificación</label>
      <input class="input" id="lp-codigo" name="codigo" placeholder="Código o enlace" autocomplete="off" spellcheck="false">
      <button class="btn btn--primario" type="submit">${ico('shield-check')}Verificar</button>
    </form>
  </section>

  <section class="lp-final" aria-labelledby="t-final">
    <div class="aurora"><div class="aurora__capa"></div></div>
    <div data-sol="marca" class="lp-final__sol" aria-hidden="true"></div>
    <h2 id="t-final">Hoy alguien necesita un poco de luz.</h2>
    <a class="btn btn--primario btn--lg" href="/dona">${ico('euro')}Dona a AFDA</a>
  </section>`;
  const script = `<script>
  (() => {
    const r = document.getElementById('lp-rango'), f = (n) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' }).format(n) + ' €';
    const pinta = () => { const v = +r.value, d = Math.min(v, 250) * .8 + Math.max(0, v - 250) * .4, c = v - d;
      document.getElementById('lp-dona').textContent = f(v); document.getElementById('lp-dev').textContent = f(d); document.getElementById('lp-cuesta').textContent = f(c);
      document.getElementById('lp-b1').style.setProperty('--w', (d / v * 100) + '%'); document.getElementById('lp-b2').style.setProperty('--w', (c / v * 100) + '%');
      const ir = document.getElementById('lp-ir'); ir.textContent = 'Donar ' + f(v); ir.href = '/dona?importe=' + v; };
    r.addEventListener('input', pinta); pinta();
    // Las secciones aparecen al entrar en pantalla
    if (AFDA.hayMovimiento() && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
      document.querySelectorAll('.lp-sec, .lp-final').forEach((s) => { s.classList.add('por-ver'); io.observe(s); });
    }
  })();
  </script>`;
  publica(res, { titulo: 'Cada donación es luz', contenido, script, cuerpo: 'lp' });
});

/* ------------------------------ legal ------------------------------ */
app.get('/legal', (req, res) => res.type('html').send(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Información legal · afda · dona</title>
  <link rel="stylesheet" href="/assets/css/tokens.css"><link rel="stylesheet" href="/assets/css/base.css"><link rel="stylesheet" href="/assets/css/components.css"></head>
  <body><main class="contenido" id="contenido" style="max-width:72ch"><p><a href="/">Volver</a></p><h1>Información legal</h1>
  <h2 id="aviso">Aviso legal</h2><p>Demo del hackathon con datos ficticios. No es un servicio de AFDA.</p>
  <h2 id="privacidad">Privacidad</h2><p>Los datos de donantes se usan para gestionar donaciones, emitir certificados (Ley 49/2002) y presentar el modelo 182. Se conservan mientras haya obligación legal.</p>
  <h2 id="cookies">Cookies</h2><p>Solo una cookie técnica de sesión (<code>afda.sid</code>) y tus preferencias de accesibilidad en este navegador. Sin analítica ni terceros.</p>
  <h2 id="accesibilidad">Accesibilidad</h2><p>Objetivo WCAG 2.1 AA: teclado completo, foco visible, modo oscuro, alto contraste, tamaño de texto y reducción de movimiento.</p></main></body></html>`));

/* ------------------------------ estilos de las pantallas nuevas ------------------------------ */
/* Los estilos de estas pantallas viven en src/public/css/app.css */


app.use((req, res) => (req.session.usuario
  ? pagina(req, res, { titulo: 'No encontrado', ruta: '', estado: 404, contenido: '<h1>Esta página no existe</h1><p><a href="/">Volver al panel</a></p>' })
  : res.redirect('/login')));

app.listen(PUERTO, () => console.log(`afda · dona en http://localhost:${PUERTO}  (gestion@afda-demo.test / Demo-Gestion-2026!)`));
