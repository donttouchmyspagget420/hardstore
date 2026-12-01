import { describe, expect, it } from 'vitest'
import { DEFAULT_IMAGE } from '../../src/utils/constants'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  getInitials,
  getStockState,
} from '../../src/utils/format'

describe('constantes', () => {
  it('define la imagen de respaldo del catálogo', () => {
    expect(DEFAULT_IMAGE).toBe('/images/placeholder.svg')
  })
})

describe('formatCurrency', () => {
  it('formatea importes en moneda es-AR', () => {
    const result = formatCurrency(1234.5)

    expect(result).toContain('$')
    expect(result).toContain('1.234,50')
  })

  it('acepta números como texto y redondea a dos decimales', () => {
    expect(formatCurrency('10.005')).toContain('10,01')
  })

  it('devuelve un guion para valores no numéricos', () => {
    expect(formatCurrency('abc')).toBe('—')
    expect(formatCurrency(undefined)).toBe('—')
    expect(formatCurrency(Number.NaN)).toBe('—')
  })
})

describe('formatNumber', () => {
  it('usa separadores de miles', () => {
    expect(formatNumber(1234567)).toBe('1.234.567')
    expect(formatNumber('2500')).toBe('2.500')
  })

  it('devuelve un guion para valores inválidos', () => {
    expect(formatNumber('abc')).toBe('—')
    expect(formatNumber(undefined)).toBe('—')
  })
})

describe('formatDate / formatDateTime', () => {
  it('formatea fechas válidas', () => {
    expect(formatDate('2024-05-10T15:00:00Z')).toMatch(/2024/)
    expect(formatDateTime('2024-05-10T15:30:00Z')).toMatch(/2024/)
  })

  it('devuelve un guion para fechas inválidas', () => {
    expect(formatDate('no-es-fecha')).toBe('—')
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime('no-es-fecha')).toBe('—')
  })
})

describe('getInitials', () => {
  it('toma la inicial de los dos primeros nombres', () => {
    expect(getInitials('Ana María Pérez')).toBe('AM')
    expect(getInitials('carlos cliente')).toBe('CC')
  })

  it('tolera espacios extra y nombres únicos', () => {
    expect(getInitials('  Lucía  ')).toBe('L')
    expect(getInitials('Juan')).toBe('J')
  })

  it('devuelve una cadena vacía sin nombre', () => {
    expect(getInitials()).toBe('')
    expect(getInitials('   ')).toBe('')
  })
})

describe('getStockState', () => {
  it('marca el producto agotado con stock cero', () => {
    expect(getStockState(0)).toEqual({
      label: 'Agotado',
      badge: 'text-bg-danger',
      tone: 'danger',
    })
    expect(getStockState('abc')).toEqual({
      label: 'Agotado',
      badge: 'text-bg-danger',
      tone: 'danger',
    })
  })

  it('advierte cuando quedan pocas unidades', () => {
    expect(getStockState(5)).toEqual({
      label: 'Últimas 5 unidades',
      badge: 'text-bg-warning',
      tone: 'warning',
    })
    expect(getStockState('2').label).toBe('Últimas 2 unidades')
  })

  it('marca como disponible desde seis unidades', () => {
    expect(getStockState(6)).toEqual({
      label: 'Disponible',
      badge: 'text-bg-success',
      tone: 'success',
    })
  })
})
