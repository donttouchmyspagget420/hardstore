import jwt from 'jsonwebtoken'
import { prisma } from '../config/prisma.js'
import { HttpError } from '../utils/httpError.js'

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const [scheme, token] = header.split(' ')

    if (scheme !== 'Bearer' || !token) {
      throw new HttpError(401, 'Necesitás iniciar sesión para continuar.')
    }

    let payload
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      throw new HttpError(401, 'Tu sesión venció o el token no es válido.')
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    })

    if (!user) {
      throw new HttpError(401, 'La cuenta asociada a la sesión ya no existe.')
    }

    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}
