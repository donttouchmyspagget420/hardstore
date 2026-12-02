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
    category: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
    },
    review: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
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
    $transaction: vi.fn(),
  }

  return { prisma }
})

vi.mock('../../server/config/prisma.js', () => ({ prisma: mocks.prisma }))

import app from '../../server/app.js'

const SECRET = 'secreto-catalogo-test'
const PASSWORD_HASH = bcrypt.hashSync('admin123', 4)

const admin = {
  id: 'u-admin',
  name: 'Ana Administradora',
  email: 'admin@hardstore.com',
  password: PASSWORD_HASH,
  role: 'admin',
  createdAt: '2026-01-01T10:00:00.000Z',
}

const client = {
  id: 'u-client',
  name: 'Carlos Cliente',
  email: 'client@hardstore.com',
  password: bcrypt.hashSync('user123', 4),
  role: 'user',
  createdAt: '2026-01-02T10:00:00.000Z',
}

const otherClient = {
  id: 'u-other',
  name: 'Otro Cliente',
  email: 'other@hardstore.com',
  role: 'user',
  createdAt: '2026-01-03T10:00:00.000Z',
}

const category = {
  id: 1,
  name: 'Computación',
  slug: 'computacion',
  icon: 'bi-laptop',
  text: 'Notebooks y PCs',
}

const productRow = {
  id: 1,
  name: 'Notebook Nova 15',
  brand: 'NovaTech',
  sku: 'HS-NB-001',
  description: 'Una notebook potente para trabajar y jugar.',
  longDescription: 'Descripción larga del producto.',
  price: 100,
  categoryId: category.id,
  category,
  stock: 10,
  image: '/images/notebook.svg',
  featured: true,
  warranty: '12 meses',
  highlights: JSON.stringify(['Pantalla 165 Hz']),
  specs: JSON.stringify({ Memoria: '16 GB' }),
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
}

const reviewRow = {
  id: 1,
  productId: productRow.id,
  productName: productRow.name,
  userId: client.id,
  userName: client.name,
  rating: 5,
  comment: 'Excelente producto, muy recomendable.',
  likes: 0,
  dislikes: 0,
  likedBy: '[]',
  dislikedBy: '[]',
  createdAt: '2026-01-05T10:00:00.000Z',
}

const orderRow = {
  id: 1,
  userId: client.id,
  userName: client.name,
  userEmail: client.email,
  items: JSON.stringify([
    { productId: productRow.id, name: productRow.name, price: 100, quantity: 2 },
  ]),
  subtotal: 200,
  shipping: 20,
  total: 220,
  paymentMethod: 'Transferencia',
  paymentDetail: 'Alias HARDSTORE.AR',
  paymentStatus: 'Pago aprobado (simulado)',
  status: 'Confirmado',
  shippingAddress: JSON.stringify({
    fullName: client.name,
    address: 'Av. Test 123',
    city: 'CABA',
    province: 'Buenos Aires',
    postalCode: '1000',
    phone: '+54 11 5555-1234',
  }),
  createdAt: '2026-01-06T10:00:00.000Z',
}

const settingsRow = {
  id: 1,
  shipping: JSON.stringify({ cost: 20, freeThreshold: 300 }),
  paymentMethods: JSON.stringify([{ id: 'transfer', label: 'Transferencia' }]),
  cardBrands: JSON.stringify([]),
  orderStatusFlow: JSON.stringify(['Confirmado', 'Preparado', 'Enviado', 'Cancelado']),
  orderStatuses: JSON.stringify({
    Confirmado: { tone: 'info' },
    Preparado: { tone: 'warning' },
    Enviado: { tone: 'success' },
    Cancelado: { tone: 'danger' },
  }),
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
const otherToken = tokenFor(otherClient)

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
  mocks.prisma.settings.findFirst.mockResolvedValue(settingsRow)

  mocks.prisma.user.findUnique.mockImplementation(({ where }) => {
    if (where.id === admin.id) return Promise.resolve(admin)
    if (where.id === client.id) return Promise.resolve(client)
    if (where.id === otherClient.id) return Promise.resolve(otherClient)
    if (where.email === admin.email) return Promise.resolve(admin)
    if (where.email === client.email) return Promise.resolve(client)
    if (where.email === otherClient.email) return Promise.resolve(otherClient)
    return Promise.resolve(null)
  })
})

describe('endpoints de autenticación', () => {
  it('inicia sesión con credenciales válidas y devuelve un JWT', async () => {
    const { status, body } = await api('/api/auth/login', {
      method: 'POST',
      body: { email: admin.email, password: 'admin123' },
    })

    expect(status).toBe(200)
    expect(body.user).toEqual({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      createdAt: admin.createdAt,
    })
    expect(body.user).not.toHaveProperty('password')

    const payload = jwt.verify(body.token, SECRET)
    expect(payload.sub).toBe(admin.id)
    expect(payload.role).toBe('admin')
  })

  it('rechaza credenciales inválidas sin revelar cuál falló', async () => {
    const wrongPassword = await api('/api/auth/login', {
      method: 'POST',
      body: { email: admin.email, password: 'incorrecta' },
    })
    const unknownEmail = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'nadie@hardstore.com', password: 'admin123' },
    })

    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message)
  })

  it('valida el cuerpo del login', async () => {
    const { status } = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'no-es-un-correo', password: '' },
    })

    expect(status).toBe(400)
  })

  it('registra un usuario nuevo con rol user', async () => {
    mocks.prisma.user.create.mockResolvedValue({
      id: 'u-nuevo',
      name: 'Nuevo Usuario',
      email: 'nuevo@hardstore.com',
      role: 'user',
    })

    const { status, body } = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Nuevo Usuario',
        email: 'Nuevo@HardStore.com',
        password: 'secreto123',
      },
    })

    expect(status).toBe(201)
    expect(body.user.role).toBe('user')
    expect(body.user.email).toBe('nuevo@hardstore.com')
    expect(body.token).toBeTruthy()

    const { data } = mocks.prisma.user.create.mock.calls[0][0]
    expect(data.role).toBe('user')
    await expect(bcrypt.compare('secreto123', data.password)).resolves.toBe(true)
  })

  it('rechaza el registro con un correo existente', async () => {
    const { status } = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Carlos Duplicado', email: client.email, password: 'secreto123' },
    })

    expect(status).toBe(409)
    expect(mocks.prisma.user.create).not.toHaveBeenCalled()
  })

  it('devuelve el usuario de la sesión en /auth/me', async () => {
    const { status, body } = await api('/api/auth/me', { token: adminToken })

    expect(status).toBe(200)
    expect(body.user).toEqual({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      createdAt: admin.createdAt,
    })
  })

  it('rechaza /auth/me sin token', async () => {
    const { status } = await api('/api/auth/me')

    expect(status).toBe(401)
  })
})

describe('endpoints de categorías', () => {
  it('lista categorías públicamente', async () => {
    mocks.prisma.category.findMany.mockResolvedValue([category])

    const { status, body } = await api('/api/categories')

    expect(status).toBe(200)
    expect(body).toEqual([category])
  })

  it('crea una categoría con slug generado', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(null)
    mocks.prisma.category.create.mockImplementation(({ data }) =>
      Promise.resolve({ ...data, id: 2 }),
    )

    const { status, body } = await api('/api/categories', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Redes y Wi-Fi', icon: 'bi-wifi', text: 'Routers' },
    })

    expect(status).toBe(201)
    expect(body).toEqual({
      id: 2,
      name: 'Redes y Wi-Fi',
      slug: 'redes-y-wi-fi',
      icon: 'bi-wifi',
      text: 'Routers',
    })
  })

  it('rechaza una categoría duplicada', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(category)

    const { status } = await api('/api/categories', {
      method: 'POST',
      token: adminToken,
      body: { name: category.name },
    })

    expect(status).toBe(409)
    expect(mocks.prisma.category.create).not.toHaveBeenCalled()
  })

  it('valida y autoriza la creación de categorías', async () => {
    const invalid = await api('/api/categories', {
      method: 'POST',
      token: adminToken,
      body: { name: 'X' },
    })
    const forbidden = await api('/api/categories', {
      method: 'POST',
      token: clientToken,
      body: { name: 'Nueva Categoría' },
    })

    expect(invalid.status).toBe(400)
    expect(forbidden.status).toBe(403)
    expect(mocks.prisma.category.create).not.toHaveBeenCalled()
  })

  it('actualiza una categoría y regenera su slug', async () => {
    mocks.prisma.category.findUnique.mockImplementation(({ where }) => {
      if (where.id === category.id) return Promise.resolve(category)
      if (where.name === 'Computación Gamer') return Promise.resolve(null)
      return Promise.resolve(null)
    })
    mocks.prisma.category.update.mockResolvedValue({
      ...category,
      name: 'Computación Gamer',
      slug: 'computacion-gamer',
    })

    const { status, body } = await api(`/api/categories/${category.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { name: 'Computación Gamer' },
    })

    expect(status).toBe(200)
    expect(body.slug).toBe('computacion-gamer')
    expect(mocks.prisma.category.update).toHaveBeenCalledWith({
      where: { id: category.id },
      data: { name: 'Computación Gamer', slug: 'computacion-gamer' },
    })
  })

  it('rechaza renombrar a una categoría existente', async () => {
    const another = { ...category, id: 2, name: 'Periféricos', slug: 'perifericos' }

    mocks.prisma.category.findUnique.mockImplementation(({ where }) => {
      if (where.id === category.id) return Promise.resolve(category)
      if (where.name === another.name) return Promise.resolve(another)
      return Promise.resolve(null)
    })

    const { status } = await api(`/api/categories/${category.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { name: another.name },
    })

    expect(status).toBe(409)
    expect(mocks.prisma.category.update).not.toHaveBeenCalled()
  })

  it('devuelve 404 al actualizar una categoría inexistente', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(null)

    const { status } = await api('/api/categories/999', {
      method: 'PATCH',
      token: adminToken,
      body: { name: 'Fantasma' },
    })

    expect(status).toBe(404)
    expect(mocks.prisma.category.update).not.toHaveBeenCalled()
  })

  it('rechaza una actualización vacía', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(category)

    const { status } = await api(`/api/categories/${category.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: {},
    })

    expect(status).toBe(400)
    expect(mocks.prisma.category.update).not.toHaveBeenCalled()
  })

  it('elimina una categoría vacía', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(category)
    mocks.prisma.product.count.mockResolvedValue(0)
    mocks.prisma.category.delete.mockResolvedValue(category)

    const { status } = await api(`/api/categories/${category.id}`, {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(204)
    expect(mocks.prisma.category.delete).toHaveBeenCalledWith({ where: { id: category.id } })
  })

  it('no elimina una categoría con productos asociados', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(category)
    mocks.prisma.product.count.mockResolvedValue(4)

    const { status, body } = await api(`/api/categories/${category.id}`, {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(409)
    expect(body.message).toMatch(/producto/i)
    expect(mocks.prisma.category.delete).not.toHaveBeenCalled()
  })

  it('devuelve 404 al eliminar una categoría inexistente', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(null)

    const { status } = await api('/api/categories/999', {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(404)
  })
})

describe('endpoints de productos', () => {
  it('lista productos con todos sus campos serializados', async () => {
    mocks.prisma.product.findMany.mockResolvedValue([productRow])

    const { status, body } = await api('/api/products')

    expect(status).toBe(200)
    expect(body[0]).toEqual(
      expect.objectContaining({
        id: productRow.id,
        name: productRow.name,
        category: category.name,
        highlights: ['Pantalla 165 Hz'],
        specs: { Memoria: '16 GB' },
      }),
    )
  })

  it('aplica filtros de categoría, destacados y búsqueda', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(category)
    mocks.prisma.product.findMany.mockResolvedValue([productRow])

    const { status } = await api(
      '/api/products?category=Computaci%C3%B3n&featured=true&search=nova',
    )

    expect(status).toBe(200)
    expect(mocks.prisma.product.findMany).toHaveBeenCalledWith({
      where: {
        categoryId: category.id,
        featured: true,
        OR: [
          { name: { contains: 'nova' } },
          { brand: { contains: 'nova' } },
          { description: { contains: 'nova' } },
        ],
      },
      include: { category: true },
      orderBy: { id: 'asc' },
    })
  })

  it('obtiene un producto y devuelve 404 si no existe', async () => {
    mocks.prisma.product.findUnique.mockResolvedValueOnce(productRow)

    const found = await api(`/api/products/${productRow.id}`)
    const missing = await api('/api/products/999')

    expect(found.status).toBe(200)
    expect(found.body.name).toBe(productRow.name)
    expect(missing.status).toBe(404)
  })

  it('valida el identificador del producto', async () => {
    const { status } = await api('/api/products/abc')

    expect(status).toBe(400)
  })

  it('crea un producto resolviendo la categoría y serializando JSON', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(category)
    mocks.prisma.product.create.mockResolvedValue(productRow)

    const { status, body } = await api('/api/products', {
      method: 'POST',
      token: adminToken,
      body: {
        name: productRow.name,
        description: productRow.description,
        price: 100,
        category: category.name,
        stock: 10,
        image: productRow.image,
        brand: productRow.brand,
        highlights: ['Pantalla 165 Hz'],
        specs: { Memoria: '16 GB' },
      },
    })

    expect(status).toBe(201)
    expect(body.category).toBe(category.name)

    const { data } = mocks.prisma.product.create.mock.calls[0][0]
    expect(data.categoryId).toBe(category.id)
    expect(data.highlights).toBe(JSON.stringify(['Pantalla 165 Hz']))
    expect(data.specs).toBe(JSON.stringify({ Memoria: '16 GB' }))
  })

  it('rechaza productos con categoría inexistente', async () => {
    mocks.prisma.category.findUnique.mockResolvedValue(null)

    const { status } = await api('/api/products', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Producto Suelto',
        description: 'Descripción válida del producto.',
        price: 50,
        category: 'No existe',
        stock: 1,
        image: '/x.svg',
      },
    })

    expect(status).toBe(400)
    expect(mocks.prisma.product.create).not.toHaveBeenCalled()
  })

  it('valida y autoriza la creación de productos', async () => {
    const invalid = await api('/api/products', {
      method: 'POST',
      token: adminToken,
      body: { name: 'X' },
    })
    const forbidden = await api('/api/products', {
      method: 'POST',
      token: clientToken,
      body: {},
    })

    expect(invalid.status).toBe(400)
    expect(forbidden.status).toBe(403)
    expect(mocks.prisma.product.create).not.toHaveBeenCalled()
  })

  it('actualiza un producto y serializa los campos JSON', async () => {
    mocks.prisma.product.findUnique.mockResolvedValue(productRow)
    mocks.prisma.product.update.mockResolvedValue({
      ...productRow,
      name: 'Notebook Nova 16',
      specs: JSON.stringify({ Memoria: '32 GB' }),
    })

    const { status, body } = await api(`/api/products/${productRow.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { name: 'Notebook Nova 16', specs: { Memoria: '32 GB' } },
    })

    expect(status).toBe(200)
    expect(body.name).toBe('Notebook Nova 16')
    expect(body.specs).toEqual({ Memoria: '32 GB' })
    expect(mocks.prisma.product.update).toHaveBeenCalledWith({
      where: { id: productRow.id },
      data: {
        name: 'Notebook Nova 16',
        specs: JSON.stringify({ Memoria: '32 GB' }),
      },
      include: { category: true },
    })
  })

  it('devuelve 404 al actualizar un producto inexistente', async () => {
    mocks.prisma.product.findUnique.mockResolvedValue(null)

    const { status } = await api('/api/products/999', {
      method: 'PATCH',
      token: adminToken,
      body: { name: 'Fantasma' },
    })

    expect(status).toBe(404)
  })

  it('rechaza una actualización de producto vacía', async () => {
    mocks.prisma.product.findUnique.mockResolvedValue(productRow)

    const { status } = await api(`/api/products/${productRow.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: {},
    })

    expect(status).toBe(400)
    expect(mocks.prisma.product.update).not.toHaveBeenCalled()
  })

  it('elimina un producto existente', async () => {
    mocks.prisma.product.findUnique.mockResolvedValue(productRow)
    mocks.prisma.product.delete.mockResolvedValue(productRow)

    const { status } = await api(`/api/products/${productRow.id}`, {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(204)
    expect(mocks.prisma.product.delete).toHaveBeenCalledWith({ where: { id: productRow.id } })
  })

  it('devuelve 404 al eliminar un producto inexistente', async () => {
    mocks.prisma.product.findUnique.mockResolvedValue(null)

    const { status } = await api('/api/products/999', {
      method: 'DELETE',
      token: adminToken,
    })

    expect(status).toBe(404)
    expect(mocks.prisma.product.delete).not.toHaveBeenCalled()
  })
})

describe('endpoints de reseñas', () => {
  it('lista reseñas y filtra por producto', async () => {
    mocks.prisma.review.findMany.mockResolvedValue([reviewRow])

    const { status, body } = await api(`/api/reviews?productId=${productRow.id}`)

    expect(status).toBe(200)
    expect(body[0].comment).toBe(reviewRow.comment)
    expect(mocks.prisma.review.findMany).toHaveBeenCalledWith({
      where: { productId: productRow.id },
      orderBy: { createdAt: 'desc' },
    })
  })

  it('valida el filtro productId', async () => {
    const { status } = await api('/api/reviews?productId=abc')

    expect(status).toBe(400)
  })

  it('obtiene una reseña y devuelve 404 si no existe', async () => {
    mocks.prisma.review.findUnique.mockResolvedValueOnce(reviewRow)

    const found = await api(`/api/reviews/${reviewRow.id}`)
    const missing = await api('/api/reviews/999')

    expect(found.status).toBe(200)
    expect(found.body.rating).toBe(5)
    expect(missing.status).toBe(404)
  })

  it('crea una reseña autenticada', async () => {
    mocks.prisma.product.findUnique.mockResolvedValue(productRow)
    mocks.prisma.review.create.mockResolvedValue(reviewRow)

    const { status, body } = await api('/api/reviews', {
      method: 'POST',
      token: clientToken,
      body: { productId: productRow.id, rating: 5, comment: reviewRow.comment },
    })

    expect(status).toBe(201)
    expect(body.userId).toBe(client.id)
    expect(body.userName).toBe(client.name)

    const { data } = mocks.prisma.review.create.mock.calls[0][0]
    expect(data.likedBy).toBe('[]')
    expect(data.dislikedBy).toBe('[]')
    expect(data.userId).toBe(client.id)
  })

  it('rechaza reseñas sobre productos inexistentes o datos inválidos', async () => {
    mocks.prisma.product.findUnique.mockResolvedValue(null)
    const missingProduct = await api('/api/reviews', {
      method: 'POST',
      token: clientToken,
      body: { productId: 999, rating: 5, comment: reviewRow.comment },
    })
    const invalid = await api('/api/reviews', {
      method: 'POST',
      token: clientToken,
      body: { productId: productRow.id, rating: 8, comment: 'corto' },
    })

    expect(missingProduct.status).toBe(404)
    expect(invalid.status).toBe(400)
    expect(mocks.prisma.review.create).not.toHaveBeenCalled()
  })

  it('permite editar al autor y a un administrador', async () => {
    mocks.prisma.review.findUnique.mockResolvedValue(reviewRow)
    mocks.prisma.review.update.mockResolvedValue({ ...reviewRow, rating: 4 })

    const author = await api(`/api/reviews/${reviewRow.id}`, {
      method: 'PATCH',
      token: clientToken,
      body: { rating: 4 },
    })
    const adminEdit = await api(`/api/reviews/${reviewRow.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { rating: 4 },
    })

    expect(author.status).toBe(200)
    expect(adminEdit.status).toBe(200)
  })

  it('rechaza la edición de otro cliente', async () => {
    mocks.prisma.review.findUnique.mockResolvedValue(reviewRow)

    const { status } = await api(`/api/reviews/${reviewRow.id}`, {
      method: 'PATCH',
      token: otherToken,
      body: { rating: 3 },
    })

    expect(status).toBe(403)
    expect(mocks.prisma.review.update).not.toHaveBeenCalled()
  })

  it('elimina una reseña propia y rechaza la de otro cliente', async () => {
    mocks.prisma.review.findUnique.mockResolvedValue(reviewRow)
    mocks.prisma.review.delete.mockResolvedValue(reviewRow)

    const own = await api(`/api/reviews/${reviewRow.id}`, {
      method: 'DELETE',
      token: clientToken,
    })
    const other = await api(`/api/reviews/${reviewRow.id}`, {
      method: 'DELETE',
      token: otherToken,
    })

    expect(own.status).toBe(204)
    expect(other.status).toBe(403)
    expect(mocks.prisma.review.delete).toHaveBeenCalledTimes(1)
  })

  it('registra un voto like y actualiza los contadores', async () => {
    mocks.prisma.review.findUnique.mockResolvedValue(reviewRow)
    mocks.prisma.review.update.mockResolvedValue({
      ...reviewRow,
      likedBy: JSON.stringify([client.id]),
      likes: 1,
    })

    const { status, body } = await api(`/api/reviews/${reviewRow.id}/vote`, {
      method: 'POST',
      token: clientToken,
      body: { vote: 'like' },
    })

    expect(status).toBe(200)
    expect(body.likes).toBe(1)
    expect(mocks.prisma.review.update).toHaveBeenCalledWith({
      where: { id: reviewRow.id },
      data: expect.objectContaining({
        likedBy: JSON.stringify([client.id]),
        dislikedBy: '[]',
        likes: 1,
        dislikes: 0,
      }),
    })
  })

  it('cambia un like por un dislike', async () => {
    mocks.prisma.review.findUnique.mockResolvedValue({
      ...reviewRow,
      likedBy: JSON.stringify([client.id]),
      likes: 1,
    })
    mocks.prisma.review.update.mockResolvedValue({
      ...reviewRow,
      dislikedBy: JSON.stringify([client.id]),
      dislikes: 1,
    })

    const { status } = await api(`/api/reviews/${reviewRow.id}/vote`, {
      method: 'POST',
      token: clientToken,
      body: { vote: 'dislike' },
    })

    expect(status).toBe(200)
    expect(mocks.prisma.review.update).toHaveBeenCalledWith({
      where: { id: reviewRow.id },
      data: expect.objectContaining({
        likedBy: '[]',
        dislikedBy: JSON.stringify([client.id]),
        likes: 0,
        dislikes: 1,
      }),
    })
  })

  it('valida el voto enviado', async () => {
    const { status } = await api(`/api/reviews/${reviewRow.id}/vote`, {
      method: 'POST',
      token: clientToken,
      body: { vote: 'me-gusta' },
    })

    expect(status).toBe(400)
    expect(mocks.prisma.review.update).not.toHaveBeenCalled()
  })
})

describe('endpoints de pedidos', () => {
  it('lista todos los pedidos para un administrador', async () => {
    mocks.prisma.order.findMany.mockResolvedValue([orderRow])

    const { status, body } = await api('/api/orders', { token: adminToken })

    expect(status).toBe(200)
    expect(body[0].id).toBe(orderRow.id)
    expect(mocks.prisma.order.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { createdAt: 'desc' },
    })
  })

  it('limita al cliente a sus propios pedidos', async () => {
    mocks.prisma.order.findMany.mockResolvedValue([orderRow])

    const { status } = await api('/api/orders', { token: clientToken })

    expect(status).toBe(200)
    expect(mocks.prisma.order.findMany).toHaveBeenCalledWith({
      where: { userId: client.id },
      orderBy: { createdAt: 'desc' },
    })
  })

  it('permite al administrador filtrar por usuario', async () => {
    mocks.prisma.order.findMany.mockResolvedValue([])

    const { status } = await api('/api/orders?userId=u-otro', { token: adminToken })

    expect(status).toBe(200)
    expect(mocks.prisma.order.findMany).toHaveBeenCalledWith({
      where: { userId: 'u-otro' },
      orderBy: { createdAt: 'desc' },
    })
  })

  it('obtiene un pedido propio, o cualquiera como admin', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue(orderRow)

    const own = await api(`/api/orders/${orderRow.id}`, { token: clientToken })
    const adminView = await api(`/api/orders/${orderRow.id}`, { token: adminToken })

    expect(own.status).toBe(200)
    expect(adminView.status).toBe(200)
  })

  it('rechaza el pedido de otro cliente', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue(orderRow)

    const { status } = await api(`/api/orders/${orderRow.id}`, { token: otherToken })

    expect(status).toBe(403)
  })

  it('devuelve 404 para un pedido inexistente y 400 para un id inválido', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue(null)

    const missing = await api('/api/orders/999', { token: clientToken })
    const invalid = await api('/api/orders/abc', { token: clientToken })

    expect(missing.status).toBe(404)
    expect(invalid.status).toBe(400)
  })

  it('crea un pedido calculando subtotal, envío y total', async () => {
    mocks.prisma.product.findMany.mockResolvedValue([productRow])
    mocks.prisma.order.create.mockResolvedValue(orderRow)

    const { status, body } = await api('/api/orders', {
      method: 'POST',
      token: clientToken,
      body: {
        items: [{ productId: productRow.id, quantity: 2 }],
        paymentMethod: 'Transferencia',
        paymentDetail: 'Alias HARDSTORE.AR',
        shippingAddress: {
          fullName: client.name,
          address: 'Av. Test 123',
          city: 'CABA',
          province: 'Buenos Aires',
          postalCode: '1000',
          phone: '+54 11 5555-1234',
        },
      },
    })

    expect(status).toBe(201)
    expect(body.total).toBe(220)
    expect(mocks.prisma.product.updateMany).toHaveBeenCalledWith({
      where: { id: productRow.id, stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    })

    const { data } = mocks.prisma.order.create.mock.calls[0][0]
    expect(data.subtotal).toBe(200)
    expect(data.shipping).toBe(20)
    expect(data.total).toBe(220)
    expect(data.status).toBe('Confirmado')
  })

  it('aplica envío gratis al superar el umbral', async () => {
    mocks.prisma.settings.findFirst.mockResolvedValue({
      ...settingsRow,
      shipping: JSON.stringify({ cost: 20, freeThreshold: 100 }),
    })
    mocks.prisma.product.findMany.mockResolvedValue([productRow])
    mocks.prisma.order.create.mockResolvedValue({ ...orderRow, shipping: 0, total: 200 })

    const { status, body } = await api('/api/orders', {
      method: 'POST',
      token: clientToken,
      body: {
        items: [{ productId: productRow.id, quantity: 2 }],
        paymentMethod: 'Transferencia',
        shippingAddress: {
          fullName: client.name,
          address: 'Av. Test 123',
          city: 'CABA',
          province: 'Buenos Aires',
          postalCode: '1000',
          phone: '+54 11 5555-1234',
        },
      },
    })

    expect(status).toBe(201)
    expect(body.shipping).toBe(0)
    expect(mocks.prisma.order.create.mock.calls[0][0].data.shipping).toBe(0)
  })

  it('rechaza pedidos sin stock, productos inexistentes o datos inválidos', async () => {
    mocks.prisma.product.findMany.mockResolvedValue([{ ...productRow, stock: 1 }])

    const noStock = await api('/api/orders', {
      method: 'POST',
      token: clientToken,
      body: {
        items: [{ productId: productRow.id, quantity: 5 }],
        paymentMethod: 'Transferencia',
        shippingAddress: {
          fullName: client.name,
          address: 'Av. Test 123',
          city: 'CABA',
          province: 'Buenos Aires',
          postalCode: '1000',
          phone: '+54 11 5555-1234',
        },
      },
    })

    mocks.prisma.product.findMany.mockResolvedValue([])

    const missingProduct = await api('/api/orders', {
      method: 'POST',
      token: clientToken,
      body: {
        items: [{ productId: 999, quantity: 1 }],
        paymentMethod: 'Transferencia',
        shippingAddress: {
          fullName: client.name,
          address: 'Av. Test 123',
          city: 'CABA',
          province: 'Buenos Aires',
          postalCode: '1000',
          phone: '+54 11 5555-1234',
        },
      },
    })

    const invalid = await api('/api/orders', {
      method: 'POST',
      token: clientToken,
      body: { items: [] },
    })

    expect(noStock.status).toBe(409)
    expect(missingProduct.status).toBe(400)
    expect(invalid.status).toBe(400)
    expect(mocks.prisma.order.create).not.toHaveBeenCalled()
  })

  it('actualiza el estado de un pedido como administrador', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue(orderRow)
    mocks.prisma.order.update.mockResolvedValue({ ...orderRow, status: 'Enviado' })

    const { status, body } = await api(`/api/orders/${orderRow.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Enviado' },
    })

    expect(status).toBe(200)
    expect(body.status).toBe('Enviado')
    expect(mocks.prisma.order.update).toHaveBeenCalledWith({
      where: { id: orderRow.id },
      data: { status: 'Enviado' },
    })
  })

  it('repone stock al cancelar un pedido', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue(orderRow)
    mocks.prisma.order.update.mockResolvedValue({ ...orderRow, status: 'Cancelado' })

    const { status } = await api(`/api/orders/${orderRow.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Cancelado' },
    })

    expect(status).toBe(200)
    expect(mocks.prisma.product.updateMany).toHaveBeenCalledWith({
      where: { id: productRow.id },
      data: { stock: { increment: 2 } },
    })
  })

  it('no repone stock si el pedido ya estaba cancelado', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue({ ...orderRow, status: 'Cancelado' })
    mocks.prisma.order.update.mockResolvedValue({ ...orderRow, status: 'Cancelado' })

    const { status } = await api(`/api/orders/${orderRow.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Cancelado' },
    })

    expect(status).toBe(200)
    expect(mocks.prisma.product.updateMany).not.toHaveBeenCalled()
  })

  it('rechaza estados no configurados y pedidos inexistentes', async () => {
    mocks.prisma.order.findUnique.mockResolvedValue(orderRow)

    const unknownStatus = await api(`/api/orders/${orderRow.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Perdido' },
    })

    mocks.prisma.order.findUnique.mockResolvedValue(null)

    const missing = await api('/api/orders/999/status', {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Enviado' },
    })

    expect(unknownStatus.status).toBe(400)
    expect(missing.status).toBe(404)
    expect(mocks.prisma.order.update).not.toHaveBeenCalled()
  })

  it('rechaza la actualización de estado sin rol admin', async () => {
    const { status } = await api(`/api/orders/${orderRow.id}/status`, {
      method: 'PATCH',
      token: clientToken,
      body: { status: 'Enviado' },
    })

    expect(status).toBe(403)
    expect(mocks.prisma.order.update).not.toHaveBeenCalled()
  })
})
