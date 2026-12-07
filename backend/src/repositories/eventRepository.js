const { Event } = require('../models/Event');

function createEvent(data) {
  return Event.create(data);
}

function findById(id) {
  return Event.findById(id)
    .populate('category', 'name slug')
    .populate('organizer', 'name email');
}

function findRawById(id) {
  return Event.findById(id);
}

async function listEvents({ filter = {}, sort = { date: 1 }, skip = 0, limit = 10 }) {
  const [items, total] = await Promise.all([
    Event.find(filter)
      .populate('category', 'name slug')
      .populate('organizer', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Event.countDocuments(filter),
  ]);
  return { items, total };
}

function countByCategory(categoryId) {
  return Event.countDocuments({ category: categoryId });
}

// Descuenta espacios en una sola operacion atomica: el filtro solo coincide
// si el evento esta publicado, no ha pasado y todavia tiene espacios suficientes.
// Si dos usuarios piden el ultimo espacio a la vez, solo uno obtiene el documento.
function takeSpots(eventId, quantity) {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      date: { $gt: new Date() },
      availableSpots: { $gte: quantity },
    },
    { $inc: { availableSpots: -quantity } },
    { new: true }
  );
}

// Devuelve espacios sin superar la capacidad maxima del evento.
function returnSpots(eventId, quantity) {
  return Event.updateOne(
    { _id: eventId, $expr: { $lte: [{ $add: ['$availableSpots', quantity] }, '$capacity'] } },
    { $inc: { availableSpots: quantity } }
  );
}

module.exports = {
  takeSpots,
  returnSpots,
  createEvent,
  findById,
  findRawById,
  listEvents,
  countByCategory,
};
