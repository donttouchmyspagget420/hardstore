import { describe, expect, it } from 'vitest'
import {
  calculateShipping,
  calculateSubtotal,
  calculateTotals,
  roundCurrency,
} from '../../src/utils/cart'

const items = [
  { price: 10.5, quantity: 2 },
  { price: '5.25', quantity: '4' },
]

describe('roundCurrency', () => {
  it('redondea a dos decimales evitando errores de punto flotante', () => {
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3)
    expect(roundCurrency(10.005)).toBe(10.01)
    expect(roundCurrency('3.333')).toBe(3.33)
  })
})

describe('calculateSubtotal', () => {
  it('suma precio por cantidad de cada ítem', () => {
    expect(calculateSubtotal(items)).toBe(42)
  })

  it('devuelve cero con un carrito vacío', () => {
    expect(calculateSubtotal()).toBe(0)
    expect(calculateSubtotal([])).toBe(0)
  })
})

describe('calculateShipping', () => {
  const shipping = { cost: 1500, freeThreshold: 50000 }

  it('no cobra envío con subtotal cero', () => {
    expect(calculateShipping(0, shipping)).toBe(0)
  })

  it('cobra el costo configurado por debajo del umbral', () => {
    expect(calculateShipping(49999, shipping)).toBe(1500)
  })

  it('libera el envío al alcanzar el umbral', () => {
    expect(calculateShipping(50000, shipping)).toBe(0)
    expect(calculateShipping(75000, shipping)).toBe(0)
  })

  it('devuelve cero si la configuración es incompleta', () => {
    expect(calculateShipping(1000, {})).toBe(0)
    expect(calculateShipping(1000, { cost: 'abc', freeThreshold: 100 })).toBe(0)
  })
})

describe('calculateTotals', () => {
  const shipping = { cost: 1500, freeThreshold: 100 }

  it('calcula subtotal, envío, total y lo que falta para el envío gratis', () => {
    const totals = calculateTotals([{ price: 40, quantity: 2 }], {
      cost: 1500,
      freeThreshold: 100,
    })

    expect(totals).toEqual({
      subtotal: 80,
      shipping: 1500,
      total: 1580,
      missingForFreeShipping: 20,
    })
  })

  it('no cobra envío cuando se supera el umbral', () => {
    const totals = calculateTotals([{ price: 100, quantity: 1 }], {
      cost: 1500,
      freeThreshold: 100,
    })

    expect(totals.shipping).toBe(0)
    expect(totals.total).toBe(100)
    expect(totals.missingForFreeShipping).toBe(0)
  })

  it('maneja un carrito vacío y configuración sin umbral', () => {
    expect(calculateTotals([], shipping)).toEqual({
      subtotal: 0,
      shipping: 0,
      total: 0,
      missingForFreeShipping: 100,
    })

    expect(calculateTotals(items, {})).toEqual({
      subtotal: 42,
      shipping: 0,
      total: 42,
      missingForFreeShipping: 0,
    })
  })
})
