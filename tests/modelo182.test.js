import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { resumen182, csv182 } from '../src/modelo182.js';

test('Agrupa por ejercicio y donante, incluidos importes pequeños y bajas', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`
    CREATE TABLE donantes(id, nombre, apellidos, nif, tipo, cp, provincia, municipio, domicilio, activo);
    CREATE TABLE donaciones(donante_id, fecha, importe_cent);
    INSERT INTO donantes VALUES
      (1,'Ana','Ruiz','12345678Z','FISICA','50001','Zaragoza','Zaragoza','Calle A',1),
      (2,'=Demo; "B"',NULL,'incorrecto','JURIDICA','00000','Otra','Demo','',0);
    INSERT INTO donaciones VALUES
      (1,'2024-01-01',1000), (1,'2025-12-31',1100), (1,'2026-01-01',1501),
      (1,'2026-12-31',1050), (2,'2026-03-01',99), (1,'2027-01-01',5000);
  `);
  const datos = resumen182(db, 2026);
  assert.equal(datos.filas.length, 2);
  assert.equal(datos.donativos, 3);
  assert.equal(datos.total, 2650);
  assert.equal(datos.pendientes, 1);
  assert.equal(datos.filas.find(d => d.id === 1).recurrente, true);
  assert.equal(resumen182(db, 2023).filas.length, 0);
  const csv = csv182(datos, { nif: 'DEMO' });
  assert.equal(csv.trim().split('\r\n').length, 3);
  assert.ok(csv.includes('"25,51";"Sí"'));
  assert.ok(csv.includes('"0,99";"No";"NIF, código postal, domicilio"'));
  assert.ok(csv.includes(`"'=Demo; ""B"""`));
});
