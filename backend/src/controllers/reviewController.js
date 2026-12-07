const reviewService = require('../services/reviewService');

async function listEventReviews(req, res) {
  const result = await reviewService.listEventReviews(req.params.id, req.validated?.query || {});
  res.json(result);
}

async function createReview(req, res) {
  const review = await reviewService.createReview(req.params.id, req.body, req.user);
  res.status(201).json({ data: review });
}

async function updateReview(req, res) {
  const review = await reviewService.updateReview(req.params.id, req.body, req.user);
  res.json({ data: review });
}

async function deleteReview(req, res) {
  await reviewService.deleteReview(req.params.id, req.user);
  res.status(204).send();
}

async function listAllReviews(req, res) {
  const result = await reviewService.listAllReviews(req.validated?.query || {});
  res.json(result);
}

async function moderateReview(req, res) {
  const review = await reviewService.moderateReview(req.params.id, req.body.isHidden, req.user);
  res.json({ data: review });
}

module.exports = {
  listEventReviews,
  createReview,
  updateReview,
  deleteReview,
  listAllReviews,
  moderateReview,
};
