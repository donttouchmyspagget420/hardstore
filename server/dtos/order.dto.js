import { z } from 'zod'

const orderItemSchema = z.object({
  productId: z.coerce.number().int().positive('El producto no es válido.'),
  quantity: z.coerce
    .number()
    .int()
    .min(1, 'La cantidad mínima es 1.')
    .max(99, 'La cantidad máxima por producto es 99.'),
})

export const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, 'El pedido debe tener al menos un producto.'),
  paymentMethod: z.string().trim().min(1, 'Seleccioná un método de pago.').max(80),
  paymentDetail: z.string().trim().max(200).optional().default(''),
  paymentStatus: z.string().trim().max(120).optional().default('Pago aprobado (simulado)'),
  shippingAddress: z.object({
    fullName: z.string().trim().min(3, 'Ingresá el nombre completo.').max(120),
    address: z.string().trim().min(5, 'Ingresá una dirección válida.').max(200),
    city: z.string().trim().min(2, 'Ingresá la ciudad.').max(120),
    province: z.string().trim().min(2, 'Seleccioná la provincia.').max(120),
    postalCode: z.string().trim().min(2, 'Ingresá el código postal.').max(20),
    phone: z.string().trim().min(6, 'Ingresá un teléfono válido.').max(40),
  }),
})

export const updateOrderStatusSchema = z.object({
  status: z.string().trim().min(1, 'Indicá el nuevo estado.').max(40),
})
