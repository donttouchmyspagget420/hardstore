import jwt from 'jsonwebtoken'

export function signToken(user) {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    throw new Error('Falta configurar JWT_SECRET en el archivo .env.')
  }

  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  )
}
