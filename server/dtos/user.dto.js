import { z } from 'zod'

export const createUserSchema = z.object({
  name: z
    .string({ required_error: 'El nombre es obligatorio.' })
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres.')
    .max(80, 'El nombre es demasiado largo.'),
  email: z
    .string({ required_error: 'El correo electrónico es obligatorio.' })
    .trim()
    .toLowerCase()
    .email('Ingresá un correo electrónico válido.')
    .max(160, 'El correo electrónico es demasiado largo.'),
  password: z
    .string({ required_error: 'La contraseña es obligatoria.' })
    .min(6, 'La contraseña debe tener al menos 6 caracteres.')
    .max(72, 'La contraseña es demasiado larga.'),
  role: z
    .enum(['admin', 'user'], {
      errorMap: () => ({ message: 'El rol debe ser "admin" o "user".' }),
    })
    .default('user'),
})

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres.').max(80).optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Ingresá un correo electrónico válido.')
      .max(160)
      .optional(),
    password: z
      .string()
      .min(6, 'La contraseña debe tener al menos 6 caracteres.')
      .max(72, 'La contraseña es demasiado larga.')
      .optional(),
    role: z
      .enum(['admin', 'user'], {
        errorMap: () => ({ message: 'El rol debe ser "admin" o "user".' }),
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Indicá al menos un campo para actualizar.',
  })
