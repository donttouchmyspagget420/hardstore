import { afterEach, describe, expect, it, vi } from 'vitest'
import { requestLogger } from '../../server/middlewares/requestLogger.js'

describe('middleware requestLogger', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registra método, ruta, estado y duración al finalizar la respuesta', () => {
    const listeners = {}
    const res = {
      statusCode: 201,
      on: vi.fn((event, callback) => {
        listeners[event] = callback
      }),
    }
    const next = vi.fn()
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(Date, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(1042)

    requestLogger({ method: 'POST', originalUrl: '/api/products' }, res, next)

    expect(res.on).toHaveBeenCalledWith('finish', expect.any(Function))
    expect(next).toHaveBeenCalledTimes(1)

    listeners.finish()

    expect(log).toHaveBeenCalledWith('POST /api/products -> 201 (42 ms)')
  })
})
