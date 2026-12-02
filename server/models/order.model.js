import { prisma } from '../config/prisma.js'

export const orderModel = {
  list(where = {}) {
    return prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })
  },

  findById(id) {
    return prisma.order.findUnique({ where: { id } })
  },

  create(data, tx = prisma) {
    return tx.order.create({ data })
  },

  update(id, data, tx = prisma) {
    return tx.order.update({ where: { id }, data })
  },

  remove(id, tx = prisma) {
    return tx.order.delete({ where: { id } })
  },
}
