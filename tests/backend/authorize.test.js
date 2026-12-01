import { describe, expect, it, vi } from 'vitest'
import { authorize } from '../../server/middlewares/authorize.js'
import { HttpError } from '../../server/utils/httpError.js'

function runAuthorize(roles, user) {
  const req = { user }
  const res = {}
  const next = vi.fn()

  authorize(...roles)(req, res, next)

  return next
}

describe('middleware authorize', () => {
  it('exige autenticación cuando no hay usuario', () => {
    const next = runAuthorize(['admin'], undefined)
    const error = next.mock.calls[0][0]

    expect(error).toBeInstanceOf(HttpError)
    expect(error.status).toBe(401)
  })

  it('rechaza roles sin permiso con 403', () => {
    const next = runAuthorize(['admin'], { id: 'u-cliente', role: 'user' })
    const error = next.mock.calls[0][0]

    expect(error).toBeInstanceOf(HttpError)
    expect(error.status).toBe(403)
    expect(error.message).toMatch(/permisos/i)
  })

  it('permite el rol autorizado', () => {
    const next = runAuthorize(['admin'], { id: 'u-admin', role: 'admin' })

    expect(next).toHaveBeenCalledWith()
    expect(next.mock.calls[0]).toHaveLength(0)
  })

  it('permite cualquiera de los roles indicados', () => {
    expect(runAuthorize(['admin', 'user'], { role: 'user' }).mock.calls[0]).toHaveLength(0)
    expect(runAuthorize(['admin', 'user'], { role: 'admin' }).mock.calls[0]).toHaveLength(0)
  })
})
