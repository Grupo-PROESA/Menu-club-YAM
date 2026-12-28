// Resumen de comidas por colaborador (mis_comidas) a partir del historial por quincena.
// Correr: cd tests && node --test historial.test.js   (no necesita el emulador)
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const fuente = (n) => html.match(new RegExp(`function ${n}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`))[0];
// eslint-disable-next-line no-new-func
const { resumenComidas } = new Function(fuente('orderDocId') + fuente('resumenComidas') + '\nreturn { resumenComidas };')();

const historial = {
  '2026-10-Q1': { '1108': { nombre: 'A', comidas: 1 }, '15': { nombre: 'B', comidas: 4 }, _cortesias: [{ nombre: 'C', comidas: 1 }] },
  '2026-10-Q2': { '1108': { nombre: 'A', comidas: 2 }, '5a': { nombre: 'D', comidas: 1 } },
  '2026-9-Q2': { '0015': { nombre: 'B', comidas: 2 } },
};

test('suma las comidas de cada quincena del colaborador', () => {
  assert.deepStrictEqual(resumenComidas(historial, '1108'), { '2026-10-Q1': 1, '2026-10-Q2': 2 });
});

test('reconoce el numero con ceros a la izquierda o en minusculas', () => {
  assert.deepStrictEqual(resumenComidas(historial, '15'), { '2026-10-Q1': 4, '2026-9-Q2': 2 });
  assert.deepStrictEqual(resumenComidas(historial, '5A'), { '2026-10-Q2': 1 });
});

test('no incluye cortesias ni a otras personas', () => {
  assert.deepStrictEqual(resumenComidas(historial, '999'), {});
});

// --- Archivar por dia (28 dic 2026): pedidos que mezclaron noviembre con esta semana ---
const { cargar, menuDic, pedidos, copia } = require('./cargar');
const f = cargar();

test('archiva los días de semanas anteriores en la quincena de SU fecha, no la de la última actualización', () => {
  const h = {};
  const tocadas = f.archivarEn(h, copia([pedidos.noviembre, pedidos.nuevo, pedidos.deHoy]), '2026-12-28');
  assert.deepStrictEqual([...tocadas], ['2026-11-Q2']);
  assert.strictEqual(h['2026-11-Q2']['11'].comidas, 2);
  assert.strictEqual(h['2026-11-Q2']['12'].comidas, 1);   // el lunes 16 nov apartado en anteriores
  assert.strictEqual(h['2026-11-Q2']['13'], undefined);   // lo de hoy no se archiva
  assert.deepStrictEqual(h['2026-11-Q2']['11'].pedidos.map(p => Object.keys(p.detalle)[0]), ['Martes', 'Jueves']);
});

test('después de archivar, el pedido conserva solo los días de esta semana', () => {
  assert.strictEqual(f.quitarArchivados(copia(pedidos.noviembre), menuDic, '2026-12-28'), null);
  const resto = f.quitarArchivados(copia(pedidos.nuevo), menuDic, '2026-12-28');
  assert.deepStrictEqual(resto.detalle, { Lunes: 1, Viernes: 1 });
  assert.deepStrictEqual(resto.fechas, { Lunes: '2026-12-28', Viernes: '2027-01-01' });
  assert.strictEqual(resto.anteriores, undefined);
  assert.strictEqual(resto.total, 2);
});

test('el pedido mezclado (sin fechas) no se archiva ni se borra: espera a que el admin elija la semana', () => {
  const h = {};
  f.archivarEn(h, copia([pedidos.mezclado]), '2026-12-28');
  assert.deepStrictEqual(h, {});
  const resto = f.quitarArchivados(copia(pedidos.mezclado), menuDic, '2026-12-28');
  assert.deepStrictEqual(resto.detalle, { Lunes: 1, Martes: 1, Miercoles: 1 });
  assert.deepStrictEqual(resto.fechas, {});
});

test('el admin elige la semana de cada día: los de noviembre se apartan y lo de esta semana se queda', () => {
  const o = f.fecharDias(copia(pedidos.mezclado), { Lunes: '2026-11-16', Martes: '2026-11-16', Miercoles: '2026-12-28' });
  const r = f.separarAnteriores(o, menuDic);
  assert.deepStrictEqual(r.detalle, { Miercoles: 1 });
  assert.deepStrictEqual(r.fechas, { Miercoles: '2026-12-30' });
  assert.deepStrictEqual(r.anteriores.map(a => a.fecha), ['2026-11-16', '2026-11-17']);
  assert.strictEqual(r.total, 1);
  const h = {};
  f.archivarEn(h, [r], '2026-12-28');
  assert.strictEqual(h['2026-11-Q2']['10'].comidas, 2);
});

test('al volver a pedir con un pedido viejo, los días de noviembre se apartan en lugar de mezclarse', () => {
  const r = f.separarAnteriores(copia(pedidos.noviembre), menuDic);
  assert.deepStrictEqual(r.detalle, {});
  assert.deepStrictEqual(r.anteriores, [
    { dia: 'Martes', fecha: '2026-11-17', cantidad: 1, opcion: '' },
    { dia: 'Jueves', fecha: '2026-11-19', cantidad: 1, opcion: '' },
  ]);
  // Ya no bloquea pedir el martes de esta semana
  assert.ok(!('Martes' in r.detalle));
});

test('la semana que cruza de año se reparte entre la 2a quincena de diciembre y la 1a de enero', () => {
  const h = {};
  f.archivarEn(h, copia([pedidos.nuevo]), '2027-01-04');
  assert.strictEqual(h['2026-12-Q2']['12'].comidas, 1);   // lunes 28 dic
  assert.strictEqual(h['2027-1-Q1']['12'].comidas, 1);    // viernes 1 ene 2027
  assert.strictEqual(h['2026-11-Q2']['12'].comidas, 1);   // lunes 16 nov (anteriores)
});
