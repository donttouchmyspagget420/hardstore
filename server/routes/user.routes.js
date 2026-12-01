import { Router } from 'express'
import { listUsers, updateUserRole } from '../controllers/user.controller.js'
import { updateRoleSchema } from '../dtos/auth.dto.js'
import { authenticate } from '../middlewares/authenticate.js'
import { authorize } from '../middlewares/authorize.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

router.use(authenticate, authorize('admin'))

router.get('/', listUsers)
router.patch('/:id/role', validate(updateRoleSchema), updateUserRole)

export default router
