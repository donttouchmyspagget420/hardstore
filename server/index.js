import 'dotenv/config'
import app from './app.js'
import { prisma } from './config/prisma.js'

const port = Number(process.env.PORT) || 3001

const server = app.listen(port, () => {
  console.log(`API de HardStore disponible en http://localhost:${port}/api`)
})

async function shutdown(signal) {
  console.log(`\n${signal} recibido. Cerrando el servidor...`)
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
