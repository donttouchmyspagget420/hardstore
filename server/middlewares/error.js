const PRISMA_STATUS = {
  P2002: 409,
  P2003: 400,
  P2014: 400,
  P2025: 404,
}

const PRISMA_MESSAGES = {
  P2002: 'Ya existe un registro con esos datos.',
  P2003: 'La operación contradice una relación entre datos.',
  P2014: 'La operación contradice una relación entre datos.',
  P2025: 'El recurso solicitado no existe.',
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  let status = err.status || 500
  let message = err.message
  let details = err.details

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    status = 400
    message = 'El cuerpo de la solicitud no es un JSON válido.'
  } else if (err.code && PRISMA_STATUS[err.code]) {
    status = PRISMA_STATUS[err.code]
    message = PRISMA_MESSAGES[err.code]
  }

  if (status >= 500) {
    console.error('[error]', err)
    message = 'Ocurrió un error interno en el servidor.'
  }

  res.status(status).json({
    message,
    ...(details ? { errors: details } : {}),
  })
}
