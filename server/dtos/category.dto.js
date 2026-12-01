import { z } from 'zod'

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(60),
  icon: z.string().trim().min(1).max(60).optional().default('bi-grid'),
  text: z.string().trim().max(240).optional().default(''),
})

export const updateCategorySchema = createCategorySchema.partial()
