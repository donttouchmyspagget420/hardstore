import { productModel } from '../models/product.model.js'
import { reviewModel } from '../models/review.model.js'
import { HttpError } from '../utils/httpError.js'
import { parseId } from '../utils/parseId.js'
import { parseJson, serializeReview, stringifyJson } from '../utils/serialize.js'

function canManage(review, user) {
  return review.userId === user.id || user.role === 'admin'
}

export async function listReviews(req, res, next) {
  try {
    const where = {}

    if (req.query.productId != null && req.query.productId !== '') {
      where.productId = parseId(req.query.productId)
    }

    const reviews = await reviewModel.list(where)
    res.json(reviews.map(serializeReview))
  } catch (error) {
    next(error)
  }
}

export async function getReview(req, res, next) {
  try {
    const review = await reviewModel.findById(parseId(req.params.id))

    if (!review) {
      throw new HttpError(404, 'La opinión solicitada no existe.')
    }

    res.json(serializeReview(review))
  } catch (error) {
    next(error)
  }
}

export async function createReview(req, res, next) {
  try {
    const { productId, rating, comment } = req.validated.body
    const product = await productModel.findById(productId)

    if (!product) {
      throw new HttpError(404, 'El producto sobre el que querés opinar no existe.')
    }

    const review = await reviewModel.create({
      productId,
      productName: product.name,
      userId: req.user.id,
      userName: req.user.name,
      rating,
      comment,
      likes: 0,
      dislikes: 0,
      likedBy: '[]',
      dislikedBy: '[]',
    })

    res.status(201).json(serializeReview(review))
  } catch (error) {
    next(error)
  }
}

export async function updateReview(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const review = await reviewModel.findById(id)

    if (!review) {
      throw new HttpError(404, 'La opinión que querés actualizar no existe.')
    }

    if (!canManage(review, req.user)) {
      throw new HttpError(403, 'Solo el autor de la opinión o un administrador pueden editarla.')
    }

    const updated = await reviewModel.update(id, req.validated.body)
    res.json(serializeReview(updated))
  } catch (error) {
    next(error)
  }
}

export async function deleteReview(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const review = await reviewModel.findById(id)

    if (!review) {
      throw new HttpError(404, 'La opinión que querés eliminar no existe.')
    }

    if (!canManage(review, req.user)) {
      throw new HttpError(403, 'Solo el autor de la opinión o un administrador pueden eliminarla.')
    }

    await reviewModel.remove(id)
    res.status(204).send()
  } catch (error) {
    next(error)
  }
}

export async function voteReview(req, res, next) {
  try {
    const id = parseId(req.params.id)
    const { vote } = req.validated.body
    const review = await reviewModel.findById(id)

    if (!review) {
      throw new HttpError(404, 'La opinión que querés votar no existe.')
    }

    const likedBy = parseJson(review.likedBy, [])
    const dislikedBy = parseJson(review.dislikedBy, [])
    const alreadyLiked = likedBy.includes(req.user.id)
    const alreadyDisliked = dislikedBy.includes(req.user.id)

    const nextLikedBy = likedBy.filter((userId) => userId !== req.user.id)
    const nextDislikedBy = dislikedBy.filter((userId) => userId !== req.user.id)

    if (vote === 'like' && !alreadyLiked) nextLikedBy.push(req.user.id)
    if (vote === 'dislike' && !alreadyDisliked) nextDislikedBy.push(req.user.id)

    const updated = await reviewModel.update(id, {
      likedBy: stringifyJson(nextLikedBy, '[]'),
      dislikedBy: stringifyJson(nextDislikedBy, '[]'),
      likes: nextLikedBy.length,
      dislikes: nextDislikedBy.length,
    })

    res.json(serializeReview(updated))
  } catch (error) {
    next(error)
  }
}
