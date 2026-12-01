import jwt from 'jsonwebtoken'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }))

vi.mock('../../server/config/prisma.js', () => ({
  prisma: {
    user: { findUnique },
  },
}))

import { authenticate } from '../../server/middlewares/authenticate.js'
import { HttpError } from '../../server/utils/httpError.js'

const SECRET = 'secreto-auth-test'

const sessionUser = {
  id: 'u-admin',
  name: 'Administrador',
  email: 'admin@hardstore.com',
  role: 'admin',
}

function makeRequest(authorization) {
  return { headers: authorization ? { authorization } : {} }
}

async function runAuthenticate(request = makeRequest()) {
  const next = vi.fn()
  await authenticate(request, {}, next)
  return { request, next }
}

describe('middleware authenticate', () => {
  const originalSecret = process.env.JWT_SECRET

  beforeEach(() => {
    process.env.JWT_SECRET = SECRET
    findUnique.mockReset()
  })

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  it('rechaza solicitudes sin encabezado Authorization', async () => {
    const { next } = await runAuthenticate()
    const error = next.mock.calls[0][0]

    expect(error).toBeInstanceOf(HttpError)
    expect(error.status).toBe(401)
  })

  it('rechaza esquemas distintos de Bearer', async () => {
    const { next } = await runAuthenticate(makeRequest('Basic abc123'))
    const error = next.mock.calls[0][0]

    expect(error.status).toBe(401)
  })

  it('rechaza tokens inválidos', async () => {
    const { next } = await runAuthenticate(makeRequest('Bearer token-invalido'))
    const error = next.mock.calls[0][0]

    expect(error.status).toBe(401)
    expect(error.message).toMatch(/token/i)
    expect(findUnique).not.toHaveBeenCalled()
  })

  it('rechaza tokens vencidos', async () => {
    const token = jwt.sign({ sub: sessionUser.id }, SECRET, { expiresIn: '-1s' })
    const { next } = await runAuthenticate(makeRequest(`Bearer ${token}`))
    const error = next.mock.calls[0][0]

    expect(error.status).toBe(401)
  })

  it('rechaza tokens de cuentas eliminadas', async () => {
    const token = jwt.sign({ sub: 'u-fantasma' }, SECRET)
    findUnique.mockResolvedValue(null)

    const { next } = await runAuthenticate(makeRequest(`Bearer ${token}`))
    const error = next.mock.calls[0][0]

    expect(error.status).toBe(401)
    expect(error.message).toMatch(/cuenta/i)
  })

  it('adjunta el usuario del token y continúa', async () => {
    const token = jwt.sign({ sub: sessionUser.id }, SECRET)
    findUnique.mockResolvedValue(sessionUser)

    const { request, next } = await runAuthenticate(makeRequest(`Bearer ${token}`))

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: sessionUser.id },
      select: { id: true, name: true, email: true, role: true },
    })
    expect(request.user).toEqual(sessionUser)
    expect(next).toHaveBeenCalledWith()
  })
})
