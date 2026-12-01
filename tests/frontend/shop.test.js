import { describe, expect, it } from 'vitest'
import { detectCardBrand, getPaymentMethod } from '../../src/utils/shop'

const methods = [
  { id: 'card', label: 'Tarjeta de crédito' },
  { id: 'cash', label: 'Efectivo' },
  { id: 'transfer', label: 'Transferencia' },
]

const brands = [
  { label: 'Visa', prefixes: ['4'] },
  { label: 'Mastercard', prefixes: ['51', '52', '53', '54', '55'] },
  { label: 'American Express', prefixes: ['34', '37'] },
]

describe('getPaymentMethod', () => {
  it('encuentra el método por id', () => {
    expect(getPaymentMethod(methods, 'cash')).toEqual(methods[1])
  })

  it('usa el primero como fallback', () => {
    expect(getPaymentMethod(methods, 'inexistente')).toEqual(methods[0])
    expect(getPaymentMethod(methods)).toEqual(methods[0])
  })

  it('devuelve null si no hay métodos', () => {
    expect(getPaymentMethod([], 'card')).toBeNull()
    expect(getPaymentMethod()).toBeNull()
  })
})

describe('detectCardBrand', () => {
  it('detecta la marca por el prefijo de la tarjeta', () => {
    expect(detectCardBrand('4111 1111 1111 1111', brands)).toBe('Visa')
    expect(detectCardBrand('5555-5555-5555-4444', brands)).toBe('Mastercard')
    expect(detectCardBrand('3782 822463 10005', brands)).toBe('American Express')
  })

  it('acepta números sin formato', () => {
    expect(detectCardBrand(4111111111111111, brands)).toBe('Visa')
  })

  it('devuelve "Tarjeta" cuando no puede determinarla', () => {
    expect(detectCardBrand('', brands)).toBe('Tarjeta')
    expect(detectCardBrand(null, brands)).toBe('Tarjeta')
    expect(detectCardBrand('9999 9999', brands)).toBe('Tarjeta')
    expect(detectCardBrand('4111', [])).toBe('Tarjeta')
  })
})
