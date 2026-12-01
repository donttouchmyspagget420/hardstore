import { HttpError } from '../utils/httpError.js'

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new HttpError(401, 'Necesitás iniciar sesión para continuar.'))
    }

    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'No tenés permisos para realizar esta acción.'))
    }

    return next()
  }
}
