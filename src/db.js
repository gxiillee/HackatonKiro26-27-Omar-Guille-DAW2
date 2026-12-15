// afda · dona — Base de datos SQLite (módulo nativo node:sqlite, sin compilar nada).
// Crea el esquema y, si la base está vacía, carga los datos ficticios de data/demo.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import bcrypt from 'bcryptjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const rutaBD = join(raiz, 'data', 'afda-dona.db');
const demo = (f) => JSON.parse(readFileSync(join(raiz, 'data', 'demo', f), 'utf8'));

export function abrir({ reset = false } = {}) {
  mkdirSync(join(raiz, 'data'), { recursive: true });
  if (reset && existsSync(rutaBD)) rmSync(rutaBD);
  const db = new DatabaseSync(rutaBD);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS entidad (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      denominacion TEXT NOT NULL, nif TEXT NOT NULL, acogida_ley_49_2002 INTEGER NOT NULL,
      domicilio TEXT NOT NULL, cp TEXT NOT NULL, municipio TEXT NOT NULL, provincia TEXT NOT NULL,
      firmante_nombre TEXT NOT NULL, firmante_cargo TEXT NOT NULL, importe_minimo_certificado_cent INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, nombre TEXT NOT NULL,
      rol TEXT NOT NULL CHECK (rol IN ('ADMIN','GESTION')), hash TEXT NOT NULL,
      fallos INTEGER NOT NULL DEFAULT 0, bloqueado_hasta INTEGER
    );
    CREATE TABLE IF NOT EXISTS donantes (
      id INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL, tipo TEXT NOT NULL CHECK (tipo IN ('FISICA','JURIDICA')),
      nombre TEXT NOT NULL, apellidos TEXT, nif TEXT UNIQUE NOT NULL,
      domicilio TEXT NOT NULL, cp TEXT NOT NULL, municipio TEXT NOT NULL, provincia TEXT NOT NULL,
      email TEXT, privacidad_version TEXT, privacidad_fecha TEXT, activo INTEGER NOT NULL DEFAULT 1, creado_en TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS donaciones (
      id INTEGER PRIMARY KEY, donante_id INTEGER NOT NULL REFERENCES donantes(id),
      fecha TEXT NOT NULL, importe_cent INTEGER NOT NULL CHECK (importe_cent > 0),
      forma_pago TEXT NOT NULL, periodica_id INTEGER
    );
    CREATE INDEX IF NOT EXISTS ix_donaciones_donante_fecha ON donaciones (donante_id, fecha);
    CREATE TABLE IF NOT EXISTS certificados (
      id INTEGER PRIMARY KEY, numero TEXT UNIQUE NOT NULL, ejercicio INTEGER NOT NULL,
      donante_id INTEGER NOT NULL REFERENCES donantes(id), total_cent INTEGER NOT NULL,
      codigo TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, snapshot TEXT NOT NULL,
      emitido_en TEXT NOT NULL, emitido_por INTEGER REFERENCES usuarios(id),
      UNIQUE (ejercicio, donante_id)
    );
    CREATE TABLE IF NOT EXISTS auditoria (
      id INTEGER PRIMARY KEY, usuario_id INTEGER, accion TEXT NOT NULL, detalle TEXT, fecha TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  const vacia = db.prepare('SELECT COUNT(*) AS n FROM donantes').get().n === 0;
  if (vacia) sembrar(db);
  return db;
}

function sembrar(db) {
  const e = demo('entidad.json');
  db.prepare(`INSERT INTO entidad VALUES (1,?,?,?,?,?,?,?,?,?,?)`).run(
    e.denominacion, e.nif, e.acogida_ley_49_2002, e.domicilio, e.cp, e.municipio, e.provincia,
    e.firmante_nombre, e.firmante_cargo, e.importe_minimo_certificado_cent);
  const insU = db.prepare('INSERT INTO usuarios (email, nombre, rol, hash) VALUES (?,?,?,?)');
  for (const u of demo('usuarios.json')) insU.run(u.email, u.nombre, u.rol, bcrypt.hashSync(u.password_demo, 10));
  const insD = db.prepare(`INSERT INTO donantes VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insN = db.prepare('INSERT INTO donaciones VALUES (?,?,?,?,?,?)');
  db.exec('BEGIN');
  for (const d of demo('donantes.json'))
    insD.run(d.id, d.ref, d.tipo, d.nombre, d.apellidos ?? null, d.nif, d.domicilio, d.cp, d.municipio, d.provincia,
      d.email ?? null, d.privacidad_version ?? null, d.privacidad_fecha ?? null, d.activo, d.creado_en);
  for (const n of demo('donaciones.json')) insN.run(n.id, n.donante_id, n.fecha, n.importe_cent, n.forma_pago, n.periodica_id ?? null);
  db.exec('COMMIT');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = abrir({ reset: process.argv.includes('--reset') });
  const n = db.prepare('SELECT (SELECT COUNT(*) FROM donantes) d, (SELECT COUNT(*) FROM donaciones) n').get();
  console.log(`Base lista en data/afda-dona.db: ${n.d} donantes, ${n.n} donaciones.`);
}
