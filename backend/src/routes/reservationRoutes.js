const express = require('express');
const reservationController = require('../controllers/reservationController');
const authenticate = require('../middlewares/authMiddleware');
const authorize = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validate');
const {
  reservationIdParamSchema,
  listReservationsQuerySchema,
} = require('../validators/reservationValidator');

const router = express.Router();

router.use(authenticate);

router.get('/mine', validate(listReservationsQuerySchema), reservationController.listMyReservations);
router.get(
  '/',
  authorize('admin'),
  validate(listReservationsQuerySchema),
  reservationController.listAllReservations
);
router.get('/:id', validate(reservationIdParamSchema), reservationController.getReservationById);
router.patch(
  '/:id/cancel',
  validate(reservationIdParamSchema),
  reservationController.cancelReservation
);

module.exports = router;
