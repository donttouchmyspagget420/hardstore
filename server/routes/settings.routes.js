import { Router } from 'express'
import { getSettings, updateSettings } from '../controllers/settings.controller.js'
import { updateSettingsSchema } from '../dtos/settings.dto.js'
import { authenticate } from '../middlewares/authenticate.js'
import { authorize } from '../middlewares/authorize.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

router.get('/', getSettings)
router.put(
  '/',
  authenticate,
  authorize('admin'),
  validate(updateSettingsSchema),
  updateSettings,
)
router.patch(
  '/',
  authenticate,
  authorize('admin'),
  validate(updateSettingsSchema),
  updateSettings,
)

export default router
