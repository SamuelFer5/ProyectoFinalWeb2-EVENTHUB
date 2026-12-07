const express = require('express');
const { z } = require('zod');
const reportController = require('../controllers/reportController');
const authenticate = require('../middlewares/authMiddleware');
const authorize = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validate');

const router = express.Router();

const listSchema = {
  query: z.object({
    all: z.enum(['true', 'false']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
};

const idSchema = {
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID invalido'),
  }),
};

router.use(authenticate, authorize('organizer', 'admin'));

router.post('/', reportController.requestReport);
router.get('/', validate(listSchema), reportController.listReports);
router.get('/:id/download', validate(idSchema), reportController.downloadReport);

module.exports = router;
