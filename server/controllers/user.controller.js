import bcrypt from 'bcryptjs'
import { userModel } from '../models/user.model.js'
import { serializeUser } from '../utils/serialize.js'
import { HttpError } from '../utils/httpError.js'

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

export async function listUsers(req, res, next) {
  try {
    const users = await userModel.list()
    res.json(users.map(serializeUser))
  } catch (error) {
    next(error)
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, email, password, role } = req.validated.body
    const existing = await userModel.findByEmail(email)

    if (existing) {
      throw new HttpError(409, 'Ya existe una cuenta con ese correo electrónico.')
    }

    const user = await userModel.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role,
    })

    res.status(201).json(serializeUser(user))
  } catch (error) {
    next(error)
  }
}

export async function updateUser(req, res, next) {
  try {
    const id = req.params.id
    const existing = await userModel.findById(id)

    if (!existing) {
      throw new HttpError(404, 'El usuario que querés actualizar no existe.')
    }

    const values = req.validated.body
    const provided = req.body
    const data = {}

    if (has(provided, 'name')) data.name = values.name

    if (has(provided, 'email')) {
      const duplicated = await userModel.findByEmail(values.email)

      if (duplicated && duplicated.id !== id) {
        throw new HttpError(409, 'Ya existe una cuenta con ese correo electrónico.')
      }

      data.email = values.email
    }

    if (has(provided, 'password')) {
      data.password = await bcrypt.hash(values.password, 10)
    }

    if (has(provided, 'role')) {
      if (id === req.user.id) {
        throw new HttpError(400, 'No podés cambiar tu propio rol.')
      }

      data.role = values.role
    }

    if (Object.keys(data).length === 0) {
      throw new HttpError(400, 'No enviaste ningún campo para actualizar.')
    }

    const user = await userModel.update(id, data)
    res.json(serializeUser(user))
  } catch (error) {
    next(error)
  }
}

export async function updateUserRole(req, res, next) {
  try {
    if (req.params.id === req.user.id) {
      throw new HttpError(400, 'No podés cambiar tu propio rol.')
    }

    const user = await userModel.updateRole(req.params.id, req.validated.body.role)
    res.json(serializeUser(user))
  } catch (error) {
    next(error)
  }
}

export async function deleteUser(req, res, next) {
  try {
    const id = req.params.id

    if (id === req.user.id) {
      throw new HttpError(400, 'No podés eliminar tu propia cuenta.')
    }

    const existing = await userModel.findById(id)

    if (!existing) {
      throw new HttpError(404, 'El usuario que querés eliminar no existe.')
    }

    const orders = await userModel.countOrders(id)

    if (orders > 0) {
      throw new HttpError(
        409,
        'No podés eliminar un usuario que tiene pedidos registrados. Cambiale el rol o conservá su historial.',
      )
    }

    if (existing.role === 'admin') {
      const admins = await userModel.countAdmins()

      if (admins <= 1) {
        throw new HttpError(409, 'No podés eliminar al último administrador de la tienda.')
      }
    }

    await userModel.remove(id)
    res.status(204).send()
  } catch (error) {
    next(error)
  }
}
