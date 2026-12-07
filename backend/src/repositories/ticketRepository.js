const { Ticket } = require('../models/Ticket');

const EVENT_FIELDS = 'title date location status imageUrl organizer';

function createTicket(data) {
  return Ticket.create(data);
}

function findById(id) {
  return Ticket.findById(id).populate('event', EVENT_FIELDS).populate('user', 'name email');
}

function findByCode(code) {
  return Ticket.findOne({ code }).populate('event', EVENT_FIELDS).populate('user', 'name email');
}

function findByUser(userId) {
  return Ticket.find({ user: userId })
    .populate('event', EVENT_FIELDS)
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
}

// Marca la entrada como usada solo si sigue valida: evita que se use dos veces.
function markUsed(code, checkedInBy) {
  return Ticket.findOneAndUpdate(
    { code, status: 'valid' },
    { $set: { status: 'used', usedAt: new Date(), checkedInBy } },
    { new: true }
  )
    .populate('event', EVENT_FIELDS)
    .populate('user', 'name email');
}

function cancelByReservation(reservationId) {
  return Ticket.updateOne(
    { reservation: reservationId, status: 'valid' },
    { $set: { status: 'cancelled' } }
  );
}

function cancelByEvent(eventId) {
  return Ticket.updateMany({ event: eventId, status: 'valid' }, { $set: { status: 'cancelled' } });
}

module.exports = {
  createTicket,
  findById,
  findByCode,
  findByUser,
  markUsed,
  cancelByReservation,
  cancelByEvent,
};
