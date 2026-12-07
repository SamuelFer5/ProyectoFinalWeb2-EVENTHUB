const crypto = require('crypto');
const QRCode = require('qrcode');
const HttpError = require('../utils/HttpError');
const { env } = require('../config/env');
const ticketRepository = require('../repositories/ticketRepository');

// El QR apunta a la pagina de verificacion del frontend con el codigo de la entrada.
function buildVerifyUrl(code) {
  return `${env.frontendUrl}/tickets/verify/${code}`;
}

async function withQr(ticket) {
  const data = ticket.toJSON();
  data.verifyUrl = buildVerifyUrl(ticket.code);
  data.qrCode = await QRCode.toDataURL(data.verifyUrl, { width: 260, margin: 1 });
  return data;
}

function createTicketForReservation(reservation, event, user) {
  return ticketRepository.createTicket({
    code: crypto.randomUUID(),
    reservation: reservation._id,
    event: event._id,
    user: user._id,
    quantity: reservation.quantity,
    status: 'valid',
  });
}

function cancelTicketByReservation(reservationId) {
  return ticketRepository.cancelByReservation(reservationId);
}

function cancelTicketsByEvent(eventId) {
  return ticketRepository.cancelByEvent(eventId);
}

async function listMyTickets(user) {
  const tickets = await ticketRepository.findByUser(user._id);
  return Promise.all(tickets.map(withQr));
}

async function getMyTicket(ticketId, user) {
  const ticket = await ticketRepository.findById(ticketId);
  if (!ticket || ticket.user._id.toString() !== user._id.toString()) {
    throw new HttpError(404, 'Entrada no encontrada');
  }
  return withQr(ticket);
}

function ensureCanCheckIn(ticket, user) {
  const organizerId = ticket.event.organizer?.toString();
  if (organizerId !== user._id.toString() && user.role !== 'admin') {
    throw new HttpError(403, 'Solo el organizador del evento puede validar esta entrada');
  }
}

// Consulta el estado de una entrada sin usarla.
async function verifyTicket(code, user) {
  const ticket = await ticketRepository.findByCode(code);
  if (!ticket) {
    throw new HttpError(404, 'Entrada no encontrada');
  }
  ensureCanCheckIn(ticket, user);
  return ticket.toJSON();
}

// Registra el ingreso al evento. La segunda vez responde 409.
async function checkInTicket(code, user) {
  const ticket = await ticketRepository.findByCode(code);
  if (!ticket) {
    throw new HttpError(404, 'Entrada no encontrada');
  }
  ensureCanCheckIn(ticket, user);

  if (ticket.status === 'cancelled') {
    throw new HttpError(400, 'La entrada fue cancelada');
  }

  const used = await ticketRepository.markUsed(code, user._id);
  if (!used) {
    throw new HttpError(409, 'La entrada ya fue utilizada');
  }

  return used.toJSON();
}

module.exports = {
  createTicketForReservation,
  cancelTicketByReservation,
  cancelTicketsByEvent,
  listMyTickets,
  getMyTicket,
  verifyTicket,
  checkInTicket,
};
