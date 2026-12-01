import { settingsModel } from '../models/settings.model.js'
import { HttpError } from '../utils/httpError.js'
import { serializeSettings } from '../utils/serialize.js'

export async function getSettings(req, res, next) {
  try {
    const settings = await settingsModel.get()

    if (!settings) {
      throw new HttpError(404, 'La configuración de la tienda no está disponible.')
    }

    res.json(serializeSettings(settings))
  } catch (error) {
    next(error)
  }
}
