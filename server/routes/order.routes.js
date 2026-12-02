import { Router } from 'express'
import {
  createOrder,
  deleteOrder,
  getOrder,
  listOrders,
  updateOrderStatus,
} from '../controllers/order.controller.js'
import { createOrderSchema, updateOrderStatusSchema } from '../dtos/order.dto.js'
import { authenticate } from '../middlewares/authenticate.js'
import { authorize } from '../middlewares/authorize.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

router.use(authenticate)

router.get('/', listOrders)
router.get('/:id', getOrder)
router.post('/', validate(createOrderSchema), createOrder)
router.patch(
  '/:id/status',
  authorize('admin'),
  validate(updateOrderStatusSchema),
  updateOrderStatus,
)
router.delete('/:id', authorize('admin'), deleteOrder)

export default router
