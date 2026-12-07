const express = require('express');
const reviewController = require('../controllers/reviewController');
const authenticate = require('../middlewares/authMiddleware');
const authorize = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validate');
const {
  updateReviewSchema,
  reviewIdParamSchema,
  moderateReviewSchema,
  listReviewsQuerySchema,
} = require('../validators/reviewValidator');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize('admin'), validate(listReviewsQuerySchema), reviewController.listAllReviews);
router.patch('/:id', validate(updateReviewSchema), reviewController.updateReview);
router.delete('/:id', validate(reviewIdParamSchema), reviewController.deleteReview);
router.patch(
  '/:id/moderate',
  authorize('admin'),
  validate(moderateReviewSchema),
  reviewController.moderateReview
);

module.exports = router;
