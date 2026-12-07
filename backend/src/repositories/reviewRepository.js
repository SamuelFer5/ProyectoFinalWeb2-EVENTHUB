const mongoose = require('mongoose');
const { Review } = require('../models/Review');

function createReview(data) {
  return Review.create(data);
}

function findById(id) {
  return Review.findById(id).populate('user', 'name').populate('event', 'title');
}

async function listReviews({ filter = {}, sort = { createdAt: -1 }, skip = 0, limit = 10 }) {
  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name')
      .populate('event', 'title')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);
  return { items, total };
}

function deleteById(id) {
  return Review.deleteOne({ _id: id });
}

// Promedio y cantidad de calificaciones visibles de un evento.
async function getRatingSummary(eventId) {
  const [summary] = await Review.aggregate([
    { $match: { event: new mongoose.Types.ObjectId(String(eventId)), isHidden: false } },
    { $group: { _id: '$event', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  return {
    average: summary ? Math.round(summary.average * 10) / 10 : 0,
    count: summary ? summary.count : 0,
  };
}

module.exports = { createReview, findById, listReviews, deleteById, getRatingSummary };
