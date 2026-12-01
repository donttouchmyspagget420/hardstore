import { Router } from 'express'
import { login, me, register } from '../controllers/auth.controller.js'
import { loginSchema, registerSchema } from '../dtos/auth.dto.js'
import { authenticate } from '../middlewares/authenticate.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

router.post('/login', validate(loginSchema), login)
router.post('/register', validate(registerSchema), register)
router.get('/me', authenticate, me)

export default router
