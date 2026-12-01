import { Router } from 'express'
import {
  createReview,
  deleteReview,
  getReview,
  listReviews,
  updateReview,
  voteReview,
} from '../controllers/review.controller.js'
import {
  createReviewSchema,
  updateReviewSchema,
  voteReviewSchema,
} from '../dtos/review.dto.js'
import { authenticate } from '../middlewares/authenticate.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

router.get('/', listReviews)
router.get('/:id', getReview)

router.post('/', authenticate, validate(createReviewSchema), createReview)
router.post('/:id/vote', authenticate, validate(voteReviewSchema), voteReview)
router.patch('/:id', authenticate, validate(updateReviewSchema), updateReview)
router.delete('/:id', authenticate, deleteReview)

export default router
