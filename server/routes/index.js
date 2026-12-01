import { Router } from 'express'
import authRoutes from './auth.routes.js'
import categoryRoutes from './category.routes.js'
import orderRoutes from './order.routes.js'
import productRoutes from './product.routes.js'
import reviewRoutes from './review.routes.js'
import settingsRoutes from './settings.routes.js'
import userRoutes from './user.routes.js'

const router = Router()

router.use('/auth', authRoutes)
router.use('/products', productRoutes)
router.use('/categories', categoryRoutes)
router.use('/reviews', reviewRoutes)
router.use('/orders', orderRoutes)
router.use('/settings', settingsRoutes)
router.use('/users', userRoutes)

export default router
