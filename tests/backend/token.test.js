import jwt from 'jsonwebtoken'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { signToken } from '../../server/utils/token.js'

const USER = {
  id: 'u-admin',
  name: 'Administrador',
  email: 'admin@hardstore.com',
  role: 'admin',
}

describe('signToken', () => {
  const originalSecret = process.env.JWT_SECRET
  const originalExpires = process.env.JWT_EXPIRES_IN

  beforeEach(() => {
    process.env.JWT_SECRET = 'secreto-de-prueba'
    delete process.env.JWT_EXPIRES_IN
  })

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret

    if (originalExpires === undefined) delete process.env.JWT_EXPIRES_IN
    else process.env.JWT_EXPIRES_IN = originalExpires
  })

  it('firma un token con los datos del usuario', () => {
    const token = signToken(USER)
    const payload = jwt.verify(token, process.env.JWT_SECRET)

    expect(payload.sub).toBe(USER.id)
    expect(payload.email).toBe(USER.email)
    expect(payload.name).toBe(USER.name)
    expect(payload.role).toBe(USER.role)
  })

  it('usa una vigencia de 7 días por defecto', () => {
    const token = signToken(USER)
    const payload = jwt.verify(token, process.env.JWT_SECRET)

    expect(payload.exp - payload.iat).toBe(60 * 60 * 24 * 7)
  })

  it('respeta JWT_EXPIRES_IN', () => {
    process.env.JWT_EXPIRES_IN = '1h'
    const token = signToken(USER)
    const payload = jwt.verify(token, process.env.JWT_SECRET)

    expect(payload.exp - payload.iat).toBe(60 * 60)
  })

  it('falla si no hay JWT_SECRET configurado', () => {
    delete process.env.JWT_SECRET

    expect(() => signToken(USER)).toThrowError(/JWT_SECRET/)
  })
})
