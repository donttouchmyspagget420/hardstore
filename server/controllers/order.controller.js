import { prisma } from '../config/prisma.js'
import { orderModel } from '../models/order.model.js'
import { settingsModel } from '../models/settings.model.js'
import { HttpError } from '../utils/httpError.js'
import { parseId } from '../utils/parseId.js'
import { parseJson, serializeOrder, stringifyJson } from '../utils/serialize.js'

const roundCurrency = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100

export async function listOrders(req, res, next) {
  try {
    const where = {}

    if (req.user.role === 'admin') {
      if (req.query.userId) where.userId = String(req.query.userId)
    } else {
      where.userId = req.user.id
    }

    const orders = await orderModel.list(where)
    res.json(orders.map(serializeOrder))
  } catch (error) {
    next(error)
  }
}

export async function getOrder(req, res, next) {
  try {
    const order = await orderModel.findById(parseId(req.params.id))

    if (!order) {
      throw new HttpError(404, 'El pedido solicitado no existe.')
    }

    if (order.userId !== req.user.id && req.user.role !== 'admin') {
      throw new HttpError(403, 'No tenés permisos para ver este pedido.')
    }

    res.json(serializeOrder(order))
  } catch (error) {
    next(error)
  }
}

export async function createOrder(req, res, next) {
  try {
    const { items, paymentMethod, paymentDetail, paymentStatus, shippingAddress } =
      req.validated.body

    const productIds = [...new Set(items.map((item) => item.productId))]
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: { category: true },
    })

    if (products.length !== productIds.length) {
      throw new HttpError(400, 'Uno de los productos del carrito ya no existe.')
    }

    const productMap = new Map(products.map((product) => [product.id, product]))
    let subtotal = 0

    const orderItems = items.map((item) => {
      const product = productMap.get(item.productId)

      if (product.stock < item.quantity) {
        throw new HttpError(
          409,
          `No hay existencias suficientes de "${product.name}". Disponibles: ${product.stock}.`,
        )
      }

      subtotal += product.price * item.quantity

      return {
        productId: product.id,
        name: product.name,
        category: product.category?.name || '',
        price: product.price,
        quantity: item.quantity,
        image: product.image,
      }
    })

    subtotal = roundCurrency(subtotal)

    const settings = await settingsModel.get()
    const shippingConfig = parseJson(settings?.shipping, {})
    const freeThreshold = Number(shippingConfig.freeThreshold) || 0
    const shippingCost = Number(shippingConfig.cost) || 0
    const shipping = subtotal >= freeThreshold ? 0 : roundCurrency(shippingCost)
    const total = roundCurrency(subtotal + shipping)

    const created = await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const result = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        })

        if (result.count === 0) {
          throw new HttpError(
            409,
            `No hay existencias suficientes de "${productMap.get(item.productId).name}".`,
          )
        }
      }

      return orderModel.create(
        {
          userId: req.user.id,
          userName: req.user.name,
          userEmail: req.user.email,
          items: stringifyJson(orderItems, '[]'),
          subtotal,
          shipping,
          total,
          paymentMethod,
          paymentDetail,
          paymentStatus,
          status: 'Confirmado',
          shippingAddress: stringifyJson(shippingAddress, '{}'),
        },
        tx,
      )
    })

    res.status(201).json(serializeOrder(created))
  } catch (error) {
    next(error)
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const { status } = req.validated.body
    const order = await orderModel.findById(id)

    if (!order) {
      throw new HttpError(404, 'El pedido que querés actualizar no existe.')
    }

    const settings = await settingsModel.get()
    const statuses = Object.keys(parseJson(settings?.orderStatuses, {}))

    if (!statuses.includes(status)) {
      throw new HttpError(400, `El estado "${status}" no está configurado.`)
    }

    if (order.status === status) {
      return res.json(serializeOrder(order))
    }

    const restoreStock = status === 'Cancelado' && order.status !== 'Cancelado'
    const items = parseJson(order.items, [])

    const updated = await prisma.$transaction(async (tx) => {
      if (restoreStock) {
        for (const item of items) {
          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: Number(item.quantity) || 0 } },
          })
        }
      }

      return tx.order.update({ where: { id }, data: { status } })
    })

    res.json(serializeOrder(updated))
  } catch (error) {
    next(error)
  }
}

export async function deleteOrder(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const order = await orderModel.findById(id)

    if (!order) {
      throw new HttpError(404, 'El pedido que querés eliminar no existe.')
    }

    const items = parseJson(order.items, [])

    await prisma.$transaction(async (tx) => {
      if (order.status !== 'Cancelado') {
        for (const item of items) {
          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: Number(item.quantity) || 0 } },
          })
        }
      }

      return orderModel.remove(id, tx)
    })

    res.status(204).send()
  } catch (error) {
    next(error)
  }
}
