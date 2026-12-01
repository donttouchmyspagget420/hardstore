import { HttpError } from '../utils/httpError.js'

/**
 * Valida body, params o query con un esquema Zod y deja el resultado
 * normalizado (con defaults y coerciones) en req.validated[source].
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source])

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }))

      return next(new HttpError(400, 'Revisá los datos enviados.', details))
    }

    req.validated = { ...(req.validated || {}), [source]: result.data }
    return next()
  }
}
