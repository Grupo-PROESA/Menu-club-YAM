// "Pedidos de hoy" en el panel de admin: total, platillos, personas y cortesías del día.
// Correr: cd tests && node --test pedidos-hoy.test.js   (no necesita el emulador)
const { test } = require('node:test');
const assert = require('node:assert');
const { cargar, menuDic, pedidos, copia } = require('./cargar');

function resumen(menuData, ordersData, cortesiasData, fecha) {
  return cargar(['resumenHoy'], { menuData, ordersData, cortesiasData }).resumenHoy(fecha);
}

const menuOct = { mes: 'Octubre', semana: 4, anio: 2026, dias: [
  { dia: 'Miercoles', fecha: 28, platoFuerte: 'Croquetas de atún' },
  { dia: 'Jueves', fecha: 29, platoFuerte: 'Pollo al tamarindo' },
] };
const fechasOct = { Miercoles: '2026-10-28', Jueves: '2026-10-29' };
const miercoles = new Date(2026, 9, 28, 10, 0);
const pedidosOct = [
  { nombre: 'Persona B', numEmpleado: '20', detalle: { Miercoles: 1, Jueves: 1 }, opciones: {}, fechas: fechasOct },
  { nombre: 'Persona A', numEmpleado: '3', detalle: { Miercoles: 1 }, opciones: { Miercoles: 'Ensalada' }, fechas: fechasOct },
  { nombre: 'Persona C', numEmpleado: '7', detalle: { Jueves: 1 }, opciones: {}, fechas: fechasOct },
];
const cortesias = [{ nombre: 'Invitado', dias: { Miercoles: 1 } }, { nombre: 'Otro día', dias: { Jueves: 1 } }];

test('cuenta solo el día de hoy, con platillos, personas y cortesías', () => {
  const r = resumen(menuOct, pedidosOct, cortesias, miercoles);
  assert.strictEqual(r.dia.dia, 'Miercoles');
  assert.strictEqual(r.total, 3);
  assert.deepStrictEqual(r.platillos, { 'Croquetas de atún': 2, Ensalada: 1 });
  assert.deepStrictEqual(r.personas.map(p => p.num), ['3', '20']);
  assert.deepStrictEqual(r.cortesias, ['Invitado']);
});

test('sin servicio hoy (fin de semana o día fuera del menú)', () => {
  assert.strictEqual(resumen(menuOct, pedidosOct, cortesias, new Date(2026, 9, 31)), null);
});

test('día del menú sin pedidos', () => {
  const r = resumen(menuOct, [], [], new Date(2026, 9, 29));
  assert.strictEqual(r.total, 0);
});

test('28 dic: no cuenta los días de noviembre aunque estén en el mismo pedido', () => {
  const r = resumen(menuDic, copia(Object.values(pedidos)), [], new Date(2026, 11, 28, 10));
  assert.strictEqual(r.dia.dia, 'Lunes');
  // Solo el lunes 28 del formato nuevo y el pedido de hoy (sin fechas, creado esta semana)
  assert.strictEqual(r.total, 2);
  assert.deepStrictEqual(r.personas.map(p => p.num), ['12', '13']);
  assert.deepStrictEqual(r.platillos, { Pozole: 1, Ensalada: 1 });
  // El mezclado no se adivina: queda por revisar y no suma
  assert.deepStrictEqual(r.revisar.map(p => p.num), ['10']);
});

test('Viernes 1 ene 2027 es parte del menú del 28 dic (cruce de año)', () => {
  const r = resumen(menuDic, copia(Object.values(pedidos)), [], new Date(2027, 0, 1, 9));
  assert.strictEqual(r.dia.dia, 'Viernes');
  assert.strictEqual(r.total, 1);
  assert.deepStrictEqual(r.personas.map(p => p.num), ['12']);
});

test('si el menú publicado es de otra semana, hoy no hay servicio (no toma el lunes de esa semana)', () => {
  assert.strictEqual(resumen(menuDic, copia(Object.values(pedidos)), [], new Date(2027, 0, 4, 10)), null);
});
