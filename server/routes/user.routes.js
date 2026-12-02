import { Router } from 'express'
import {
  createUser,
  deleteUser,
  listUsers,
  updateUser,
  updateUserRole,
} from '../controllers/user.controller.js'
import { updateRoleSchema } from '../dtos/auth.dto.js'
import { createUserSchema, updateUserSchema } from '../dtos/user.dto.js'
import { authenticate } from '../middlewares/authenticate.js'
import { authorize } from '../middlewares/authorize.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

router.use(authenticate, authorize('admin'))

router.get('/', listUsers)
router.post('/', validate(createUserSchema), createUser)
router.patch('/:id/role', validate(updateRoleSchema), updateUserRole)
router.patch('/:id', validate(updateUserSchema), updateUser)
router.delete('/:id', deleteUser)

export default router
