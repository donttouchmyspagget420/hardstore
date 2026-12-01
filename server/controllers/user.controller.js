import { userModel } from '../models/user.model.js'
import { serializeUser } from '../utils/serialize.js'
import { HttpError } from '../utils/httpError.js'

export async function listUsers(req, res, next) {
  try {
    const users = await userModel.list()
    res.json(users.map(serializeUser))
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
