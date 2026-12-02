import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminNav from '../components/AdminNav'
import ConfirmModal from '../components/ConfirmModal'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import Loader from '../components/Loader'
import SearchBar from '../components/SearchBar'
import StarRating from '../components/StarRating'
import { useReviews } from '../hooks/useReviews'
import { useToast } from '../context/toast-context'
import { reviewApi } from '../services/api'
import { formatDate, formatNumber } from '../utils/format'

function AdminReviews() {
  const { reviews, loading, error, refetch } = useReviews()
  const { showToast } = useToast()

  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [editingReview, setEditingReview] = useState(null)
  const [editForm, setEditForm] = useState({ rating: 5, comment: '' })
  const [editError, setEditError] = useState('')
  const [saving, setSaving] = useState(false)
  const [reviewToDelete, setReviewToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filteredReviews = useMemo(() => {
    const term = search.trim().toLowerCase()

    return reviews.filter((review) => {
      if (ratingFilter && Number(review.rating) !== Number(ratingFilter)) return false
      if (!term) return true

      return (
        String(review.productName || '').toLowerCase().includes(term) ||
        String(review.userName || '').toLowerCase().includes(term) ||
        String(review.comment || '').toLowerCase().includes(term)
      )
    })
  }, [reviews, search, ratingFilter])

  const stats = useMemo(() => {
    const total = reviews.length
    const average = total
      ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / total
      : 0
    const likes = reviews.reduce((sum, review) => sum + Number(review.likes || 0), 0)
    const dislikes = reviews.reduce((sum, review) => sum + Number(review.dislikes || 0), 0)

    return { total, average, likes, dislikes }
  }, [reviews])

  const startEditing = (review) => {
    setEditingReview(review)
    setEditForm({ rating: Number(review.rating) || 5, comment: review.comment || '' })
    setEditError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeEditor = () => {
    setEditingReview(null)
    setEditForm({ rating: 5, comment: '' })
    setEditError('')
  }

  const handleEditSubmit = async (event) => {
    event.preventDefault()
    if (!editingReview || saving) return

    const comment = editForm.comment.trim()

    if (comment.length < 10) {
      setEditError('El comentario debe tener al menos 10 caracteres.')
      return
    }

    setSaving(true)
    try {
      await reviewApi.update(editingReview.id, {
        rating: Number(editForm.rating),
        comment,
      })
      showToast('La opinión se actualizó correctamente.', 'success', 'Opinión actualizada')
      closeEditor()
      refetch()
    } catch (updateError) {
      showToast(updateError.message, 'danger', 'No se pudo actualizar la opinión')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!reviewToDelete) return

    setDeleting(true)
    try {
      await reviewApi.remove(reviewToDelete.id)
      showToast('La opinión se eliminó correctamente.', 'success', 'Opinión eliminada')
      if (editingReview?.id === reviewToDelete.id) closeEditor()
      setReviewToDelete(null)
      refetch()
    } catch (deleteError) {
      showToast(deleteError.message, 'danger', 'No se pudo eliminar la opinión')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="container py-5">
          <nav aria-label="Ruta de navegación">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/">Inicio</Link>
              </li>
              <li className="breadcrumb-item">
                <Link to="/admin">Administración</Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                Opiniones
              </li>
            </ol>
          </nav>
          <span className="section-kicker text-brand">Moderación</span>
          <h1 className="display-5 fw-bold text-white mb-2">Opiniones</h1>
          <p className="text-white-50 mb-0">
            Revisá todas las opiniones de los clientes, editá su contenido y eliminá las que no
            correspondan.
          </p>
        </div>
      </section>

      <div className="container py-4 py-lg-5">
        <AdminNav />

        <div className="row g-3 mb-4">
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-chat-square-text" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Opiniones publicadas</span>
                <strong>{loading ? '—' : formatNumber(stats.total)}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-star-fill" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Calificación promedio</span>
                <strong>{loading ? '—' : `${stats.average.toFixed(1)} / 5`}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-hand-thumbs-up" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Me gusta recibidos</span>
                <strong>{loading ? '—' : formatNumber(stats.likes)}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon admin-stat-icon-warning">
                <i className="bi bi-hand-thumbs-down" aria-hidden="true" />
              </span>
              <div>
                <span className="admin-stat-label">No me gusta</span>
                <strong>{loading ? '—' : formatNumber(stats.dislikes)}</strong>
              </div>
            </div>
          </div>
        </div>

        {error && <ErrorMessage message={error} onRetry={refetch} />}

        {editingReview && (
          <form className="card border-0 shadow-sm product-form mb-4" onSubmit={handleEditSubmit} noValidate>
            <div className="card-body p-4">
              <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
                <div>
                  <h2 className="h4 mb-1">Editar opinión</h2>
                  <p className="text-secondary small mb-0">
                    {editingReview.userName} sobre {editingReview.productName}
                  </p>
                </div>
                <span className="badge text-bg-warning">Editando</span>
              </div>

              <div className="mb-3">
                <span className="form-label d-block">Calificación</span>
                <StarRating
                  value={editForm.rating}
                  onChange={(rating) => setEditForm((current) => ({ ...current, rating }))}
                  size="lg"
                />
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="admin-review-comment">
                  Comentario
                </label>
                <textarea
                  id="admin-review-comment"
                  className={`form-control${editError ? ' is-invalid' : ''}`}
                  rows="3"
                  maxLength="500"
                  value={editForm.comment}
                  onChange={(event) => {
                    setEditForm((current) => ({ ...current, comment: event.target.value }))
                    setEditError('')
                  }}
                />
                {editError && <div className="invalid-feedback">{editError}</div>}
                <div className="form-text text-end">{editForm.comment.length}/500</div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <button type="submit" className="btn btn-brand" disabled={saving}>
                  {saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
                  <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                  Guardar cambios
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={closeEditor} disabled={saving}>
                  Cancelar
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="card border-0 shadow-sm admin-list-card">
          <div className="card-header border-0 p-4 pb-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <h2 className="h4 mb-1">Todas las opiniones</h2>
                <p className="text-secondary small mb-0">
                  {loading
                    ? 'Cargando opiniones...'
                    : `${filteredReviews.length} de ${reviews.length} opiniones`}
                </p>
              </div>
              <span className="badge badge-soft">
                <i className="bi bi-shield-check me-1" aria-hidden="true" />
                Moderación de administrador
              </span>
            </div>

            <div className="row g-2">
              <div className="col-md-8">
                <SearchBar
                  id="admin-reviews-search"
                  value={search}
                  onChange={setSearch}
                  placeholder="Buscar por producto, autor o comentario..."
                />
              </div>
              <div className="col-md-4">
                <select
                  className="form-select"
                  aria-label="Filtrar opiniones por calificación"
                  value={ratingFilter}
                  onChange={(event) => setRatingFilter(event.target.value)}
                >
                  <option value="">Todas las calificaciones</option>
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} {rating === 1 ? 'estrella' : 'estrellas'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="card-body p-0">
            {loading ? (
              <Loader compact label="Consultando opiniones..." />
            ) : filteredReviews.length === 0 ? (
              <EmptyState
                title="Sin opiniones para mostrar"
                message={
                  reviews.length === 0
                    ? 'Todavía no hay opiniones publicadas en la tienda.'
                    : 'No hay coincidencias con los filtros aplicados.'
                }
                action={
                  reviews.length > 0 ? (
                    <button
                      type="button"
                      className="btn btn-outline-dark"
                      onClick={() => {
                        setSearch('')
                        setRatingFilter('')
                      }}
                    >
                      Limpiar filtros
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <div className="table-responsive">
                <table className="table align-middle admin-table mb-0">
                  <thead>
                    <tr>
                      <th scope="col">Producto</th>
                      <th scope="col">Autor</th>
                      <th scope="col">Calificación</th>
                      <th scope="col">Comentario</th>
                      <th scope="col" className="text-center">Votos</th>
                      <th scope="col">Fecha</th>
                      <th scope="col" className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReviews.map((review) => (
                      <tr key={review.id}>
                        <td>
                          <Link
                            className="fw-semibold product-card-title"
                            to={`/productos/${review.productId}`}
                          >
                            {review.productName}
                          </Link>
                        </td>
                        <td>
                          <span className="fw-semibold d-block">{review.userName}</span>
                          <span className="text-secondary small">ID {review.userId}</span>
                        </td>
                        <td>
                          <StarRating value={Number(review.rating) || 0} size="sm" />
                        </td>
                        <td className="text-secondary small admin-review-comment">
                          {review.comment}
                        </td>
                        <td className="text-center small">
                          <span className="text-success">
                            <i className="bi bi-hand-thumbs-up me-1" aria-hidden="true" />
                            {review.likes || 0}
                          </span>
                          <span className="text-danger ms-2">
                            <i className="bi bi-hand-thumbs-down me-1" aria-hidden="true" />
                            {review.dislikes || 0}
                          </span>
                        </td>
                        <td className="text-secondary small">{formatDate(review.createdAt)}</td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm" role="group" aria-label={`Acciones para la opinión de ${review.userName}`}>
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              onClick={() => startEditing(review)}
                              title="Editar opinión"
                              aria-label={`Editar opinión de ${review.userName}`}
                            >
                              <i className="bi bi-pencil-square" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => setReviewToDelete(review)}
                              title="Eliminar opinión"
                              aria-label={`Eliminar opinión de ${review.userName}`}
                            >
                              <i className="bi bi-trash3" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        show={Boolean(reviewToDelete)}
        title="Eliminar opinión"
        message={
          reviewToDelete ? (
            <>
              ¿Seguro que querés eliminar la opinión de{' '}
              <strong>{reviewToDelete.userName}</strong> sobre{' '}
              <strong>{reviewToDelete.productName}</strong>? Esta acción no se puede deshacer.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setReviewToDelete(null)}
      />
    </>
  )
}

export default AdminReviews
