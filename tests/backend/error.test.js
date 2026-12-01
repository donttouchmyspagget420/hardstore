import { afterEach, describe, expect, it, vi } from 'vitest'
import { errorHandler } from '../../server/middlewares/error.js'
import { notFound } from '../../server/middlewares/notFound.js'
import { HttpError } from '../../server/utils/httpError.js'

function makeResponse() {
  const res = {
    headersSent: false,
    status: vi.fn(),
    json: vi.fn(),
  }

  res.status.mockReturnValue(res)
  res.json.mockReturnValue(res)

  return res
}

describe('middleware errorHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('responde con el estado y los detalles de un HttpError', () => {
    const res = makeResponse()
    const next = vi.fn()
    const details = [{ field: 'price', message: 'El precio debe ser mayor a 0.' }]

    errorHandler(new HttpError(400, 'Revisá los datos enviados.', details), {}, res, next)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({
      message: 'Revisá los datos enviados.',
      errors: details,
    })
    expect(next).not.toHaveBeenCalled()
  })

  it('oculta el mensaje interno en errores 500 y los registra', () => {
    const res = makeResponse()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    errorHandler(new Error('falla interna con datos sensibles'), {}, res, vi.fn())

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith({
      message: 'Ocurrió un error interno en el servidor.',
    })
    expect(consoleError).toHaveBeenCalled()
  })

  it('traduce los códigos conocidos de Prisma', () => {
    const cases = [
      ['P2002', 409, 'Ya existe un registro con esos datos.'],
      ['P2003', 400, 'La operación contradice una relación entre datos.'],
      ['P2025', 404, 'El recurso solicitado no existe.'],
    ]

    for (const [code, status, message] of cases) {
      const res = makeResponse()
      const error = Object.assign(new Error('db'), { code })

      errorHandler(error, {}, res, vi.fn())

      expect(res.status).toHaveBeenCalledWith(status)
      expect(res.json).toHaveBeenCalledWith({ message })
    }
  })

  it('detecta cuerpos JSON inválidos', () => {
    const res = makeResponse()
    const error = new SyntaxError('Unexpected token')
    error.status = 400
    error.body = {}

    errorHandler(error, {}, res, vi.fn())

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({
      message: 'El cuerpo de la solicitud no es un JSON válido.',
    })
  })

  it('delega si la respuesta ya fue enviada', () => {
    const res = makeResponse()
    res.headersSent = true
    const next = vi.fn()
    const error = new Error('tarde')

    errorHandler(error, {}, res, next)

    expect(next).toHaveBeenCalledWith(error)
    expect(res.status).not.toHaveBeenCalled()
    expect(res.json).not.toHaveBeenCalled()
  })
})

describe('middleware notFound', () => {
  it('responde 404 mediante next', () => {
    const next = vi.fn()

    notFound({ originalUrl: '/api/inexistente' }, {}, next)

    const error = next.mock.calls[0][0]
    expect(error).toBeInstanceOf(HttpError)
    expect(error.status).toBe(404)
    expect(error.message).toMatch(/ruta/i)
  })
})
