// Fecha real de cada día del menú, con cruce de mes y de año (menú del 28 dic 2026 al 1 ene 2027).
// Correr: cd tests && node --test fechas.test.js   (no necesita el emulador)
const { test } = require('node:test');
const assert = require('node:assert');
const { cargar, menuDic } = require('./cargar');

const f = cargar([], { menuData: menuDic });

test('el viernes 1 de un menú de diciembre es del 1 de enero del año siguiente', () => {
  assert.deepStrictEqual(f.fechasMenu(menuDic), {
    Lunes: '2026-12-28', Martes: '2026-12-29', Miercoles: '2026-12-30', Jueves: '2026-12-31', Viernes: '2027-01-01',
  });
  assert.deepStrictEqual(f.diasMalFechados(menuDic), []);
});

test('la tarjeta del día 1 dice Enero, no Diciembre', () => {
  assert.strictEqual(f.getDisplayMonth(1, menuDic), 'Enero');
  assert.strictEqual(f.getDisplayMonth(28, menuDic), 'Diciembre');
});

test('el lunes 28 dic el viernes 1 ene no ha pasado (se puede cancelar)', () => {
  const lunes = new Date(2026, 11, 28, 10);
  assert.strictEqual(f.diaYaPaso('Viernes', lunes), false);
  assert.strictEqual(f.diaYaPaso('Jueves', lunes), false);
  assert.strictEqual(f.diaYaPaso('Lunes', new Date(2026, 11, 29, 10)), true);
  assert.strictEqual(f.diaYaPaso('Viernes', new Date(2027, 0, 1, 13)), true);
});

test('si el admin captura el año o el mes del último día, se detecta', () => {
  assert.deepStrictEqual(f.diasMalFechados({ ...menuDic, anio: 2027 }).length, 5);
  assert.ok(f.diasMalFechados({ ...menuDic, mes: 'Enero' }).length > 0);
});
