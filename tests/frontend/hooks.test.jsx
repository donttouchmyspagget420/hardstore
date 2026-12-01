// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  getAll: vi.fn(),
  getById: vi.fn(),
  reviewGetAll: vi.fn(),
  reviewGetByProduct: vi.fn(),
  reviewCreate: vi.fn(),
  reviewRemove: vi.fn(),
  reviewVote: vi.fn(),
  orderGetAll: vi.fn(),
  orderGetByUser: vi.fn(),
  orderGetById: vi.fn(),
}))

vi.mock('../../src/services/api', () => ({
  productApi: {
    getAll: api.getAll,
    getById: api.getById,
  },
  reviewApi: {
    getAll: api.reviewGetAll,
    getByProduct: api.reviewGetByProduct,
    create: api.reviewCreate,
    remove: api.reviewRemove,
    vote: api.reviewVote,
  },
  orderApi: {
    getAll: api.orderGetAll,
    getByUser: api.orderGetByUser,
    getById: api.orderGetById,
  },
}))

import { useOrder, useOrders } from '../../src/hooks/useOrders'
import { useProduct, useProducts } from '../../src/hooks/useProducts'
import { useReviews } from '../../src/hooks/useReviews'

afterEach(cleanup)

beforeEach(() => {
  vi.resetAllMocks()
})

describe('useProducts', () => {
  it('carga los productos y desactiva el estado de carga', async () => {
    api.getAll.mockResolvedValue([{ id: 1 }, { id: 2 }])

    const { result } = renderHook(() => useProducts())

    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.products).toEqual([{ id: 1 }, { id: 2 }])
    expect(result.current.error).toBeNull()
  })

  it('normaliza respuestas que no son arreglos', async () => {
    api.getAll.mockResolvedValue({ data: [] })

    const { result } = renderHook(() => useProducts())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.products).toEqual([])
  })

  it('expone el mensaje de error de la API', async () => {
    api.getAll.mockRejectedValue(new Error('La API no responde'))

    const { result } = renderHook(() => useProducts())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBe('La API no responde')
    expect(result.current.products).toEqual([])
  })

  it('vuelve a consultar al ejecutar refetch', async () => {
    api.getAll
      .mockResolvedValueOnce([{ id: 1 }])
      .mockResolvedValueOnce([{ id: 1 }, { id: 2 }])

    const { result } = renderHook(() => useProducts())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.products).toHaveLength(1)

    act(() => result.current.refetch())

    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.products).toHaveLength(2)
    expect(api.getAll).toHaveBeenCalledTimes(2)
  })
})

describe('useProduct', () => {
  it('carga un producto por id', async () => {
    api.getById.mockResolvedValue({ id: 7, name: 'Teclado' })

    const { result } = renderHook(() => useProduct(7))

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(api.getById).toHaveBeenCalledWith(7)
    expect(result.current.product).toEqual({ id: 7, name: 'Teclado' })
    expect(result.current.error).toBeNull()
  })

  it('expone el error cuando el producto no se puede cargar', async () => {
    api.getById.mockRejectedValue(new Error('Producto inexistente'))

    const { result } = renderHook(() => useProduct(99))

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBe('Producto inexistente')
    expect(result.current.product).toBeNull()
  })

  it('limpia el producto y recarga con refetch', async () => {
    api.getById
      .mockResolvedValueOnce({ id: 7, name: 'Teclado' })
      .mockResolvedValueOnce({ id: 7, name: 'Teclado actualizado' })

    const { result } = renderHook(() => useProduct(7))
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.refetch())

    expect(result.current.product).toBeNull()
    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.product).toEqual({ id: 7, name: 'Teclado actualizado' })
    expect(api.getById).toHaveBeenCalledTimes(2)
  })
})

describe('useReviews', () => {
  it('consulta las reseñas de un producto', async () => {
    api.reviewGetByProduct.mockResolvedValue([{ id: 1, productId: 5 }])

    const { result } = renderHook(() => useReviews(5))

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(api.reviewGetByProduct).toHaveBeenCalledWith(5)
    expect(result.current.reviews).toEqual([{ id: 1, productId: 5 }])
  })

  it('consulta todas las reseñas cuando no recibe producto', async () => {
    api.reviewGetAll.mockResolvedValue([])

    const { result } = renderHook(() => useReviews())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(api.reviewGetAll).toHaveBeenCalledTimes(1)
    expect(api.reviewGetByProduct).not.toHaveBeenCalled()
  })

  it('agrega al inicio la reseña creada', async () => {
    api.reviewGetByProduct.mockResolvedValue([{ id: 1 }])
    api.reviewCreate.mockResolvedValue({ id: 2, comment: 'Nueva' })

    const { result } = renderHook(() => useReviews(5))
    await waitFor(() => expect(result.current.loading).toBe(false))

    const payload = { productId: 5, rating: 5, comment: 'Nueva' }
    let created

    await act(async () => {
      created = await result.current.createReview(payload)
    })

    expect(api.reviewCreate).toHaveBeenCalledWith(payload)
    expect(created).toEqual({ id: 2, comment: 'Nueva' })
    expect(result.current.reviews).toEqual([{ id: 2, comment: 'Nueva' }, { id: 1 }])
  })

  it('quita la reseña eliminada comparando ids como texto', async () => {
    api.reviewGetByProduct.mockResolvedValue([{ id: 1 }, { id: 2 }])
    api.reviewRemove.mockResolvedValue(null)

    const { result } = renderHook(() => useReviews(5))
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.removeReview('1')
    })

    expect(api.reviewRemove).toHaveBeenCalledWith('1')
    expect(result.current.reviews).toEqual([{ id: 2 }])
  })

  it('reemplaza la reseña con el resultado del voto', async () => {
    api.reviewGetByProduct.mockResolvedValue([{ id: 1, likes: 0 }])
    api.reviewVote.mockResolvedValue({ id: 1, likes: 1 })

    const { result } = renderHook(() => useReviews(5))
    await waitFor(() => expect(result.current.loading).toBe(false))

    let updated

    await act(async () => {
      updated = await result.current.voteReview(1, 'u-cliente', 'like')
    })

    expect(api.reviewVote).toHaveBeenCalledWith(1, 'like')
    expect(updated).toEqual({ id: 1, likes: 1 })
    expect(result.current.reviews).toEqual([{ id: 1, likes: 1 }])
  })

  it('recarga las reseñas al ejecutar refetch', async () => {
    api.reviewGetByProduct.mockResolvedValue([{ id: 1 }])

    const { result } = renderHook(() => useReviews(5))
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.refetch())

    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(api.reviewGetByProduct).toHaveBeenCalledTimes(2)
  })
})

describe('useOrders', () => {
  it('consulta los pedidos del usuario indicado', async () => {
    api.orderGetByUser.mockResolvedValue([{ id: 6 }])

    const { result } = renderHook(() => useOrders('u-cliente'))

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(api.orderGetByUser).toHaveBeenCalledWith('u-cliente')
    expect(api.orderGetAll).not.toHaveBeenCalled()
    expect(result.current.orders).toEqual([{ id: 6 }])
  })

  it('consulta todos los pedidos sin usuario', async () => {
    api.orderGetAll.mockResolvedValue([{ id: 1 }, { id: 2 }])

    const { result } = renderHook(() => useOrders())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(api.orderGetAll).toHaveBeenCalledTimes(1)
    expect(result.current.orders).toHaveLength(2)
  })

  it('normaliza respuestas inválidas y expone errores', async () => {
    api.orderGetAll.mockResolvedValueOnce({ orders: [] })

    const { result, unmount } = renderHook(() => useOrders())
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.orders).toEqual([])
    unmount()

    api.orderGetAll.mockRejectedValueOnce(new Error('Error de pedidos'))

    const second = renderHook(() => useOrders())
    await waitFor(() => expect(second.result.current.loading).toBe(false))

    expect(second.result.current.error).toBe('Error de pedidos')
  })

  it('recarga con refetch', async () => {
    api.orderGetAll.mockResolvedValue([])

    const { result } = renderHook(() => useOrders())
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.refetch())

    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(api.orderGetAll).toHaveBeenCalledTimes(2)
  })
})

describe('useOrder', () => {
  it('carga un pedido por id', async () => {
    api.orderGetById.mockResolvedValue({ id: 6, status: 'Confirmado' })

    const { result } = renderHook(() => useOrder(6))

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(api.orderGetById).toHaveBeenCalledWith(6)
    expect(result.current.order).toEqual({ id: 6, status: 'Confirmado' })
  })

  it('expone el error y permite reintentar', async () => {
    api.orderGetById.mockRejectedValueOnce(new Error('Pedido inexistente'))

    const { result } = renderHook(() => useOrder(99))
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBe('Pedido inexistente')
    expect(result.current.order).toBeNull()

    api.orderGetById.mockResolvedValueOnce({ id: 99 })
    act(() => result.current.refetch())

    expect(result.current.order).toBeNull()
    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.order).toEqual({ id: 99 })
    expect(result.current.error).toBeNull()
  })
})
