const { Reservation } = require('../models/Reservation');

function createReservation(data) {
  return Reservation.create(data);
}

function findById(id) {
  return Reservation.findById(id)
    .populate('event', 'title date location status imageUrl organizer')
    .populate('user', 'name email');
}

function findActiveByUserAndEvent(userId, eventId) {
  return Reservation.findOne({ user: userId, event: eventId, status: 'confirmed' });
}

// Solo una peticion puede pasar la reservacion de confirmed a cancelled.
function markCancelled(id, userId = null) {
  const filter = { _id: id, status: 'confirmed' };
  if (userId) filter.user = userId;

  return Reservation.findOneAndUpdate(
    filter,
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { new: true }
  );
}

function cancelAllByEvent(eventId) {
  return Reservation.updateMany(
    { event: eventId, status: 'confirmed' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } }
  );
}

function findConfirmedByEvent(eventId) {
  return Reservation.find({ event: eventId, status: 'confirmed' }).populate('user', 'name email');
}

async function listReservations({ filter = {}, sort = { createdAt: -1 }, skip = 0, limit = 10 }) {
  const [items, total] = await Promise.all([
    Reservation.find(filter)
      .populate('event', 'title date location status imageUrl price')
      .populate('user', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Reservation.countDocuments(filter),
  ]);
  return { items, total };
}

function deleteById(id) {
  return Reservation.deleteOne({ _id: id });
}

module.exports = {
  createReservation,
  findById,
  findActiveByUserAndEvent,
  markCancelled,
  cancelAllByEvent,
  findConfirmedByEvent,
  listReservations,
  deleteById,
};
