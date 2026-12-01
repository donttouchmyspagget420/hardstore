import { z } from 'zod'

export const createReviewSchema = z.object({
  productId: z.coerce.number().int().positive('El producto no es válido.'),
  rating: z.coerce
    .number()
    .int()
    .min(1, 'La calificación mínima es 1.')
    .max(5, 'La calificación máxima es 5.'),
  comment: z
    .string()
    .trim()
    .min(10, 'Escribí un comentario de al menos 10 caracteres.')
    .max(500, 'El comentario no puede superar los 500 caracteres.'),
})

export const updateReviewSchema = z
  .object({
    rating: z.coerce.number().int().min(1).max(5).optional(),
    comment: z.string().trim().min(10).max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Indicá al menos un campo para actualizar.',
  })

export const voteReviewSchema = z.object({
  vote: z.enum(['like', 'dislike'], {
    errorMap: () => ({ message: 'El voto debe ser "like" o "dislike".' }),
  }),
})
