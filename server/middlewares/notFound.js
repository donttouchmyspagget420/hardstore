import { HttpError } from '../utils/httpError.js'

export function notFound(req, res, next) {
  next(new HttpError(404, 'La ruta solicitada no existe.'))
}
