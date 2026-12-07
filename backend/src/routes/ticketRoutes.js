const express = require('express');
const ticketController = require('../controllers/ticketController');
const authenticate = require('../middlewares/authMiddleware');
const authorize = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validate');
const { ticketIdParamSchema, ticketCodeParamSchema } = require('../validators/ticketValidator');

const router = express.Router();

router.use(authenticate);

router.get('/mine', ticketController.listMyTickets);
router.get(
  '/code/:code',
  authorize('organizer', 'admin'),
  validate(ticketCodeParamSchema),
  ticketController.verifyTicket
);
router.patch(
  '/code/:code/check-in',
  authorize('organizer', 'admin'),
  validate(ticketCodeParamSchema),
  ticketController.checkInTicket
);
router.get('/:id', validate(ticketIdParamSchema), ticketController.getMyTicket);

module.exports = router;
