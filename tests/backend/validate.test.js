import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createProductSchema } from '../../server/dtos/product.dto.js'
import { validate } from '../../server/middlewares/validate.js'
import { HttpError } from '../../server/utils/httpError.js'

function runValidate(schema, request, source) {
  const req = { ...request }
  const res = {}
  const next = vi.fn()

  validate(schema, source)(req, res, next)

  return { req, next }
}

describe('middleware validate', () => {
  it('normaliza el body y aplica defaults del DTO', () => {
    const { req, next } = runValidate(createProductSchema, {
      body: {
        name: 'Producto válido',
        description: 'Una descripción suficientemente larga.',
        price: '25.50',
        category: 'Audio',
        stock: '3',
        image: '/images/producto.png',
      },
    })

    expect(next).toHaveBeenCalledWith()
    expect(req.validated.body).toMatchObject({
      name: 'Producto válido',
      price: 25.5,
      stock: 3,
      category: 'Audio',
      brand: '',
      sku: '',
      warranty: '12 meses',
      featured: false,
      longDescription: '',
      highlights: [],
      specs: {},
    })
  })

  it('responde 400 con el detalle de los campos inválidos', () => {
    const { req, next } = runValidate(createProductSchema, {
      body: {
        name: 'ab',
        description: 'corta',
        price: -1,
        category: '',
        stock: -2,
        image: '',
      },
    })

    const error = next.mock.calls[0][0]

    expect(error).toBeInstanceOf(HttpError)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Revisá los datos enviados.')
    expect(Array.isArray(error.details)).toBe(true)

    const fields = error.details.map((detail) => detail.field)
    expect(fields).toEqual(
      expect.arrayContaining(['name', 'description', 'price', 'category', 'stock', 'image']),
    )
    expect(req.validated).toBeUndefined()
  })

  it('valida el origen indicado y conserva las claves previas', () => {
    const querySchema = z.object({
      page: z.coerce.number().int().positive().default(1),
      search: z.string().trim().optional(),
    })

    const { req, next } = runValidate(querySchema, { query: {} }, 'query')

    expect(next).toHaveBeenCalledWith()
    expect(req.validated.query).toEqual({ page: 1 })
  })

  it('acumula body y query en req.validated', () => {
    const req = { body: { name: 'Audio' }, query: {} }
    const next = vi.fn()

    validate(z.object({ name: z.string().min(2) }))(req, {}, next)
    validate(
      z.object({ page: z.coerce.number().default(2) }),
      'query',
    )(req, {}, next)

    expect(req.validated).toEqual({
      body: { name: 'Audio' },
      query: { page: 2 },
    })
  })

  it('usa el nombre del origen cuando el error no tiene path', () => {
    const schema = z.string()
    const { next } = runValidate(schema, { body: 123 })

    const error = next.mock.calls[0][0]

    expect(error.status).toBe(400)
    expect(error.details[0].field).toBe('body')
  })
})
