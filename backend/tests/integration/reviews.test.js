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
const { Reservation } = require('../../src/models/Reservation');

async function createFinishedEvent(organizer) {
  const category = await Category.create({ name: 'Musica', slug: 'musica' });
  return Event.create({
    title: 'Festival finalizado',
    description: 'Evento que ya ocurrio para pruebas de calificaciones',
    category: category._id,
    location: 'Heredia',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    capacity: 10,
    availableSpots: 9,
    status: 'published',
    organizer: organizer._id,
  });
}

describe('Comentarios y calificaciones (/api/events/:id/reviews, /api/reviews)', () => {
  beforeAll(setupTestDb);
  afterEach(clearTestDb);
  afterAll(teardownTestDb);

  test('solo asistentes con reservacion califican, se calcula el promedio y no se duplica', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });
    const second = await createVerifiedUser({ email: 'luis@eventhub.test', role: 'attendee' });
    const stranger = await createVerifiedUser({ email: 'sin@eventhub.test', role: 'attendee' });
    const event = await createFinishedEvent(organizer.user);

    await Reservation.create([
      { event: event._id, user: attendee.user._id, quantity: 1 },
      { event: event._id, user: second.user._id, quantity: 1 },
    ]);

    const noReservation = await request(app)
      .post(`/api/events/${event._id}/reviews`)
      .set('Authorization', `Bearer ${stranger.accessToken}`)
      .send({ rating: 5, comment: 'Excelente' });
    expect(noReservation.status).toBe(403);

    const invalid = await request(app)
      .post(`/api/events/${event._id}/reviews`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ rating: 7 });
    expect(invalid.status).toBe(400);

    const first = await request(app)
      .post(`/api/events/${event._id}/reviews`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ rating: 5, comment: 'Muy buen evento' });
    expect(first.status).toBe(201);

    await request(app)
      .post(`/api/events/${event._id}/reviews`)
      .set('Authorization', `Bearer ${second.accessToken}`)
      .send({ rating: 2, comment: 'Regular' });

    const duplicate = await request(app)
      .post(`/api/events/${event._id}/reviews`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ rating: 4 });
    expect(duplicate.status).toBe(409);

    const list = await request(app).get(`/api/events/${event._id}/reviews`);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(2);
    expect(list.body.summary).toEqual({ average: 3.5, count: 2 });

    const updated = await Event.findById(event._id);
    expect(updated.averageRating).toBe(3.5);

    // Edicion del comentario propio
    const edit = await request(app)
      .patch(`/api/reviews/${first.body.data.id}`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ rating: 4 });
    expect(edit.status).toBe(200);

    const foreignEdit = await request(app)
      .patch(`/api/reviews/${first.body.data.id}`)
      .set('Authorization', `Bearer ${second.accessToken}`)
      .send({ rating: 1 });
    expect(foreignEdit.status).toBe(404);
  });

  test('no se puede calificar un evento que aun no ocurre', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });
    const event = await createFinishedEvent(organizer.user);
    event.date = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    await event.save();
    await Reservation.create({ event: event._id, user: attendee.user._id, quantity: 1 });

    const res = await request(app)
      .post(`/api/events/${event._id}/reviews`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ rating: 4 });
    expect(res.status).toBe(400);
  });

  test('el administrador modera y elimina comentarios', async () => {
    const organizer = await createVerifiedUser({ email: 'org@eventhub.test', role: 'organizer' });
    const attendee = await createVerifiedUser({ email: 'ana@eventhub.test', role: 'attendee' });
    const admin = await createVerifiedUser({ email: 'admin@eventhub.test', role: 'admin' });
    const event = await createFinishedEvent(organizer.user);
    await Reservation.create({ event: event._id, user: attendee.user._id, quantity: 1 });

    const created = await request(app)
      .post(`/api/events/${event._id}/reviews`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ rating: 1, comment: 'Comentario ofensivo' });
    const reviewId = created.body.data.id;

    const notAdmin = await request(app)
      .patch(`/api/reviews/${reviewId}/moderate`)
      .set('Authorization', `Bearer ${attendee.accessToken}`)
      .send({ isHidden: true });
    expect(notAdmin.status).toBe(403);

    const hide = await request(app)
      .patch(`/api/reviews/${reviewId}/moderate`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ isHidden: true });
    expect(hide.status).toBe(200);

    const publicList = await request(app).get(`/api/events/${event._id}/reviews`);
    expect(publicList.body.data).toHaveLength(0);

    const adminList = await request(app)
      .get('/api/reviews?hidden=true')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(adminList.body.data).toHaveLength(1);

    const remove = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(remove.status).toBe(204);
  });
});
