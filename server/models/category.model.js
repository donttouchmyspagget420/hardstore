import { prisma } from '../config/prisma.js'

export const categoryModel = {
  list() {
    return prisma.category.findMany({ orderBy: { id: 'asc' } })
  },

  findById(id) {
    return prisma.category.findUnique({ where: { id } })
  },

  findByName(name) {
    return prisma.category.findUnique({ where: { name } })
  },

  findBySlug(slug) {
    return prisma.category.findUnique({ where: { slug } })
  },

  create(data) {
    return prisma.category.create({ data })
  },

  update(id, data) {
    return prisma.category.update({ where: { id }, data })
  },

  remove(id) {
    return prisma.category.delete({ where: { id } })
  },
}
