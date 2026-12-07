import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeCsv, toCsv, buildEventRows, summarize, REPORT_HEADERS } from '../src/services/csv.js';

test('escapa comas, comillas y saltos de linea', () => {
  assert.equal(escapeCsv('simple'), 'simple');
  assert.equal(escapeCsv('San Jose, Costa Rica'), '"San Jose, Costa Rica"');
  assert.equal(escapeCsv('Dice "hola"'), '"Dice ""hola"""');
  assert.equal(escapeCsv(null), '');
});

test('arma filas con ocupacion e ingresos', () => {
  const rows = buildEventRows([
    { title: 'Concierto', date: '2026-12-20T02:00:00.000Z', status: 'published', capacity: 50, availableSpots: 10, confirmed: 12, cancelled: 2, revenue: 60000 },
  ]);
  assert.deepEqual(rows[0], ['Concierto', '2026-12-20T02:00:00.000Z', 'published', 50, 40, 10, 80, 12, 2, 60000]);
});

test('genera CSV con encabezados y resumen', () => {
  const events = [
    { title: 'A', date: '2026-12-20', status: 'published', capacity: 10, availableSpots: 5, confirmed: 3, revenue: 100 },
    { title: 'B', date: '2026-12-21', status: 'draft', capacity: 20, availableSpots: 20 },
  ];
  const csv = toCsv(REPORT_HEADERS, buildEventRows(events));
  assert.equal(csv.split('\n').length, 3);
  assert.ok(csv.startsWith('Evento,Fecha,Estado'));
  assert.deepEqual(summarize(events), { eventsCount: 2, reservationsCount: 3, spotsReserved: 5, revenue: 100 });
});
