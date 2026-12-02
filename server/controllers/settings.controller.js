import { settingsModel } from '../models/settings.model.js'
import { HttpError } from '../utils/httpError.js'
import { serializeSettings, stringifyJson } from '../utils/serialize.js'

const SETTINGS_FIELDS = [
  'shipping',
  'paymentMethods',
  'cardBrands',
  'orderStatusFlow',
  'orderStatuses',
  'provinces',
]

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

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

export async function updateSettings(req, res, next) {
  try {
    const existing = await settingsModel.get()

    if (!existing) {
      throw new HttpError(404, 'La configuración de la tienda no está disponible.')
    }

    const values = req.validated.body
    const provided = req.body
    const data = {}

    for (const field of SETTINGS_FIELDS) {
      if (has(provided, field)) {
        data[field] = stringifyJson(values[field], field === 'shipping' || field === 'orderStatuses' ? '{}' : '[]')
      }
    }

    if (Object.keys(data).length === 0) {
      throw new HttpError(400, 'No enviaste ningún campo de configuración para actualizar.')
    }

    const settings = await settingsModel.update(existing.id, data)
    res.json(serializeSettings(settings))
  } catch (error) {
    next(error)
  }
}
