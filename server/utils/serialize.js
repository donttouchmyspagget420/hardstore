export function parseJson(value, fallback) {
  if (value == null) return fallback
  if (typeof value !== 'string') return value

  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function stringifyJson(value, fallback = '[]') {
  try {
    return JSON.stringify(value ?? JSON.parse(fallback))
  } catch {
    return fallback
  }
}

export function serializeUser(user) {
  if (!user) return null
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  }
}

export function serializeCategory(category) {
  if (!category) return null
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    icon: category.icon,
    text: category.text,
  }
}

export function serializeProduct(product) {
  if (!product) return null

  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    sku: product.sku || '',
    description: product.description,
    longDescription: product.longDescription,
    price: product.price,
    categoryId: product.categoryId,
    category: product.category?.name || '',
    stock: product.stock,
    image: product.image,
    featured: product.featured,
    warranty: product.warranty,
    highlights: parseJson(product.highlights, []),
    specs: parseJson(product.specs, {}),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  }
}

export function serializeReview(review) {
  if (!review) return null

  return {
    id: review.id,
    productId: review.productId,
    productName: review.productName,
    userId: review.userId,
    userName: review.userName,
    rating: review.rating,
    comment: review.comment,
    likes: review.likes,
    dislikes: review.dislikes,
    likedBy: parseJson(review.likedBy, []),
    dislikedBy: parseJson(review.dislikedBy, []),
    createdAt: review.createdAt,
  }
}

export function serializeOrder(order) {
  if (!order) return null

  return {
    id: order.id,
    userId: order.userId,
    userName: order.userName,
    userEmail: order.userEmail,
    items: parseJson(order.items, []),
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    paymentMethod: order.paymentMethod,
    paymentDetail: order.paymentDetail,
    paymentStatus: order.paymentStatus,
    status: order.status,
    shippingAddress: parseJson(order.shippingAddress, {}),
    createdAt: order.createdAt,
  }
}

export function serializeSettings(settings) {
  if (!settings) return null

  return {
    id: settings.id,
    shipping: parseJson(settings.shipping, {}),
    paymentMethods: parseJson(settings.paymentMethods, []),
    cardBrands: parseJson(settings.cardBrands, []),
    orderStatusFlow: parseJson(settings.orderStatusFlow, []),
    orderStatuses: parseJson(settings.orderStatuses, {}),
    provinces: parseJson(settings.provinces, []),
  }
}
