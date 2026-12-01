import bcrypt from 'bcryptjs'
import { userModel } from '../models/user.model.js'
import { signToken } from '../utils/token.js'
import { serializeUser } from '../utils/serialize.js'
import { HttpError } from '../utils/httpError.js'

export async function login(req, res, next) {
  try {
    const { email, password } = req.validated.body
    const user = await userModel.findByEmail(email)
    const validPassword = user ? await bcrypt.compare(password, user.password) : false

    if (!validPassword) {
      throw new HttpError(401, 'Correo electrónico o contraseña incorrectos.')
    }

    res.json({
      token: signToken(user),
      user: serializeUser(user),
    })
  } catch (error) {
    next(error)
  }
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.validated.body
    const existing = await userModel.findByEmail(email)

    if (existing) {
      throw new HttpError(409, 'Ya existe una cuenta con ese correo electrónico.')
    }

    const user = await userModel.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: 'user',
    })

    res.status(201).json({
      token: signToken(user),
      user: serializeUser(user),
    })
  } catch (error) {
    next(error)
  }
}

export async function me(req, res, next) {
  try {
    const user = await userModel.findById(req.user.id)

    if (!user) {
      throw new HttpError(404, 'El usuario de la sesión no existe.')
    }

    res.json({ user: serializeUser(user) })
  } catch (error) {
    next(error)
  }
}
