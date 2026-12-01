import { Router } from 'express'
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from '../controllers/product.controller.js'
import { createProductSchema, updateProductSchema } from '../dtos/product.dto.js'
import { authenticate } from '../middlewares/authenticate.js'
import { authorize } from '../middlewares/authorize.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

router.get('/', listProducts)
router.get('/:id', getProduct)

router.post('/', authenticate, authorize('admin'), validate(createProductSchema), createProduct)
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateProductSchema),
  updateProduct,
)
router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateProductSchema),
  updateProduct,
)
router.delete('/:id', authenticate, authorize('admin'), deleteProduct)

export default router
