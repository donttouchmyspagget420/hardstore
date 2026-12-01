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
    return prisma.user.create({ data })
  },

  list() {
    return prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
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

  remove(id) {
    return prisma.user.delete({ where: { id } })
  },
}
