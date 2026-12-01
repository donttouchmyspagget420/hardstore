import { describe, expect, it } from 'vitest'
import { HttpError } from '../../server/utils/httpError.js'
import { parseId } from '../../server/utils/parseId.js'
import { slugify } from '../../server/utils/slugify.js'
import {
  parseJson,
  serializeCategory,
  serializeOrder,
  serializeProduct,
  serializeReview,
  serializeSettings,
  serializeUser,
  stringifyJson,
} from '../../server/utils/serialize.js'

describe('slugify', () => {
  it('normaliza tildes, mayúsculas y separadores', () => {
    expect(slugify('  Notebooks Gamer  ')).toBe('notebooks-gamer')
    expect(slugify('Acción y Reacción')).toBe('accion-y-reaccion')
    expect(slugify('Audio & Video / Profesional')).toBe('audio-video-profesional')
  })

  it('elimina guiones sobrantes y devuelve cadena vacía sin texto', () => {
    expect(slugify('---Hola---')).toBe('hola')
    expect(slugify('')).toBe('')
    expect(slugify()).toBe('')
  })
})

describe('parseId', () => {
  it('convierte identificadores numéricos válidos', () => {
    expect(parseId('12')).toBe(12)
    expect(parseId(7)).toBe(7)
  })

  it('rechaza valores inválidos con un HttpError 400', () => {
    for (const value of ['abc', 0, -3, 1.5, '', null, undefined]) {
      expect(() => parseId(value)).toThrowError(HttpError)
      try {
        parseId(value)
      } catch (error) {
        expect(error.status).toBe(400)
        expect(error.message).toBe('El identificador no es válido.')
      }
    }
  })
})

describe('HttpError', () => {
  it('conserva estado, mensaje y detalles', () => {
    const error = new HttpError(409, 'Conflicto', [{ field: 'name', message: 'Duplicado' }])

    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('HttpError')
    expect(error.status).toBe(409)
    expect(error.message).toBe('Conflicto')
    expect(error.details).toEqual([{ field: 'name', message: 'Duplicado' }])
  })
})

describe('parseJson / stringifyJson', () => {
  it('parsea JSON válido y usa el fallback ante errores', () => {
    expect(parseJson('{"a":1}', {})).toEqual({ a: 1 })
    expect(parseJson('[1,2]', [])).toEqual([1, 2])
    expect(parseJson('no-es-json', [])).toEqual([])
    expect(parseJson(null, 'fallback')).toBe('fallback')
  })

  it('deja pasar valores que ya son objetos', () => {
    const value = { a: 1 }
    expect(parseJson(value, {})).toBe(value)
  })

  it('serializa valores y respeta el fallback', () => {
    expect(stringifyJson({ a: 1 })).toBe('{"a":1}')
    expect(stringifyJson(undefined, '[]')).toBe('[]')
    expect(stringifyJson(undefined, '{}')).toBe('{}')
    expect(stringifyJson(undefined, 'sin-json')).toBe('sin-json')
  })
})

describe('serializadores', () => {
  it('serializa usuarios sin exponer la contraseña', () => {
    const user = {
      id: 'u-admin',
      name: 'Ana',
      email: 'ana@hardstore.com',
      role: 'admin',
      password: 'hash-secreto',
      createdAt: '2026-01-01T00:00:00.000Z',
    }

    const result = serializeUser(user)

    expect(result).toEqual({
      id: 'u-admin',
      name: 'Ana',
      email: 'ana@hardstore.com',
      role: 'admin',
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    expect(result).not.toHaveProperty('password')
    expect(serializeUser(null)).toBeNull()
  })

  it('serializa categorías', () => {
    const category = {
      id: 3,
      name: 'Audio',
      slug: 'audio',
      icon: 'bi-headphones',
      text: 'Sonido',
      products: [{ id: 1 }],
    }

    expect(serializeCategory(category)).toEqual({
      id: 3,
      name: 'Audio',
      slug: 'audio',
      icon: 'bi-headphones',
      text: 'Sonido',
    })
    expect(serializeCategory(undefined)).toBeNull()
  })

  it('serializa productos con su categoría y campos JSON', () => {
    const product = {
      id: 9,
      name: 'Auriculares',
      brand: 'Nova',
      sku: 'NV-9',
      description: 'Auriculares inalámbricos',
      longDescription: '',
      price: 99.99,
      categoryId: 3,
      category: { id: 3, name: 'Audio' },
      stock: 4,
      image: '/images/auriculares.png',
      featured: true,
      warranty: '12 meses',
      highlights: '["Bluetooth 5.3","Cancelación de ruido"]',
      specs: '{"Color":"Negro"}',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    }

    const result = serializeProduct(product)

    expect(result.category).toBe('Audio')
    expect(result.categoryId).toBe(3)
    expect(result.highlights).toEqual(['Bluetooth 5.3', 'Cancelación de ruido'])
    expect(result.specs).toEqual({ Color: 'Negro' })
    expect(result.price).toBe(99.99)
    expect(serializeProduct(null)).toBeNull()
  })

  it('tolera JSON inválido en los campos del producto', () => {
    const result = serializeProduct({ id: 1, highlights: 'roto', specs: 'roto' })

    expect(result.highlights).toEqual([])
    expect(result.specs).toEqual({})
  })

  it('serializa reseñas con votos y autores', () => {
    const review = {
      id: 5,
      productId: 2,
      productName: 'Teclado',
      userId: 'u-cliente',
      userName: 'Carlos',
      rating: 4,
      comment: 'Muy bueno',
      likes: 1,
      dislikes: 0,
      likedBy: '["u-admin"]',
      dislikedBy: '[]',
      createdAt: '2026-02-01T00:00:00.000Z',
    }

    const result = serializeReview(review)

    expect(result.likedBy).toEqual(['u-admin'])
    expect(result.dislikedBy).toEqual([])
    expect(result.likes).toBe(1)
    expect(serializeReview(null)).toBeNull()
  })

  it('serializa pedidos con ítems y dirección', () => {
    const order = {
      id: 6,
      userId: 'u-cliente',
      userName: 'Carlos',
      userEmail: 'user@hardstore.com',
      items: '[{"productId":2,"quantity":1}]',
      subtotal: 50,
      shipping: 0,
      total: 50,
      paymentMethod: 'Tarjeta',
      paymentDetail: 'Visa •••• 4242',
      paymentStatus: 'Aprobado',
      status: 'Confirmado',
      shippingAddress: '{"city":"CABA"}',
      createdAt: '2026-03-01T00:00:00.000Z',
    }

    const result = serializeOrder(order)

    expect(result.items).toEqual([{ productId: 2, quantity: 1 }])
    expect(result.shippingAddress).toEqual({ city: 'CABA' })
    expect(result.total).toBe(50)
    expect(serializeOrder(null)).toBeNull()
  })

  it('serializa la configuración de la tienda', () => {
    const settings = {
      id: 1,
      shipping: '{"cost":1500,"freeThreshold":100000}',
      paymentMethods: '[{"id":"card","label":"Tarjeta"}]',
      cardBrands: '[]',
      orderStatusFlow: '["Confirmado","Preparando"]',
      orderStatuses: '{"Confirmado":{"badge":"text-bg-success"}}',
      provinces: '["Buenos Aires"]',
    }

    const result = serializeSettings(settings)

    expect(result.shipping).toEqual({ cost: 1500, freeThreshold: 100000 })
    expect(result.paymentMethods).toHaveLength(1)
    expect(result.orderStatusFlow).toEqual(['Confirmado', 'Preparando'])
    expect(result.orderStatuses.Confirmado).toEqual({ badge: 'text-bg-success' })
    expect(result.provinces).toEqual(['Buenos Aires'])
    expect(serializeSettings(null)).toBeNull()
  })
})
