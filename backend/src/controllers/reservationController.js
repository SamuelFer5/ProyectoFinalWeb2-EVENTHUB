const reservationService = require('../services/reservationService');

async function createReservation(req, res) {
  const result = await reservationService.createReservation(
    req.params.id,
    req.body.quantity,
    req.user
  );
  res.status(201).json({ data: result });
}

async function cancelReservation(req, res) {
  const reservation = await reservationService.cancelReservation(req.params.id, req.user);
  res.json({ data: reservation });
}

async function getReservationById(req, res) {
  const reservation = await reservationService.getReservationById(req.params.id, req.user);
  res.json({ data: reservation });
}

async function listMyReservations(req, res) {
  const result = await reservationService.listMyReservations(req.user, req.validated?.query || {});
  res.json(result);
}

async function listEventReservations(req, res) {
  const result = await reservationService.listEventReservations(
    req.params.id,
    req.user,
    req.validated?.query || {}
  );
  res.json(result);
}

async function listAllReservations(req, res) {
  const result = await reservationService.listAllReservations(req.validated?.query || {});
  res.json(result);
}

module.exports = {
  createReservation,
  cancelReservation,
  getReservationById,
  listMyReservations,
  listEventReservations,
  listAllReservations,
};
