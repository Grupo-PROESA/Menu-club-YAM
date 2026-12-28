// Saca funciones de index.html para probarlas en Node sin navegador.
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function fuente(n) {
  const m = html.match(new RegExp(`function ${n}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`));
  if (!m) throw new Error(`No encontre la funcion ${n} en index.html`);
  return m[0];
}
const constante = (n) => html.match(new RegExp(`const ${n} = [^;]*;`))[0];

// Funciones de fechas y pedidos que usan casi todas las pruebas
const BASE = ['orderDocId', 'fechaISO', 'deISO', 'lunesDe', 'inicioSemanaActual', 'offsetDia', 'fechaDiaMenu',
  'fechasMenu', 'diasMalFechados', 'semanaLegado', 'diasDelPedido', 'pedidosDelMenu', 'separarAnteriores',
  'quitarArchivados', 'getQuincenaKey', 'archivarEn', 'fecharDias', 'getDisplayMonth', 'diaYaPaso'];

// globals: { menuData, ordersData, ... } que esas funciones leen como variables globales
function cargar(extra = [], globals = {}) {
  const nombres = [...BASE, ...extra];
  const code = constante('DAY_MAP') + '\n' + constante('MONTH_NAMES') + '\n'
    + nombres.map(fuente).join('\n') + `\nreturn { ${nombres.join(', ')} };`;
  // eslint-disable-next-line no-new-func
  return new Function(...Object.keys(globals), code)(...Object.values(globals));
}

// Escenario del 28 dic 2026: menu de Lunes 28 dic a Viernes 1 ene 2027 y pedidos de noviembre mezclados
const local = (a, m, d, h = 10) => new Date(a, m - 1, d, h).toISOString();
const menuDic = { mes: 'Diciembre', semana: 5, anio: 2026, dias: [
  { dia: 'Lunes', fecha: 28, platoFuerte: 'Pozole' },
  { dia: 'Martes', fecha: 29, platoFuerte: 'Pollo' },
  { dia: 'Miercoles', fecha: 30, platoFuerte: 'Pescado' },
  { dia: 'Jueves', fecha: 31, platoFuerte: 'Bacalao' },
  { dia: 'Viernes', fecha: 1, platoFuerte: 'Tamales' },
] };
const pedidos = {
  // Antes del arreglo: pidio en noviembre y hoy volvio a pedir, el guardado mezclo todo y puso fecha de hoy
  mezclado: { _id: '10', _creado: local(2026, 11, 17), nombre: 'Mezclado', numEmpleado: '10', fecha: local(2026, 12, 28, 9), total: 3,
    detalle: { Lunes: 1, Martes: 1, Miercoles: 1 }, opciones: {} },
  // Pedido de noviembre que nadie archivo (no se mezclo)
  noviembre: { _id: '11', _creado: local(2026, 11, 17, 8), nombre: 'Noviembre', numEmpleado: '11', fecha: local(2026, 11, 18, 9), total: 2,
    detalle: { Martes: 1, Jueves: 1 }, opciones: {} },
  // Formato nuevo: esta semana con fechas, noviembre apartado en anteriores
  nuevo: { _id: '12', _creado: local(2026, 11, 16), nombre: 'Nuevo', numEmpleado: '12', fecha: local(2026, 12, 28, 8), total: 2,
    detalle: { Lunes: 1, Viernes: 1 }, opciones: {}, fechas: { Lunes: '2026-12-28', Viernes: '2027-01-01' },
    anteriores: [{ dia: 'Lunes', fecha: '2026-11-16', cantidad: 1, opcion: '' }] },
  // Pedido hecho hoy con la version anterior (sin fechas): se creo y se actualizo esta semana
  deHoy: { _id: '13', _creado: local(2026, 12, 28, 8), nombre: 'De hoy', numEmpleado: '13', fecha: local(2026, 12, 28, 8), total: 1,
    detalle: { Lunes: 1 }, opciones: { Lunes: 'Ensalada' } },
};
const copia = (x) => JSON.parse(JSON.stringify(x));

module.exports = { html, fuente, cargar, menuDic, pedidos, copia, local };
