const request = require('supertest');
const {
  setupTestDb,
  clearTestDb,
  teardownTestDb,
  createVerifiedUser,
} = require('../helpers/testDb');
const app = require('../../src/app');
const { env } = require('../../src/config/env');
const Category = require('../../src/models/Category');
const { Event } = require('../../src/models/Event');
const { Report } = require('../../src/models/Report');

function futureDate(daysAhead) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
}

describe('Dashboards y reportes (/api/dashboard, /api/reports)', () => {
  beforeAll(setupTestDb);
  afterEach(async () => {
    env.reports.serviceUrl = '';
    jest.restoreAllMocks();
    await clearTestDb();
  });
  afterAll(teardownTestDb);

  test('dashboard del organizador calcula ocupacion y reservaciones con datos reales', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });
    const category = await Category.create({ name: 'Tecnologia', slug: 'tecnologia' });

    const base = {
      description: 'Descripcion de evento para dashboard',
      category: category._id,
      location: 'Cartago',
      organizer: organizer.user._id,
    };
    const event = await Event.create({
      ...base,
      title: 'Taller de Node',
      date: futureDate(5),
      capacity: 10,
      availableSpots: 10,
      price: 1000,
      status: 'published',
    });
    await Event.create({
      ...base,
      title: 'Borrador',
      date: futureDate(9),
      capacity: 10,
      availableSpots: 10,
      status: 'draft',
    });

    await request(app)
      .post(`/api/events/${event._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 4 });

    const res = await request(app)
      .get('/api/dashboard/organizer')
      .set('Authorization', `Bearer ${organizer.accessToken}`);

    expect(res.status).toBe(200);
    const { totals, events, upcomingEvents, reservationsByDay } = res.body.data;
    expect(totals.totalEvents).toBe(2);
    expect(totals.activeEvents).toBe(1);
    expect(totals.confirmedReservations).toBe(1);
    expect(totals.reservedSpots).toBe(4);
    expect(totals.occupancyRate).toBe(20);
    expect(totals.revenue).toBe(4000);
    expect(events.find((item) => item.title === 'Taller de Node').occupancyRate).toBe(40);
    expect(upcomingEvents).toHaveLength(1);
    expect(reservationsByDay[0].spots).toBe(4);

    const forbidden = await request(app)
      .get('/api/dashboard/organizer')
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(forbidden.status).toBe(403);
  });

  test('dashboard del administrador muestra estadisticas generales', async () => {
    const admin = await createVerifiedUser({ email: 'admin@eventhub.test', role: 'admin' });
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });

    const res = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.users).toEqual({ admin: 1, organizer: 1, attendee: 1 });

    const forbidden = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(forbidden.status).toBe(403);
  });

  test('reportes: llama a la funcion serverless y entrega URL firmada solo al dueno', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const other = await createVerifiedUser({ email: 'org2@eventhub.test', role: 'organizer' });

    const notConfigured = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(notConfigured.status).toBe(503);

    env.reports.serviceUrl = 'https://api.example.test';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ reportId: 'abc', key: 'reports/org/report.csv' }),
    });

    const created = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(created.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/reports',
      expect.objectContaining({ method: 'POST' })
    );

    const report = await Report.create({
      organizer: organizer.user._id,
      key: 'reports/org/report.csv',
      eventsCount: 1,
    });

    const list = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(list.body.data).toHaveLength(1);

    const download = await request(app)
      .get(`/api/reports/${report._id}/download`)
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(download.status).toBe(200);
    expect(download.body.data.url).toContain('signed=true');

    const foreign = await request(app)
      .get(`/api/reports/${report._id}/download`)
      .set('Authorization', `Bearer ${other.accessToken}`);
    expect(foreign.status).toBe(404);
  });
});
