import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

// Una única instancia reutilizable durante toda la vida del proceso.
export const prisma = new PrismaClient()
