const request = require('supertest');
const {
  setupTestDb,
  clearTestDb,
  teardownTestDb,
  createVerifiedUser,
} = require('../helpers/testDb');
const app = require('../../src/app');
const Category = require('../../src/models/Category');
const { Event } = require('../../src/models/Event');
const { getTestInbox } = require('../../src/services/emailService');

function futureDate(daysAhead = 15) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
}

async function createPublishedEvent(organizer, overrides = {}) {
  const category = await Category.create({ name: `Cat ${Date.now()}`, slug: `cat-${Date.now()}` });
  return Event.create({
    title: 'Concierto de prueba',
    description: 'Evento creado para las pruebas de reservaciones',
    category: category._id,
    location: 'San Jose',
    date: futureDate(10),
    capacity: 5,
    availableSpots: 5,
    price: 2500,
    status: 'published',
    organizer: organizer._id,
    ...overrides,
  });
}

describe('Reservaciones y entradas (/api/events/:id/reservations, /api/reservations, /api/tickets)', () => {
  beforeAll(setupTestDb);
  afterEach(clearTestDb);
  afterAll(teardownTestDb);

  test('reserva, descuenta espacios, genera entrada con QR y envia correo', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });
    const event = await createPublishedEvent(organizer.user);

    const res = await request(app)
      .post(`/api/events/${event._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 2 });

    expect(res.status).toBe(201);
    expect(res.body.data.reservation.status).toBe('confirmed');
    expect(res.body.data.reservation.total).toBe(5000);
    expect(res.body.data.ticket.code).toBeDefined();

    const updated = await Event.findById(event._id);
    expect(updated.availableSpots).toBe(3);

    const inbox = getTestInbox();
    expect(inbox.some((mail) => mail.subject.includes('Reservacion confirmada'))).toBe(true);

    // No puede tener dos reservaciones activas para el mismo evento
    const duplicate = await request(app)
      .post(`/api/events/${event._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 1 });
    expect(duplicate.status).toBe(409);

    // Historial y entradas
    const mine = await request(app)
      .get('/api/reservations/mine')
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(mine.status).toBe(200);
    expect(mine.body.data).toHaveLength(1);

    const tickets = await request(app)
      .get('/api/tickets/mine')
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(tickets.status).toBe(200);
    expect(tickets.body.data[0].qrCode).toMatch(/^data:image\/png;base64,/);
  });

  test('valida evento no publicado, finalizado, cantidad y rol', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });

    const draft = await createPublishedEvent(organizer.user, { status: 'draft' });
    const draftRes = await request(app)
      .post(`/api/events/${draft._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 1 });
    expect(draftRes.status).toBe(400);

    const past = await createPublishedEvent(organizer.user, { date: new Date(Date.now() - 3600000) });
    const pastRes = await request(app)
      .post(`/api/events/${past._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 1 });
    expect(pastRes.status).toBe(400);
    expect(pastRes.body.error).toMatch(/finalizo/);

    const open = await createPublishedEvent(organizer.user);
    const tooMany = await request(app)
      .post(`/api/events/${open._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 11 });
    expect(tooMany.status).toBe(400);

    const noSpots = await request(app)
      .post(`/api/events/${open._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 6 });
    expect(noSpots.status).toBe(409);

    const byOrganizer = await request(app)
      .post(`/api/events/${open._id}/reservations`)
      .set('Authorization', `Bearer ${organizer.accessToken}`)
      .send({ quantity: 1 });
    expect(byOrganizer.status).toBe(403);

    const noToken = await request(app).post(`/api/events/${open._id}/reservations`).send({});
    expect(noToken.status).toBe(401);
  });

  test('concurrencia: muchas reservas simultaneas no sobrepasan la capacidad', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const event = await createPublishedEvent(organizer.user, { capacity: 3, availableSpots: 3 });

    const attendees = [];
    for (let i = 0; i < 10; i += 1) {
      attendees.push(
        await createVerifiedUser({ email: `user${i}@eventhub.test`, role: 'attendee' })
      );
    }

    const responses = await Promise.all(
      attendees.map((attendee) =>
        request(app)
          .post(`/api/events/${event._id}/reservations`)
          .set('Authorization', `Bearer ${attendee.accessToken}`)
          .send({ quantity: 1 })
      )
    );

    const created = responses.filter((res) => res.status === 201);
    const rejected = responses.filter((res) => res.status === 409);
    expect(created).toHaveLength(3);
    expect(rejected).toHaveLength(7);

    const updated = await Event.findById(event._id);
    expect(updated.availableSpots).toBe(0);
  });

  test('concurrencia: el ultimo espacio solo lo obtiene un usuario', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const event = await createPublishedEvent(organizer.user, { capacity: 1, availableSpots: 1 });
    const a = await createVerifiedUser({ email: 'a@eventhub.test', role: 'attendee' });
    const b = await createVerifiedUser({ email: 'b@eventhub.test', role: 'attendee' });

    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${event._id}/reservations`)
        .set('Authorization', `Bearer ${a.accessToken}`)
        .send({ quantity: 1 }),
      request(app)
        .post(`/api/events/${event._id}/reservations`)
        .set('Authorization', `Bearer ${b.accessToken}`)
        .send({ quantity: 1 }),
    ]);

    expect([resA.status, resB.status].sort()).toEqual([201, 409]);
    const updated = await Event.findById(event._id);
    expect(updated.availableSpots).toBe(0);
  });

  test('cancelacion devuelve espacios, invalida la entrada y respeta el limite de 24 horas', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });
    const other = await createVerifiedUser({ email: 'otro@eventhub.test', role: 'attendee' });
    const event = await createPublishedEvent(organizer.user);

    const created = await request(app)
      .post(`/api/events/${event._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 3 });
    const reservationId = created.body.data.reservation.id;

    // Otro usuario no puede cancelar la reservacion ajena
    const foreign = await request(app)
      .patch(`/api/reservations/${reservationId}/cancel`)
      .set('Authorization', `Bearer ${other.accessToken}`);
    expect(foreign.status).toBe(404);

    const cancel = await request(app)
      .patch(`/api/reservations/${reservationId}/cancel`)
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('cancelled');

    const again = await request(app)
      .patch(`/api/reservations/${reservationId}/cancel`)
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(again.status).toBe(400);

    const updated = await Event.findById(event._id);
    expect(updated.availableSpots).toBe(5);

    const tickets = await request(app)
      .get('/api/tickets/mine')
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(tickets.body.data[0].status).toBe('cancelled');
    expect(getTestInbox().some((mail) => mail.subject.includes('Reservacion cancelada'))).toBe(true);

    // Evento en menos de 24 horas: no se permite cancelar
    const soon = await createPublishedEvent(organizer.user, {
      date: new Date(Date.now() + 5 * 60 * 60 * 1000),
    });
    const soonRes = await request(app)
      .post(`/api/events/${soon._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 1 });
    const lateCancel = await request(app)
      .patch(`/api/reservations/${soonRes.body.data.reservation.id}/cancel`)
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(lateCancel.status).toBe(400);
    expect(lateCancel.body.error).toMatch(/24 horas/);
  });

  test('el organizador valida la entrada una sola vez y ve las reservaciones de su evento', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const otherOrg = await createVerifiedUser({ email: 'org2@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });
    const event = await createPublishedEvent(organizer.user);

    const created = await request(app)
      .post(`/api/events/${event._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 1 });
    const code = created.body.data.ticket.code;

    const notOwner = await request(app)
      .patch(`/api/tickets/code/${code}/check-in`)
      .set('Authorization', `Bearer ${otherOrg.accessToken}`);
    expect(notOwner.status).toBe(403);

    const byAttendee = await request(app)
      .patch(`/api/tickets/code/${code}/check-in`)
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(byAttendee.status).toBe(403);

    const first = await request(app)
      .patch(`/api/tickets/code/${code}/check-in`)
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(first.status).toBe(200);
    expect(first.body.data.status).toBe('used');

    const second = await request(app)
      .patch(`/api/tickets/code/${code}/check-in`)
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(second.status).toBe(409);

    const list = await request(app)
      .get(`/api/events/${event._id}/reservations`)
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);

    const forbiddenList = await request(app)
      .get(`/api/events/${event._id}/reservations`)
      .set('Authorization', `Bearer ${otherOrg.accessToken}`);
    expect(forbiddenList.status).toBe(403);
  });

  test('al cancelar el evento se cancelan sus reservaciones', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });
    const event = await createPublishedEvent(organizer.user);

    await request(app)
      .post(`/api/events/${event._id}/reservations`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ quantity: 1 });

    const cancelEvent = await request(app)
      .patch(`/api/events/${event._id}/cancel`)
      .set('Authorization', `Bearer ${organizer.accessToken}`);
    expect(cancelEvent.status).toBe(200);

    const mine = await request(app)
      .get('/api/reservations/mine')
      .set('Authorization', `Bearer ${attendee.accessToken}`);
    expect(mine.body.data[0].status).toBe('cancelled');
  });
});
