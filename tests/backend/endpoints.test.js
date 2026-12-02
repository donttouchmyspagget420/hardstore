import { once } from 'node:events'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const prisma = {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    order: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    settings: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  return { prisma }
})

vi.mock('../../server/config/prisma.js', () => ({ prisma: mocks.prisma }))

import app from '../../server/app.js'

const SECRET = 'secreto-endpoints-test'

const admin = {
  id: 'u-admin',
  name: 'Ana Administradora',
  email: 'admin@hardstore.com',
  role: 'admin',
  createdAt: '2026-01-01T10:00:00.000Z',
}

const client = {
  id: 'u-client',
  name: 'Carlos Cliente',
  email: 'client@hardstore.com',
  role: 'user',
  createdAt: '2026-01-02T10:00:00.000Z',
}

const settingsRow = {
  id: 1,
  shipping: JSON.stringify({ cost: 19.99, freeThreshold: 300 }),
  paymentMethods: JSON.stringify([{ id: 'cash', label: 'Efectivo' }]),
  cardBrands: JSON.stringify([{ id: 'visa', label: 'Visa', prefixes: ['4'] }]),
  orderStatusFlow: JSON.stringify(['Confirmado', 'Enviado']),
  orderStatuses: JSON.stringify({ Confirmado: { tone: 'info' }, Enviado: { tone: 'success' } }),
  provinces: JSON.stringify(['Buenos Aires', 'Córdoba']),
}

let server
let baseUrl

function tokenFor(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    SECRET,
    { expiresIn: '1h' },
  )
}

const adminToken = tokenFor(admin)
const clientToken = tokenFor(client)

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = {}

  if (body !== undefined) headers['content-type'] = 'application/json'
  if (token) headers.authorization = `Bearer ${token}`

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()

  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  }
}

beforeAll(async () => {
  process.env.JWT_SECRET = SECRET
  vi.spyOn(console, 'log').mockImplementation(() => {})
  server = app.listen(0)
  await once(server, 'listening')
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

afterAll(async () => {
  if (server) {
    server.close()
    await once(server, 'close')
  }
  vi.restoreAllMocks()
})

beforeEach(() => {
  vi.clearAllMocks()
  process.env.JWT_SECRET = SECRET

  mocks.prisma.$transaction.mockImplementation((callback) => callback(mocks.prisma))
  mocks.prisma.product.updateMany.mockResolvedValue({ count: 1 })

  // Resolución de usuarios usada por el middleware authenticate y por los
  // modelos: por id para la sesión y por email para detectar duplicados.
  mocks.prisma.user.findUnique.mockImplementation(({ where }) => {
    if (where.id === admin.id) return Promise.resolve(admin)
    if (where.id === client.id) return Promise.resolve(client)
    if (where.email === admin.email) return Promise.resolve(admin)
    if (where.email === client.email) return Promise.resolve(client)
    return Promise.resolve(null)
  })

  mocks.prisma.settings.findFirst.mockResolvedValue(settingsRow)
})

describe('endpoints de usuarios', () => {
  it('lista usuarios para un administrador', async () => {
    mocks.prisma.user.findMany.mockResolvedValue([admin, client])

    const { status, body } = await api('/api/users', { token: adminToken })

    expect(status).toBe(200)
    expect(body).toHaveLength(2)
    expect(body[0]).toEqual(admin)
    expect(body[0]).not.toHaveProperty('password')
  })

  it('rechaza el listado sin sesión y con rol cliente', async () => {
    const anonymous = await api('/api/users')
    const forbidden = await api('/api/users', { token: clientToken })

    expect(anonymous.status).toBe(401)
    expect(forbidden.status).toBe(403)
    expect(mocks.prisma.user.findMany).not.toHaveBeenCalled()
  })

  it('crea un usuario con la contraseña hasheada', async () => {
    mocks.prisma.user.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: 'u-new', name: data.name, email: data.email, role: data.role }),
    )

    const { status, body } = await api('/api/users', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Nueva Persona',
        email: 'Nueva@HardStore.com',
        password: 'secreto123',
        role: 'admin',
      },
    })

    expect(status).toBe(201)
    expect(body).toEqual({
      id: 'u-new',
      name: 'Nueva Persona',
      email: 'nueva@hardstore.com',
      role: 'admin',
      createdAt: undefined,
    })
    expect(body).not.toHaveProperty('password')

    const createArgs = mocks.prisma.user.create.mock.calls[0][0]
    expect(createArgs.data.email).toBe('nueva@hardstore.com')
    expect(createArgs.data.password).not.toBe('secreto123')
    await expect(bcrypt.compare('secreto123', createArgs.data.password)).resolves.toBe(true)
  })

  it('rechaza un correo duplicado al crear', async () => {
    const { status, body } = await api('/api/users', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Otra Persona',
        email: client.email,
        password: 'secreto123',
      },
    })

    expect(status).toBe(409)
    expect(body.message).toMatch(/correo/i)
    expect(mocks.prisma.user.create).not.toHaveBeenCalled()
  })

  it('valida el cuerpo al crear un usuario', async () => {
    const { status, body } = await api('/api/users', {
      method: 'POST',
      token: adminToken,
      body: { name: 'X', email: 'no-es-un-correo', password: '123' },
    })

    expect(status).toBe(400)
    expect(body.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    )
    expect(mocks.prisma.user.create).not.toHaveBeenCalled()
  })

  it('actualiza los datos de un usuario', async () => {
    mocks.prisma.user.update.mockResolvedValue({ ...client, name: 'Carlos Actualizado' })

    const { status, body } = await api(`/api/users/${client.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { name: 'Carlos Actualizado' },
    })

    expect(status).toBe(200)
    expect(body.name).toBe('Carlos Actualizado')
    expect(mocks.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: client.id },
        data: { name: 'Carlos Actualizado' },
      }),
    )
  })

  it('hashea la nueva contraseña al actualizar', async () => {
    mocks.prisma.user.update.mockResolvedValue(client)

    const { status } = await api(`/api/users/${client.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { password: 'nuevaClave123' },
    })

    expect(status).toBe(200)

    const { data } = mocks.prisma.user.update.mock.calls[0][0]
    expect(data.password).not.toBe('nuevaClave123')
    await expect(bcrypt.compare('nuevaClave123', data.password)).resolves.toBe(true)
  })

  it('devuelve 404 al actualizar un usuario inexistente', async () => {
    const { status } = await api('/api/users/u-inexistente', {
      method: 'PATCH',
      token: adminToken,
      body: { name: 'Fantasma' },
    })

    expect(status).toBe(404)
    expect(mocks.prisma.user.update).not.toHaveBeenCalled()
  })

  it('rechaza el correo de otro usuario al actualizar', async () => {
    const { status } = await api(`/api/users/${client.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { email: admin.email },
    })

    expect(status).toBe(409)
    expect(mocks.prisma.user.update).not.toHaveBeenCalled()
  })

  it('no permite que un administrador cambie su propio rol', async () => {
    const response = await api(`/api/users/${admin.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'user' },
    })
    const roleResponse = await api(`/api/users/${admin.id}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'user' },
    })

    expect(response.status).toBe(400)
    expect(roleResponse.status).toBe(400)
    expect(mocks.prisma.user.update).not.toHaveBeenCalled()
  })

  it('cambia el rol de otro usuario', async () => {
    mocks.prisma.user.update.mockResolvedValue({ ...client, role: 'admin' })

    const { status, body } = await api(`/api/users/${client.id}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'admin' },
    })

    expect(status).toBe(200)
    expect(body.role).toBe('admin')
    expect(mocks.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: client.id },
        data: { role: 'admin' },
      }),
    )
  })

  it('valida el rol enviado', async () => {
    const { status } = await api(`/api/users/${client.id}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'superadmin' },
    })

    expect(status).toBe(400)
    expect(mocks.prisma.user.update).not.toHaveBeenCalled()
  })

  it('elimina un usuario sin pedidos', async () => {
    mocks.prisma.user.findUnique.mockImplementation(({ where }) => {
      if (where.id === admin.id) return Promise.resolve(admin)
      if (where.id === 'u-new') {
        return Promise.resolve({ ...client, id: 'u-new', email: 'new@hardstore.com' })
      }
      return Promise.resolve(null)
    })
    mocks.prisma.user.count.mockResolvedValue(0)
    mocks.prisma.user.delete.mockResolvedValue({ id: 'u-new' })

    const { status, body } = await api('/api/users/u-new', {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(204)
    expect(body).toBeNull()
    expect(mocks.prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u-new' } })
  })

  it('no elimina la propia cuenta', async () => {
    const { status } = await api(`/api/users/${admin.id}`, {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(400)
    expect(mocks.prisma.user.delete).not.toHaveBeenCalled()
  })

  it('no elimina un usuario con pedidos', async () => {
    mocks.prisma.order.count.mockResolvedValue(3)

    const { status, body } = await api(`/api/users/${client.id}`, {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(409)
    expect(body.message).toMatch(/pedidos/i)
    expect(mocks.prisma.user.delete).not.toHaveBeenCalled()
  })

  it('no elimina al último administrador', async () => {
    const anotherAdmin = { ...admin, id: 'u-admin-2', email: 'otro@hardstore.com' }

    mocks.prisma.user.findUnique.mockImplementation(({ where }) => {
      if (where.id === admin.id) return Promise.resolve(admin)
      if (where.id === anotherAdmin.id) return Promise.resolve(anotherAdmin)
      return Promise.resolve(null)
    })
    mocks.prisma.order.count.mockResolvedValue(0)
    mocks.prisma.user.count.mockResolvedValue(1)

    const { status, body } = await api(`/api/users/${anotherAdmin.id}`, {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(409)
    expect(body.message).toMatch(/administrador/i)
    expect(mocks.prisma.user.delete).not.toHaveBeenCalled()
  })

  it('devuelve 404 al eliminar un usuario inexistente', async () => {
    const { status } = await api('/api/users/u-inexistente', {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(404)
    expect(mocks.prisma.user.delete).not.toHaveBeenCalled()
  })
})

describe('endpoints de configuración', () => {
  it('devuelve la configuración con los campos JSON parseados', async () => {
    const { status, body } = await api('/api/settings')

    expect(status).toBe(200)
    expect(body).toEqual({
      id: 1,
      shipping: { cost: 19.99, freeThreshold: 300 },
      paymentMethods: [{ id: 'cash', label: 'Efectivo' }],
      cardBrands: [{ id: 'visa', label: 'Visa', prefixes: ['4'] }],
      orderStatusFlow: ['Confirmado', 'Enviado'],
      orderStatuses: { Confirmado: { tone: 'info' }, Enviado: { tone: 'success' } },
      provinces: ['Buenos Aires', 'Córdoba'],
    })
  })

  it('devuelve 404 cuando no hay configuración cargada', async () => {
    mocks.prisma.settings.findFirst.mockResolvedValue(null)

    const { status } = await api('/api/settings')

    expect(status).toBe(404)
  })

  it('actualiza y serializa la configuración como administrador', async () => {
    mocks.prisma.settings.update.mockResolvedValue({
      ...settingsRow,
      shipping: JSON.stringify({ cost: 10, freeThreshold: 500 }),
      provinces: JSON.stringify(['Buenos Aires']),
    })

    const { status, body } = await api('/api/settings', {
      method: 'PATCH',
      token: adminToken,
      body: {
        shipping: { cost: 10, freeThreshold: 500 },
        provinces: ['Buenos Aires'],
      },
    })

    expect(status).toBe(200)
    expect(body.shipping).toEqual({ cost: 10, freeThreshold: 500 })
    expect(body.provinces).toEqual(['Buenos Aires'])
    expect(mocks.prisma.settings.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        shipping: JSON.stringify({ cost: 10, freeThreshold: 500 }),
        provinces: JSON.stringify(['Buenos Aires']),
      },
    })
  })

  it('acepta PUT para actualizar la configuración', async () => {
    mocks.prisma.settings.update.mockResolvedValue(settingsRow)

    const { status } = await api('/api/settings', {
      method: 'PUT',
      token: adminToken,
      body: { provinces: ['Córdoba'] },
    })

    expect(status).toBe(200)
    expect(mocks.prisma.settings.update).toHaveBeenCalled()
  })

  it('rechaza la actualización sin sesión o con rol cliente', async () => {
    const anonymous = await api('/api/settings', {
      method: 'PATCH',
      body: { provinces: ['Córdoba'] },
    })
    const forbidden = await api('/api/settings', {
      method: 'PATCH',
      token: clientToken,
      body: { provinces: ['Córdoba'] },
    })

    expect(anonymous.status).toBe(401)
    expect(forbidden.status).toBe(403)
    expect(mocks.prisma.settings.update).not.toHaveBeenCalled()
  })

  it('valida los valores de configuración', async () => {
    const empty = await api('/api/settings', {
      method: 'PATCH',
      token: adminToken,
      body: {},
    })
    const invalid = await api('/api/settings', {
      method: 'PATCH',
      token: adminToken,
      body: { paymentMethods: [{ id: '', label: '', prefixes: [] }] },
    })

    expect(empty.status).toBe(400)
    expect(invalid.status).toBe(400)
    expect(mocks.prisma.settings.update).not.toHaveBeenCalled()
  })

  it('devuelve 404 al actualizar si no existe configuración', async () => {
    mocks.prisma.settings.findFirst.mockResolvedValue(null)

    const { status } = await api('/api/settings', {
      method: 'PATCH',
      token: adminToken,
      body: { provinces: ['Córdoba'] },
    })

    expect(status).toBe(404)
    expect(mocks.prisma.settings.update).not.toHaveBeenCalled()
  })
})

describe('endpoint de eliminación de pedidos', () => {
  const order = {
    id: 5,
    userId: client.id,
    userName: client.name,
    userEmail: client.email,
    status: 'Confirmado',
    items: JSON.stringify([
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: 1 },
    ]),
  }

  it('elimina el pedido y repone el stock si no estaba cancelado', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue(order)
    mocks.prisma.order.delete.mockResolvedValue({ id: order.id })

    const { status, body } = await api(`/api/orders/${order.id}`, {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(204)
    expect(body).toBeNull()
    expect(mocks.prisma.product.updateMany).toHaveBeenCalledTimes(2)
    expect(mocks.prisma.product.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: 1 },
      data: { stock: { increment: 2 } },
    })
    expect(mocks.prisma.product.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: 2 },
      data: { stock: { increment: 1 } },
    })
    expect(mocks.prisma.order.delete).toHaveBeenCalledWith({ where: { id: order.id } })
  })

  it('no repone stock si el pedido ya estaba cancelado', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue({ ...order, status: 'Cancelado' })
    mocks.prisma.order.delete.mockResolvedValue({ id: order.id })

    const { status } = await api(`/api/orders/${order.id}`, {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(204)
    expect(mocks.prisma.product.updateMany).not.toHaveBeenCalled()
    expect(mocks.prisma.order.delete).toHaveBeenCalled()
  })

  it('devuelve 404 si el pedido no existe', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue(null)

    const { status } = await api('/api/orders/999', {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(404)
    expect(mocks.prisma.order.delete).not.toHaveBeenCalled()
  })

  it('valida el identificador del pedido', async () => {
    const { status } = await api('/api/orders/abc', {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(400)
    expect(mocks.prisma.order.delete).not.toHaveBeenCalled()
  })

  it('rechaza la eliminación sin sesión o con rol cliente', async () => {
    const anonymous = await api(`/api/orders/${order.id}`, { method: 'DELETE' })
    const forbidden = await api(`/api/orders/${order.id}`, {
      method: 'DELETE',
      token: clientToken,
    })

    expect(anonymous.status).toBe(401)
    expect(forbidden.status).toBe(403)
    expect(mocks.prisma.order.delete).not.toHaveBeenCalled()
  })
})
