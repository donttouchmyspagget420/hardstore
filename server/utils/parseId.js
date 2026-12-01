import { HttpError } from './httpError.js'

export function parseId(value) {
  const id = Number(value)

  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'El identificador no es válido.')
  }

  return id
}
