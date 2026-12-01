import { Router } from 'express'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../controllers/category.controller.js'
import { createCategorySchema, updateCategorySchema } from '../dtos/category.dto.js'
import { authenticate } from '../middlewares/authenticate.js'
import { authorize } from '../middlewares/authorize.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

router.get('/', listCategories)

router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(createCategorySchema),
  createCategory,
)
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateCategorySchema),
  updateCategory,
)
router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateCategorySchema),
  updateCategory,
)
router.delete('/:id', authenticate, authorize('admin'), deleteCategory)

export default router
