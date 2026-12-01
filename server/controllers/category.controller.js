import { categoryModel } from '../models/category.model.js'
import { productModel } from '../models/product.model.js'
import { HttpError } from '../utils/httpError.js'
import { parseId } from '../utils/parseId.js'
import { serializeCategory } from '../utils/serialize.js'
import { slugify } from '../utils/slugify.js'

export async function listCategories(req, res, next) {
  try {
    const categories = await categoryModel.list()
    res.json(categories.map(serializeCategory))
  } catch (error) {
    next(error)
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name, icon, text } = req.validated.body
    const slug = slugify(name)

    if (!slug) {
      throw new HttpError(400, 'El nombre de la categoría no es válido.')
    }

    const duplicated = await categoryModel.findByName(name)

    if (duplicated) {
      throw new HttpError(409, 'Ya existe una categoría con ese nombre.')
    }

    const category = await categoryModel.create({ name, slug, icon, text })
    res.status(201).json(serializeCategory(category))
  } catch (error) {
    next(error)
  }
}

export async function updateCategory(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const existing = await categoryModel.findById(id)

    if (!existing) {
      throw new HttpError(404, 'La categoría que querés actualizar no existe.')
    }

    const values = req.validated.body
    const provided = req.body
    const data = {}

    if (Object.prototype.hasOwnProperty.call(provided, 'name')) {
      const duplicated = await categoryModel.findByName(values.name)

      if (duplicated && duplicated.id !== id) {
        throw new HttpError(409, 'Ya existe una categoría con ese nombre.')
      }

      data.name = values.name
      data.slug = slugify(values.name)
    }

    if (Object.prototype.hasOwnProperty.call(provided, 'icon')) data.icon = values.icon
    if (Object.prototype.hasOwnProperty.call(provided, 'text')) data.text = values.text

    if (Object.keys(data).length === 0) {
      throw new HttpError(400, 'No enviaste ningún campo para actualizar.')
    }

    const category = await categoryModel.update(id, data)
    res.json(serializeCategory(category))
  } catch (error) {
    next(error)
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const existing = await categoryModel.findById(id)

    if (!existing) {
      throw new HttpError(404, 'La categoría que querés eliminar no existe.')
    }

    const products = await productModel.countByCategory(id)

    if (products > 0) {
      throw new HttpError(
        409,
        `No podés eliminar "${existing.name}" porque tiene ${products} producto(s) asociado(s).`,
      )
    }

    await categoryModel.remove(id)
    res.status(204).send()
  } catch (error) {
    next(error)
  }
}
