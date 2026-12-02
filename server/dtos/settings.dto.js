import { z } from 'zod'

const paymentMethodSchema = z.object({
  id: z.string().trim().min(1, 'El identificador del medio de pago es obligatorio.').max(40),
  label: z.string().trim().min(1, 'El nombre del medio de pago es obligatorio.').max(80),
  shortLabel: z.string().trim().max(40).optional().default(''),
  icon: z.string().trim().max(60).optional().default('bi-credit-card'),
  description: z.string().trim().max(240).optional().default(''),
  requiresCard: z.boolean().optional().default(false),
  allowsInstallments: z.boolean().optional().default(false),
})

const cardBrandSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(80),
  prefixes: z.array(z.string().trim().min(1).max(8)).min(1, 'Indicá al menos un prefijo.').max(20),
})

const orderStatusSchema = z.object({
  tone: z
    .enum(['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'])
    .optional()
    .default('secondary'),
  icon: z.string().trim().max(60).optional().default('bi-circle'),
  description: z.string().trim().max(240).optional().default(''),
})

export const updateSettingsSchema = z
  .object({
    shipping: z
      .object({
        cost: z.coerce.number({ invalid_type_error: 'El costo de envío debe ser un número.' }).min(0),
        freeThreshold: z.coerce
          .number({ invalid_type_error: 'El umbral de envío gratis debe ser un número.' })
          .min(0),
      })
      .optional(),
    paymentMethods: z.array(paymentMethodSchema).min(1, 'Indicá al menos un medio de pago.').max(20).optional(),
    cardBrands: z.array(cardBrandSchema).max(20).optional(),
    orderStatusFlow: z
      .array(z.string().trim().min(1, 'El estado no puede estar vacío.').max(40))
      .min(1, 'Indicá al menos un estado en el flujo.')
      .max(20)
      .optional(),
    orderStatuses: z.record(z.string().trim().min(1).max(40), orderStatusSchema).optional(),
    provinces: z
      .array(z.string().trim().min(1, 'La provincia no puede estar vacía.').max(80))
      .min(1, 'Indicá al menos una provincia.')
      .max(50)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Indicá al menos un campo de configuración para actualizar.',
  })
