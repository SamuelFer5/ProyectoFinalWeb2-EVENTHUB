// Funciones puras para armar el CSV (se prueban sin AWS ni MongoDB).

export function escapeCsv(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(headers, rows) {
  const lines = [headers.map(escapeCsv).join(',')];
  for (const row of rows) lines.push(row.map(escapeCsv).join(','));
  return lines.join('\n');
}

export const REPORT_HEADERS = [
  'Evento',
  'Fecha',
  'Estado',
  'Capacidad',
  'Reservados',
  'Disponibles',
  'Ocupacion %',
  'Reservaciones confirmadas',
  'Reservaciones canceladas',
  'Ingresos',
];

export function buildEventRows(events) {
  return events.map((e) => {
    const reserved = e.capacity - e.availableSpots;
    const occupancy = e.capacity ? Math.round((reserved / e.capacity) * 1000) / 10 : 0;
    return [
      e.title,
      new Date(e.date).toISOString(),
      e.status,
      e.capacity,
      reserved,
      e.availableSpots,
      occupancy,
      e.confirmed || 0,
      e.cancelled || 0,
      e.revenue || 0,
    ];
  });
}

export function summarize(events) {
  return events.reduce(
    (acc, e) => ({
      eventsCount: acc.eventsCount + 1,
      reservationsCount: acc.reservationsCount + (e.confirmed || 0),
      spotsReserved: acc.spotsReserved + (e.capacity - e.availableSpots),
      revenue: acc.revenue + (e.revenue || 0),
    }),
    { eventsCount: 0, reservationsCount: 0, spotsReserved: 0, revenue: 0 }
  );
}
