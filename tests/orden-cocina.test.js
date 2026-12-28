// "Enviar Orden a Cocina" debe incluir las cortesías en los totales y en el detalle.
// Correr: cd tests && node --test orden-cocina.test.js   (no necesita el emulador)
const { test } = require('node:test');
const assert = require('node:assert');
const { cargar, menuDic, pedidos, copia } = require('./cargar');

const menuOct = { semana: 4, mes: 'Octubre', anio: 2026, dias: [
  { dia: 'Miercoles', fecha: 28, platoFuerte: 'Croquetas' },
  { dia: 'Jueves', fecha: 29, platoFuerte: 'Pollo' },
] };

function ordenCocina({ ordersData, cortesiasData, menuData = menuOct }) {
  let mensaje = null;
  const window = { open: (url) => { mensaje = decodeURIComponent(url.split('text=')[1]); } };
  const showToast = () => {};
  cargar(['enviarOrdenCocinera'], { window, showToast, menuData, ordersData, cortesiasData }).enviarOrdenCocinera();
  return mensaje;
}

const empleado = { nombre: 'Empleado Prueba', numEmpleado: '1', total: 1, detalle: { Miercoles: 1 }, opciones: {}, fechas: { Miercoles: '2026-10-28' } };
const cortesia = { nombre: 'Invitado Prueba', dias: { Miercoles: 1 } };

test('las cortesías se suman al total del día y salen en su sección', () => {
  const msg = ordenCocina({ ordersData: [empleado], cortesiasData: [cortesia] });
  assert.match(msg, /Total: 2 comidas/);
  assert.match(msg, /\*Miercoles 28\*: 2 comidas/);
  assert.match(msg, /\*Cortesías:\*\nInvitado Prueba: Mie \(1\)/);
});

test('se puede mandar la orden aunque solo haya cortesías', () => {
  const msg = ordenCocina({ ordersData: [], cortesiasData: [cortesia] });
  assert.ok(msg, 'debe abrir WhatsApp con la orden');
  assert.match(msg, /Total: 1 comida/);
});

test('sin cortesías el mensaje queda como antes', () => {
  const msg = ordenCocina({ ordersData: [empleado], cortesiasData: [] });
  assert.match(msg, /Total: 1 comida/);
  assert.doesNotMatch(msg, /Cortesías/);
});

test('la orden de la semana del 28 dic no incluye días de noviembre', () => {
  const msg = ordenCocina({ ordersData: copia(Object.values(pedidos)), cortesiasData: [], menuData: menuDic });
  // Lunes: Nuevo + De hoy; Viernes 1: Nuevo. Mezclado y Noviembre no cuentan.
  assert.match(msg, /Total: 3 comidas/);
  assert.match(msg, /\*Lunes 28\*: 2 comidas/);
  assert.match(msg, /\*Viernes 1\*: 1 comida\n/);
  assert.doesNotMatch(msg, /Martes|Jueves/);
  assert.doesNotMatch(msg, /Mezclado|Noviembre #11/);
  assert.match(msg, /Nuevo #12: Lun, Vie \(2\)/);
  assert.match(msg, /1 pedido\(s\) por revisar no se incluyen/);
});
