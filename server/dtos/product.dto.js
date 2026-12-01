import { z } from 'zod'

export const createProductSchema = z.object({
  name: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres.').max(120),
  description: z
    .string()
    .trim()
    .min(10, 'La descripción debe tener al menos 10 caracteres.')
    .max(1200),
  longDescription: z.string().trim().max(5000).optional().default(''),
  price: z.coerce
    .number({ invalid_type_error: 'El precio debe ser un número.' })
    .positive('El precio debe ser mayor a 0.'),
  category: z.string().trim().min(1, 'Seleccioná una categoría.').max(80),
  stock: z.coerce
    .number({ invalid_type_error: 'Las existencias deben ser un número.' })
    .int('Las existencias deben ser un número entero.')
    .min(0, 'Las existencias no pueden ser negativas.'),
  image: z.string().trim().min(1, 'Indicá la imagen del producto.').max(1000),
  brand: z.string().trim().max(80).optional().default(''),
  sku: z.string().trim().max(60).optional().default(''),
  warranty: z.string().trim().max(60).optional().default('12 meses'),
  featured: z.boolean().optional().default(false),
  highlights: z.array(z.string().trim().min(1).max(300)).max(20).optional().default([]),
  specs: z.record(z.string().trim().max(80), z.string().trim().max(300)).optional().default({}),
})

export const updateProductSchema = createProductSchema.partial()
