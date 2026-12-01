import { prisma } from '../config/prisma.js'

export const settingsModel = {
  get() {
    return prisma.settings.findFirst({ orderBy: { id: 'asc' } })
  },

  update(id, data) {
    return prisma.settings.update({ where: { id }, data })
  },
}
