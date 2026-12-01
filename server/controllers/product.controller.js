import { categoryModel } from '../models/category.model.js'
import { productModel } from '../models/product.model.js'
import { HttpError } from '../utils/httpError.js'
import { parseId } from '../utils/parseId.js'
import { serializeProduct, stringifyJson } from '../utils/serialize.js'

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

async function resolveCategory(name) {
  const category = await categoryModel.findByName(name)

  if (!category) {
    throw new HttpError(400, `La categoría "${name}" no existe.`)
  }

  return category
}

export async function listProducts(req, res, next) {
  try {
    const where = {}

    if (req.query.category) {
      const category = await categoryModel.findByName(String(req.query.category))
      where.categoryId = category ? category.id : -1
    }

    if (req.query.featured === 'true') where.featured = true
    if (req.query.featured === 'false') where.featured = false

    if (req.query.search) {
      const term = String(req.query.search).trim()
      where.OR = [
        { name: { contains: term } },
        { brand: { contains: term } },
        { description: { contains: term } },
      ]
    }

    const products = await productModel.list(where)
    res.json(products.map(serializeProduct))
  } catch (error) {
    next(error)
  }
}

export async function getProduct(req, res, next) {
  try {
    const product = await productModel.findById(parseId(req.params.id))

    if (!product) {
      throw new HttpError(404, 'El producto solicitado no existe o fue eliminado.')
    }

    res.json(serializeProduct(product))
  } catch (error) {
    next(error)
  }
}

export async function createProduct(req, res, next) {
  try {
    const values = req.validated.body
    const category = await resolveCategory(values.category)

    const product = await productModel.create({
      name: values.name,
      brand: values.brand,
      sku: values.sku || null,
      description: values.description,
      longDescription: values.longDescription,
      price: values.price,
      categoryId: category.id,
      stock: values.stock,
      image: values.image,
      featured: values.featured,
      warranty: values.warranty,
      highlights: stringifyJson(values.highlights, '[]'),
      specs: stringifyJson(values.specs, '{}'),
    })

    res.status(201).json(serializeProduct(product))
  } catch (error) {
    next(error)
  }
}

export async function updateProduct(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const existing = await productModel.findById(id)

    if (!existing) {
      throw new HttpError(404, 'El producto que querés actualizar no existe.')
    }

    const values = req.validated.body
    const provided = req.body
    const data = {}

    for (const field of ['name', 'description', 'longDescription', 'price', 'stock', 'image', 'featured', 'warranty']) {
      if (has(provided, field)) data[field] = values[field]
    }

    if (has(provided, 'brand')) data.brand = values.brand
    if (has(provided, 'sku')) data.sku = values.sku || null
    if (has(provided, 'category')) data.categoryId = (await resolveCategory(values.category)).id
    if (has(provided, 'highlights')) data.highlights = stringifyJson(values.highlights, '[]')
    if (has(provided, 'specs')) data.specs = stringifyJson(values.specs, '{}')

    if (Object.keys(data).length === 0) {
      throw new HttpError(400, 'No enviaste ningún campo para actualizar.')
    }

    const product = await productModel.update(id, data)
    res.json(serializeProduct(product))
  } catch (error) {
    next(error)
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const existing = await productModel.findById(id)

    if (!existing) {
      throw new HttpError(404, 'El producto que querés eliminar no existe.')
    }

    await productModel.remove(id)
    res.status(204).send()
  } catch (error) {
    next(error)
  }
}
