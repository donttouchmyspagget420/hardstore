import { prisma } from '../config/prisma.js'

const publicSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
}

export const userModel = {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email } })
  },

  findById(id) {
    return prisma.user.findUnique({ where: { id } })
  },

  create(data) {
    return prisma.user.create({ data, select: publicSelect })
  },

  list() {
    return prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: publicSelect,
    })
  },

  update(id, data) {
    return prisma.user.update({
      where: { id },
      data,
      select: publicSelect,
    })
  },

  updateRole(id, role) {
    return prisma.user.update({
      where: { id },
      data: { role },
      select: publicSelect,
    })
  },

  countOrders(id) {
    return prisma.order.count({ where: { userId: id } })
  },

  countAdmins() {
    return prisma.user.count({ where: { role: 'admin' } })
  },

  remove(id) {
    return prisma.user.delete({ where: { id } })
  },
}
