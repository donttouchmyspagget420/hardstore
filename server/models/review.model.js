import { prisma } from '../config/prisma.js'

export const reviewModel = {
  list(where = {}) {
    return prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })
  },

  findById(id) {
    return prisma.review.findUnique({ where: { id } })
  },

  create(data) {
    return prisma.review.create({ data })
  },

  update(id, data) {
    return prisma.review.update({ where: { id }, data })
  },

  remove(id) {
    return prisma.review.delete({ where: { id } })
  },
}
