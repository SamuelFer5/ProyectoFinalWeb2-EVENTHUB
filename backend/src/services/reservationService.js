const HttpError = require('../utils/HttpError');
const { getPagination, buildPaginatedResponse } = require('../utils/pagination');
const reservationRepository = require('../repositories/reservationRepository');
const eventRepository = require('../repositories/eventRepository');
const emailService = require('./emailService');

// Horas minimas antes del evento para poder cancelar una reservacion.
const CANCEL_LIMIT_HOURS = 24;

// Cuando la operacion atomica falla, se revisa el evento para dar un mensaje claro.
async function explainReservationFailure(eventId, quantity) {
  const event = await eventRepository.findRawById(eventId);
  if (!event) {
    throw new HttpError(404, 'Evento no encontrado');
  }
  if (event.status !== 'published') {
    throw new HttpError(400, 'El evento no esta publicado');
  }
  if (event.date <= new Date()) {
    throw new HttpError(400, 'El evento ya finalizo');
  }
  if (event.availableSpots < quantity) {
    throw new HttpError(409, `No hay espacios suficientes. Disponibles: ${event.availableSpots}`);
  }
  throw new HttpError(409, 'No se pudo completar la reservacion, intenta de nuevo');
}

async function createReservation(eventId, quantity, user) {
  const existing = await reservationRepository.findActiveByUserAndEvent(user._id, eventId);
  if (existing) {
    throw new HttpError(409, 'Ya tienes una reservacion activa para este evento');
  }

  const event = await eventRepository.takeSpots(eventId, quantity);
  if (!event) {
    await explainReservationFailure(eventId, quantity);
  }

  let reservation;
  try {
    reservation = await reservationRepository.createReservation({
      event: event._id,
      user: user._id,
      quantity,
      unitPrice: event.price,
      total: event.price * quantity,
      status: 'confirmed',
    });
  } catch (err) {
    // Si no se pudo guardar la reservacion se devuelven los espacios tomados.
    await eventRepository.returnSpots(event._id, quantity);
    if (err.code === 11000) {
      throw new HttpError(409, 'Ya tienes una reservacion activa para este evento');
    }
    throw err;
  }

  // El ticket se crea en el servicio de tickets (se importa aqui para evitar dependencias circulares).
  const ticketService = require('./ticketService');
  const ticket = await ticketService.createTicketForReservation(reservation, event, user);

  await emailService
    .sendReservationConfirmationEmail(user, event, reservation, ticket)
    .catch((err) => console.error('No se pudo enviar el correo de confirmacion:', err.message));

  const populated = await reservationRepository.findById(reservation._id);
  return { reservation: populated.toJSON(), ticket: ticket.toJSON() };
}

async function cancelReservation(reservationId, user) {
  const reservation = await reservationRepository.findById(reservationId);
  if (!reservation || reservation.user._id.toString() !== user._id.toString()) {
    throw new HttpError(404, 'Reservacion no encontrada');
  }

  if (reservation.status !== 'confirmed') {
    throw new HttpError(400, 'La reservacion ya fue cancelada');
  }

  const hoursLeft = (new Date(reservation.event.date) - new Date()) / (1000 * 60 * 60);
  if (hoursLeft < CANCEL_LIMIT_HOURS) {
    throw new HttpError(
      400,
      `Solo se puede cancelar hasta ${CANCEL_LIMIT_HOURS} horas antes del evento`
    );
  }

  const cancelled = await reservationRepository.markCancelled(reservation._id, user._id);
  if (!cancelled) {
    throw new HttpError(400, 'La reservacion ya fue cancelada');
  }

  await eventRepository.returnSpots(reservation.event._id, reservation.quantity);

  const ticketService = require('./ticketService');
  await ticketService.cancelTicketByReservation(reservation._id);

  await emailService
    .sendReservationCancelledEmail(user, reservation.event, reservation)
    .catch((err) => console.error('No se pudo enviar el correo de cancelacion:', err.message));

  const populated = await reservationRepository.findById(reservation._id);
  return populated.toJSON();
}

// Cuando el organizador cancela el evento, todas las reservaciones quedan canceladas.
async function cancelReservationsForEvent(event) {
  const reservations = await reservationRepository.findConfirmedByEvent(event._id);
  await reservationRepository.cancelAllByEvent(event._id);

  const ticketService = require('./ticketService');
  await ticketService.cancelTicketsByEvent(event._id);

  for (const reservation of reservations) {
    await emailService
      .sendReservationCancelledEmail(reservation.user, event, reservation, true)
      .catch((err) => console.error('No se pudo enviar el correo de cancelacion:', err.message));
  }

  return reservations.length;
}

async function getReservationById(reservationId, user) {
  const reservation = await reservationRepository.findById(reservationId);
  if (!reservation) {
    throw new HttpError(404, 'Reservacion no encontrada');
  }

  const isOwner = reservation.user._id.toString() === user._id.toString();
  const isEventOrganizer = reservation.event.organizer?.toString() === user._id.toString();
  if (!isOwner && !isEventOrganizer && user.role !== 'admin') {
    throw new HttpError(404, 'Reservacion no encontrada');
  }

  return reservation.toJSON();
}

async function listMyReservations(user, query = {}) {
  const { page, limit, skip } = getPagination(query);
  const filter = { user: user._id };
  if (query.status) filter.status = query.status;

  const { items, total } = await reservationRepository.listReservations({ filter, skip, limit });
  return buildPaginatedResponse(
    items.map((item) => item.toJSON()),
    total,
    page,
    limit
  );
}

async function listEventReservations(eventId, user, query = {}) {
  const event = await eventRepository.findRawById(eventId);
  if (!event) {
    throw new HttpError(404, 'Evento no encontrado');
  }

  const isOwner = event.organizer.toString() === user._id.toString();
  if (!isOwner && user.role !== 'admin') {
    throw new HttpError(403, 'No tienes permisos para ver las reservaciones de este evento');
  }

  const { page, limit, skip } = getPagination(query, { limit: 20, maxLimit: 100 });
  const filter = { event: event._id };
  if (query.status) filter.status = query.status;

  const { items, total } = await reservationRepository.listReservations({ filter, skip, limit });
  return buildPaginatedResponse(
    items.map((item) => item.toJSON()),
    total,
    page,
    limit
  );
}

async function listAllReservations(query = {}) {
  const { page, limit, skip } = getPagination(query, { limit: 20, maxLimit: 100 });
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.event) filter.event = query.event;

  const { items, total } = await reservationRepository.listReservations({ filter, skip, limit });
  return buildPaginatedResponse(
    items.map((item) => item.toJSON()),
    total,
    page,
    limit
  );
}

module.exports = {
  CANCEL_LIMIT_HOURS,
  createReservation,
  cancelReservation,
  cancelReservationsForEvent,
  getReservationById,
  listMyReservations,
  listEventReservations,
  listAllReservations,
};
