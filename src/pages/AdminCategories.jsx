import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminNav from '../components/AdminNav'
import ConfirmModal from '../components/ConfirmModal'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import Loader from '../components/Loader'
import { useStore } from '../context/store-context'
import { useToast } from '../context/toast-context'
import { useProducts } from '../hooks/useProducts'
import { categoryApi } from '../services/api'

const EMPTY_FORM = { name: '', icon: 'bi-grid', text: '' }

function validate(values) {
  const errors = {}

  if (values.name.trim().length < 2) {
    errors.name = 'Ingresá un nombre de al menos 2 caracteres.'
  }

  if (values.text.length > 240) {
    errors.text = 'La descripción no puede superar los 240 caracteres.'
  }

  return errors
}

function AdminCategories() {
  const { categories, loading, error, refetch } = useStore()
  const { products } = useProducts()
  const { showToast } = useToast()

  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const productCounts = useMemo(() => {
    const counts = new Map()
    products.forEach((product) => {
      const key = product.category
      counts.set(key, (counts.get(key) || 0) + 1)
    })
    return counts
  }, [products])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const resetForm = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setErrors({})
  }

  const handleEdit = (category) => {
    setEditingId(category.id)
    setForm({
      name: category.name,
      icon: category.icon || 'bi-grid',
      text: category.text || '',
    })
    setErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (saving) return

    const values = {
      name: form.name.trim(),
      icon: form.icon.trim() || 'bi-grid',
      text: form.text.trim(),
    }
    const nextErrors = validate(values)

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    try {
      if (editingId) {
        await categoryApi.update(editingId, values)
        showToast(`"${values.name}" se actualizó correctamente.`, 'success', 'Categoría actualizada')
      } else {
        await categoryApi.create(values)
        showToast(`"${values.name}" se agregó al catálogo.`, 'success', 'Categoría creada')
      }

      resetForm()
      refetch()
    } catch (submitError) {
      showToast(submitError.message, 'danger', 'No se pudo guardar la categoría')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!categoryToDelete) return

    setDeleting(true)
    try {
      await categoryApi.remove(categoryToDelete.id)
      showToast(
        `"${categoryToDelete.name}" se eliminó correctamente.`,
        'success',
        'Categoría eliminada',
      )
      if (String(editingId) === String(categoryToDelete.id)) resetForm()
      setCategoryToDelete(null)
      refetch()
    } catch (deleteError) {
      showToast(deleteError.message, 'danger', 'No se pudo eliminar la categoría')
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
                Categorías
              </li>
            </ol>
          </nav>

          <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
            <div>
              <span className="section-kicker text-brand">Segundo módulo CRUD</span>
              <h1 className="display-5 fw-bold text-white mb-2">Categorías</h1>
              <p className="text-white-50 mb-0">
                Creá, editá y eliminá las categorías que organizan el catálogo. Los cambios se
                guardan en la base de datos mediante la API.
              </p>
            </div>
            <Link className="btn btn-outline-light btn-lg align-self-start" to="/admin">
              <i className="bi bi-arrow-left me-2" aria-hidden="true" />
              Volver al inventario
            </Link>
          </div>
        </div>
      </section>

      <div className="container py-4 py-lg-5">
        <AdminNav />

        {error && <ErrorMessage message={error} onRetry={refetch} />}

        <div className="row g-4">
          <div className="col-xl-5">
            <form className="card border-0 shadow-sm product-form" onSubmit={handleSubmit} noValidate>
              <div className="card-body p-4">
                <div className="d-flex align-items-start justify-content-between gap-3 mb-4">
                  <div>
                    <h2 className="h4 mb-1">
                      {editingId ? 'Editar categoría' : 'Nueva categoría'}
                    </h2>
                    <p className="text-secondary small mb-0">
                      {editingId
                        ? 'Modificá los datos y guardá los cambios.'
                        : 'Completá los datos para organizar mejor el catálogo.'}
                    </p>
                  </div>
                  <span className={`badge ${editingId ? 'text-bg-warning' : 'text-bg-success'}`}>
                    {editingId ? 'Editando' : 'Crear'}
                  </span>
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="category-name">
                    Nombre <span className="text-danger">*</span>
                  </label>
                  <input
                    id="category-name"
                    name="name"
                    className={`form-control${errors.name ? ' is-invalid' : ''}`}
                    value={form.name}
                    onChange={handleChange}
                    maxLength="60"
                    placeholder="Ej.: Notebooks"
                  />
                  {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="category-icon">
                    Ícono de Bootstrap Icons
                  </label>
                  <div className="input-group">
                    <span className="input-group-text" aria-hidden="true">
                      <i className={`bi ${form.icon || 'bi-grid'}`} />
                    </span>
                    <input
                      id="category-icon"
                      name="icon"
                      className="form-control"
                      value={form.icon}
                      onChange={handleChange}
                      maxLength="60"
                      placeholder="bi-cpu"
                    />
                  </div>
                  <div className="form-text">Usá el nombre de un ícono, por ejemplo bi-laptop.</div>
                </div>

                <div className="mb-4">
                  <label className="form-label" htmlFor="category-text">
                    Descripción
                  </label>
                  <textarea
                    id="category-text"
                    name="text"
                    className={`form-control${errors.text ? ' is-invalid' : ''}`}
                    rows="3"
                    value={form.text}
                    onChange={handleChange}
                    maxLength="240"
                    placeholder="Contá brevemente qué productos agrupa esta categoría."
                  />
                  {errors.text && <div className="invalid-feedback">{errors.text}</div>}
                  <div className="form-text text-end">{form.text.length}/240</div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <button type="submit" className="btn btn-brand flex-grow-1" disabled={saving}>
                    {saving && (
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    )}
                    <i
                      className={`bi ${editingId ? 'bi-check2-circle' : 'bi-plus-circle'} me-1`}
                      aria-hidden="true"
                    />
                    {editingId ? 'Guardar cambios' : 'Crear categoría'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={resetForm}
                      disabled={saving}
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>

          <div className="col-xl-7">
            <div className="card border-0 shadow-sm admin-list-card">
              <div className="card-header border-0 p-4 pb-3">
                <h2 className="h4 mb-1">Categorías registradas</h2>
                <p className="text-secondary small mb-0">
                  {loading ? 'Cargando categorías...' : `${categories.length} categorías en total`}
                </p>
              </div>

              {loading && <Loader compact label="Cargando categorías..." />}

              {!loading && categories.length === 0 && (
                <EmptyState
                  title="Todavía no hay categorías"
                  message="Creá la primera categoría para organizar los productos del catálogo."
                />
              )}

              {!loading && categories.length > 0 && (
                <div className="table-responsive">
                  <table className="table align-middle admin-table mb-0">
                    <thead>
                      <tr>
                        <th scope="col">Categoría</th>
                        <th scope="col">Descripción</th>
                        <th scope="col" className="text-center">Productos</th>
                        <th scope="col" className="text-end">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((category) => (
                        <tr key={category.id}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <span className="badge badge-soft">
                                <i className={`bi ${category.icon || 'bi-grid'}`} aria-hidden="true" />
                              </span>
                              <strong>{category.name}</strong>
                            </div>
                          </td>
                          <td className="text-secondary small">{category.text || '—'}</td>
                          <td className="text-center">
                            <span className="badge text-bg-light">
                              {productCounts.get(category.name) || 0}
                            </span>
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-dark me-1"
                              onClick={() => handleEdit(category)}
                              aria-label={`Editar ${category.name}`}
                            >
                              <i className="bi bi-pencil" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => setCategoryToDelete(category)}
                              aria-label={`Eliminar ${category.name}`}
                            >
                              <i className="bi bi-trash3" aria-hidden="true" />
                            </button>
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
      </div>

      <ConfirmModal
        show={Boolean(categoryToDelete)}
        title="Eliminar categoría"
        message={
          categoryToDelete ? (
            <>
              ¿Seguro que querés eliminar <strong>{categoryToDelete.name}</strong>? Solo es posible
              si no tiene productos asociados.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setCategoryToDelete(null)}
      />
    </>
  )
}

export default AdminCategories
