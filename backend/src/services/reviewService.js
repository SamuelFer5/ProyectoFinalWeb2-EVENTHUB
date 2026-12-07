const HttpError = require('../utils/HttpError');
const { getPagination, buildPaginatedResponse } = require('../utils/pagination');
const reviewRepository = require('../repositories/reviewRepository');
const eventRepository = require('../repositories/eventRepository');
const { Reservation } = require('../models/Reservation');
const { Event } = require('../models/Event');

// Guarda el promedio en el evento para mostrarlo sin recalcular en cada consulta.
async function refreshEventRating(eventId) {
  const summary = await reviewRepository.getRatingSummary(eventId);
  await Event.updateOne(
    { _id: eventId },
    { $set: { averageRating: summary.average, reviewsCount: summary.count } }
  );
  return summary;
}

// Regla: solo califica quien tuvo una reservacion confirmada y el evento ya ocurrio.
async function ensureAttended(event, user) {
  const reservation = await Reservation.findOne({
    event: event._id,
    user: user._id,
    status: 'confirmed',
  });
  if (!reservation) {
    throw new HttpError(403, 'Solo puedes calificar eventos en los que tuviste una reservacion');
  }
  if (event.date > new Date()) {
    throw new HttpError(400, 'Podras calificar el evento cuando haya finalizado');
  }
}

async function listEventReviews(eventId, query = {}) {
  const event = await eventRepository.findRawById(eventId);
  if (!event) {
    throw new HttpError(404, 'Evento no encontrado');
  }

  const { page, limit, skip } = getPagination(query);
  const { items, total } = await reviewRepository.listReviews({
    filter: { event: event._id, isHidden: false },
    skip,
    limit,
  });
  const summary = await reviewRepository.getRatingSummary(event._id);

  return {
    ...buildPaginatedResponse(
      items.map((item) => item.toJSON()),
      total,
      page,
      limit
    ),
    summary,
  };
}

async function createReview(eventId, data, user) {
  const event = await eventRepository.findRawById(eventId);
  if (!event) {
    throw new HttpError(404, 'Evento no encontrado');
  }

  await ensureAttended(event, user);

  let review;
  try {
    review = await reviewRepository.createReview({
      event: event._id,
      user: user._id,
      rating: data.rating,
      comment: data.comment || '',
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new HttpError(409, 'Ya calificaste este evento, puedes editar tu comentario');
    }
    throw err;
  }

  await refreshEventRating(event._id);
  const populated = await reviewRepository.findById(review._id);
  return populated.toJSON();
}

async function updateReview(reviewId, data, user) {
  const review = await reviewRepository.findById(reviewId);
  if (!review || review.user._id.toString() !== user._id.toString()) {
    throw new HttpError(404, 'Comentario no encontrado');
  }

  if (data.rating !== undefined) review.rating = data.rating;
  if (data.comment !== undefined) review.comment = data.comment;
  await review.save();

  await refreshEventRating(review.event._id);
  return review.toJSON();
}

async function deleteReview(reviewId, user) {
  const review = await reviewRepository.findById(reviewId);
  if (!review) {
    throw new HttpError(404, 'Comentario no encontrado');
  }

  const isOwner = review.user._id.toString() === user._id.toString();
  if (!isOwner && user.role !== 'admin') {
    throw new HttpError(403, 'No puedes eliminar este comentario');
  }

  await reviewRepository.deleteById(review._id);
  await refreshEventRating(review.event._id);
}

async function listAllReviews(query = {}) {
  const { page, limit, skip } = getPagination(query, { limit: 20, maxLimit: 100 });
  const filter = {};
  if (query.hidden === 'true') filter.isHidden = true;
  if (query.hidden === 'false') filter.isHidden = false;

  const { items, total } = await reviewRepository.listReviews({ filter, skip, limit });
  return buildPaginatedResponse(
    items.map((item) => item.toJSON()),
    total,
    page,
    limit
  );
}

async function moderateReview(reviewId, isHidden, admin) {
  const review = await reviewRepository.findById(reviewId);
  if (!review) {
    throw new HttpError(404, 'Comentario no encontrado');
  }

  review.isHidden = isHidden;
  review.moderatedBy = admin._id;
  await review.save();

  await refreshEventRating(review.event._id);
  return review.toJSON();
}

module.exports = {
  listEventReviews,
  createReview,
  updateReview,
  deleteReview,
  listAllReviews,
  moderateReview,
};
