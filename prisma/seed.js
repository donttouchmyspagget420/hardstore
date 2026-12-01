import 'dotenv/config'
import fs from 'node:fs'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { slugify } from '../server/utils/slugify.js'

const prisma = new PrismaClient()
const seedPath = new URL('../db.json', import.meta.url)
const database = JSON.parse(fs.readFileSync(seedPath, 'utf8'))

function toDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? new Date() : date
}

async function main() {
  console.log('Sembrando la base de datos de HardStore...')

  // El orden respeta las claves foráneas.
  await prisma.review.deleteMany()
  await prisma.order.deleteMany()
  await prisma.product.deleteMany()
  await prisma.category.deleteMany()
  await prisma.user.deleteMany()
  await prisma.settings.deleteMany()

  const categories = await Promise.all(
    database.categories.map((category) =>
      prisma.category.create({
        data: {
          id: category.id,
          name: category.name,
          slug: slugify(category.name),
          icon: category.icon || 'bi-grid',
          text: category.text || '',
        },
      }),
    ),
  )

  const categoryByName = new Map(categories.map((category) => [category.name, category]))

  for (const product of database.products) {
    const category = categoryByName.get(product.category)

    if (!category) {
      throw new Error(`El producto "${product.name}" usa una categoría inexistente.`)
    }

    await prisma.product.create({
      data: {
        id: product.id,
        name: product.name,
        brand: product.brand || '',
        sku: product.sku || null,
        description: product.description,
        longDescription: product.longDescription || '',
        price: Number(product.price),
        categoryId: category.id,
        stock: Number(product.stock) || 0,
        image: product.image,
        featured: Boolean(product.featured),
        warranty: product.warranty || '12 meses',
        highlights: JSON.stringify(product.highlights || []),
        specs: JSON.stringify(product.specs || {}),
      },
    })
  }

  const users = new Map()

  for (const user of database.users) {
    users.set(user.id, {
      id: user.id,
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
    })
  }

  // Algunas opiniones y pedidos históricos pertenecen a usuarios que no
  // estaban en la colección de usuarios. Los creamos para respetar la relación.
  for (const review of database.reviews) {
    if (!users.has(review.userId)) {
      users.set(review.userId, {
        id: review.userId,
        name: review.userName,
        email: `${review.userId}@hardstore.com`,
        password: 'demo1234',
        role: 'user',
      })
    }
  }

  for (const order of database.orders) {
    if (!users.has(order.userId)) {
      users.set(order.userId, {
        id: order.userId,
        name: order.userName,
        email: order.userEmail || `${order.userId}@hardstore.com`,
        password: 'demo1234',
        role: 'user',
      })
    }
  }

  for (const user of users.values()) {
    await prisma.user.create({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        password: await bcrypt.hash(user.password, 10),
        role: user.role,
      },
    })
  }

  for (const review of database.reviews) {
    await prisma.review.create({
      data: {
        id: review.id,
        productId: review.productId,
        productName: review.productName,
        userId: review.userId,
        userName: review.userName,
        rating: Number(review.rating),
        comment: review.comment,
        likes: Number(review.likes) || 0,
        dislikes: Number(review.dislikes) || 0,
        likedBy: JSON.stringify(review.likedBy || []),
        dislikedBy: JSON.stringify(review.dislikedBy || []),
        createdAt: toDate(review.createdAt),
      },
    })
  }

  for (const order of database.orders) {
    await prisma.order.create({
      data: {
        id: order.id,
        userId: order.userId,
        userName: order.userName,
        userEmail: order.userEmail,
        items: JSON.stringify(order.items || []),
        subtotal: Number(order.subtotal) || 0,
        shipping: Number(order.shipping) || 0,
        total: Number(order.total) || 0,
        paymentMethod: order.paymentMethod,
        paymentDetail: order.paymentDetail || '',
        paymentStatus: order.paymentStatus || '',
        status: order.status || 'Confirmado',
        shippingAddress: JSON.stringify(order.shippingAddress || {}),
        createdAt: toDate(order.createdAt),
      },
    })
  }

  const settings = database.settings[0]

  if (settings) {
    await prisma.settings.create({
      data: {
        id: settings.id || 1,
        shipping: JSON.stringify(settings.shipping || {}),
        paymentMethods: JSON.stringify(settings.paymentMethods || []),
        cardBrands: JSON.stringify(settings.cardBrands || []),
        orderStatusFlow: JSON.stringify(settings.orderStatusFlow || []),
        orderStatuses: JSON.stringify(settings.orderStatuses || {}),
        provinces: JSON.stringify(settings.provinces || []),
      },
    })
  }

  const counts = {
    productos: await prisma.product.count(),
    categorias: await prisma.category.count(),
    usuarios: await prisma.user.count(),
    opiniones: await prisma.review.count(),
    pedidos: await prisma.order.count(),
    configuraciones: await prisma.settings.count(),
  }

  console.log('Datos cargados:', counts)
}

main()
  .catch((error) => {
    console.error('No se pudo sembrar la base de datos:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
