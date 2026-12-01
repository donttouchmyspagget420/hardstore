import { prisma } from '../config/prisma.js'

const withCategory = { category: true }

export const productModel = {
  list(where = {}) {
    return prisma.product.findMany({
      where,
      include: withCategory,
      orderBy: { id: 'asc' },
    })
  },

  findById(id) {
    return prisma.product.findUnique({
      where: { id },
      include: withCategory,
    })
  },

  create(data) {
    return prisma.product.create({
      data,
      include: withCategory,
    })
  },

  update(id, data) {
    return prisma.product.update({
      where: { id },
      data,
      include: withCategory,
    })
  },

  remove(id) {
    return prisma.product.delete({ where: { id } })
  },

  countByCategory(categoryId) {
    return prisma.product.count({ where: { categoryId } })
  },
}
