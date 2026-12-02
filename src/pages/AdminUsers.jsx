import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminNav from '../components/AdminNav'
import ConfirmModal from '../components/ConfirmModal'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import Loader from '../components/Loader'
import SearchBar from '../components/SearchBar'
import { useAuth } from '../context/auth-context'
import { useToast } from '../context/toast-context'
import { useUsers } from '../hooks/useUsers'
import { userApi } from '../services/api'
import { formatDate, formatNumber, getInitials } from '../utils/format'

const EMPTY_FORM = { name: '', email: '', password: '', role: 'user' }

function validate(values, editing) {
  const errors = {}

  if (values.name.trim().length < 3) {
    errors.name = 'Ingresá un nombre de al menos 3 caracteres.'
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Ingresá un correo electrónico válido.'
  }

  if (!editing || values.password) {
    if (values.password.length < 6) {
      errors.password = 'La contraseña debe tener al menos 6 caracteres.'
    }
  }

  return errors
}

function AdminUsers() {
  const { users, loading, error, refetch } = useUsers()
  const { user: currentUser } = useAuth()
  const { showToast } = useToast()

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingUser, setEditingUser] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [userToDelete, setUserToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase()

    return users.filter((user) => {
      if (roleFilter && user.role !== roleFilter) return false
      if (!term) return true

      return (
        String(user.name || '').toLowerCase().includes(term) ||
        String(user.email || '').toLowerCase().includes(term) ||
        String(user.role || '').toLowerCase().includes(term)
      )
    })
  }, [users, search, roleFilter])

  const stats = useMemo(() => {
    const admins = users.filter((user) => user.role === 'admin').length
    return { total: users.length, admins, clients: users.length - admins }
  }, [users])

  const resetForm = () => {
    setForm(EMPTY_FORM)
    setEditingUser(null)
    setErrors({})
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleEdit = (user) => {
    setEditingUser(user)
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
    })
    setErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (saving) return

    const values = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: form.role,
    }
    const nextErrors = validate(values, Boolean(editingUser))

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    try {
      if (editingUser) {
        const payload = { name: values.name, email: values.email }
        if (values.password) payload.password = values.password
        if (editingUser.id !== currentUser?.id) payload.role = values.role

        await userApi.update(editingUser.id, payload)
        showToast(`"${values.name}" se actualizó correctamente.`, 'success', 'Usuario actualizado')
      } else {
        await userApi.create(values)
        showToast(`"${values.name}" se agregó a la tienda.`, 'success', 'Usuario creado')
      }

      resetForm()
      refetch()
    } catch (submitError) {
      showToast(submitError.message, 'danger', 'No se pudo guardar el usuario')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!userToDelete) return

    setDeleting(true)
    try {
      await userApi.remove(userToDelete.id)
      showToast(`"${userToDelete.name}" se eliminó correctamente.`, 'success', 'Usuario eliminado')
      if (editingUser?.id === userToDelete.id) resetForm()
      setUserToDelete(null)
      refetch()
    } catch (deleteError) {
      showToast(deleteError.message, 'danger', 'No se pudo eliminar el usuario')
    } finally {
      setDeleting(false)
    }
  }

  const editingSelf = editingUser?.id === currentUser?.id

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
                Usuarios
              </li>
            </ol>
          </nav>
          <span className="section-kicker text-brand">Cuentas y permisos</span>
          <h1 className="display-5 fw-bold text-white mb-2">Usuarios</h1>
          <p className="text-white-50 mb-0">
            Creá cuentas, actualizá sus datos y roles, o eliminá usuarios sin pedidos asociados.
          </p>
        </div>
      </section>

      <div className="container py-4 py-lg-5">
        <AdminNav />

        <div className="row g-3 mb-4">
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-people" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Usuarios registrados</span>
                <strong>{loading ? '—' : formatNumber(stats.total)}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-shield-lock" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Administradores</span>
                <strong>{loading ? '—' : formatNumber(stats.admins)}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-person" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Clientes</span>
                <strong>{loading ? '—' : formatNumber(stats.clients)}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon admin-stat-icon-warning">
                <i className="bi bi-funnel" aria-hidden="true" />
              </span>
              <div>
                <span className="admin-stat-label">Resultados filtrados</span>
                <strong>{loading ? '—' : formatNumber(filteredUsers.length)}</strong>
              </div>
            </div>
          </div>
        </div>

        {error && <ErrorMessage message={error} onRetry={refetch} />}

        <div className="row g-4">
          <div className="col-xl-5">
            <form className="card border-0 shadow-sm product-form" onSubmit={handleSubmit} noValidate>
              <div className="card-body p-4">
                <div className="d-flex align-items-start justify-content-between gap-3 mb-4">
                  <div>
                    <h2 className="h4 mb-1">
                      {editingUser ? 'Editar usuario' : 'Nuevo usuario'}
                    </h2>
                    <p className="text-secondary small mb-0">
                      {editingUser
                        ? 'Modificá los datos de la cuenta y guardá los cambios.'
                        : 'Creá una cuenta con rol de cliente o administrador.'}
                    </p>
                  </div>
                  <span className={`badge ${editingUser ? 'text-bg-warning' : 'text-bg-success'}`}>
                    {editingUser ? 'Editando' : 'Crear'}
                  </span>
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="admin-user-name">
                    Nombre completo <span className="text-danger">*</span>
                  </label>
                  <input
                    id="admin-user-name"
                    name="name"
                    className={`form-control${errors.name ? ' is-invalid' : ''}`}
                    value={form.name}
                    onChange={handleChange}
                    maxLength="80"
                    placeholder="Ej.: Ana Pérez"
                  />
                  {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="admin-user-email">
                    Correo electrónico <span className="text-danger">*</span>
                  </label>
                  <input
                    id="admin-user-email"
                    type="email"
                    name="email"
                    className={`form-control${errors.email ? ' is-invalid' : ''}`}
                    value={form.email}
                    onChange={handleChange}
                    maxLength="160"
                    placeholder="usuario@hardstore.com"
                  />
                  {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="admin-user-password">
                    Contraseña {editingUser ? '(opcional)' : <span className="text-danger">*</span>}
                  </label>
                  <input
                    id="admin-user-password"
                    type="password"
                    name="password"
                    className={`form-control${errors.password ? ' is-invalid' : ''}`}
                    value={form.password}
                    onChange={handleChange}
                    maxLength="72"
                    autoComplete="new-password"
                    placeholder={editingUser ? 'Dejá vacío para conservarla' : 'Mínimo 6 caracteres'}
                  />
                  {errors.password && <div className="invalid-feedback">{errors.password}</div>}
                </div>

                <div className="mb-4">
                  <label className="form-label" htmlFor="admin-user-role">
                    Rol
                  </label>
                  <select
                    id="admin-user-role"
                    name="role"
                    className="form-select"
                    value={form.role}
                    onChange={handleChange}
                    disabled={editingSelf}
                  >
                    <option value="user">Cliente</option>
                    <option value="admin">Administrador</option>
                  </select>
                  <div className="form-text">
                    {editingSelf
                      ? 'No podés cambiar tu propio rol desde esta pantalla.'
                      : 'Los administradores pueden gestionar todo el catálogo y los pedidos.'}
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <button type="submit" className="btn btn-brand flex-grow-1" disabled={saving}>
                    {saving && (
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    )}
                    <i
                      className={`bi ${editingUser ? 'bi-check2-circle' : 'bi-person-plus'} me-1`}
                      aria-hidden="true"
                    />
                    {editingUser ? 'Guardar cambios' : 'Crear usuario'}
                  </button>
                  {editingUser && (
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
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                  <div>
                    <h2 className="h4 mb-1">Cuentas registradas</h2>
                    <p className="text-secondary small mb-0">
                      {loading
                        ? 'Cargando usuarios...'
                        : `${filteredUsers.length} de ${users.length} usuarios`}
                    </p>
                  </div>
                  <span className="badge badge-soft">
                    <i className="bi bi-shield-check me-1" aria-hidden="true" />
                    Datos sin contraseñas
                  </span>
                </div>

                <div className="row g-2">
                  <div className="col-md-8">
                    <SearchBar
                      id="admin-users-search"
                      value={search}
                      onChange={setSearch}
                      placeholder="Buscar por nombre, correo o rol..."
                    />
                  </div>
                  <div className="col-md-4">
                    <select
                      className="form-select"
                      aria-label="Filtrar usuarios por rol"
                      value={roleFilter}
                      onChange={(event) => setRoleFilter(event.target.value)}
                    >
                      <option value="">Todos los roles</option>
                      <option value="admin">Administradores</option>
                      <option value="user">Clientes</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="card-body p-0">
                {loading ? (
                  <Loader compact label="Consultando usuarios..." />
                ) : filteredUsers.length === 0 ? (
                  <EmptyState
                    title="Sin usuarios para mostrar"
                    message={
                      users.length === 0
                        ? 'Todavía no hay cuentas registradas.'
                        : 'No hay coincidencias con los filtros aplicados.'
                    }
                    action={
                      users.length > 0 ? (
                        <button
                          type="button"
                          className="btn btn-outline-dark"
                          onClick={() => {
                            setSearch('')
                            setRoleFilter('')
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
                          <th scope="col">Usuario</th>
                          <th scope="col">Rol</th>
                          <th scope="col">Alta</th>
                          <th scope="col" className="text-end">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((user) => {
                          const isSelf = user.id === currentUser?.id

                          return (
                            <tr key={user.id}>
                              <td>
                                <div className="d-flex align-items-center gap-2">
                                  <span className="badge badge-soft admin-user-avatar" aria-hidden="true">
                                    {getInitials(user.name)}
                                  </span>
                                  <div>
                                    <span className="fw-semibold d-block">
                                      {user.name}
                                      {isSelf && <span className="badge badge-soft ms-1">Vos</span>}
                                    </span>
                                    <span className="text-secondary small">{user.email}</span>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className={`badge ${user.role === 'admin' ? 'text-bg-warning' : 'text-bg-secondary'}`}>
                                  {user.role === 'admin' ? 'Administrador' : 'Cliente'}
                                </span>
                              </td>
                              <td className="text-secondary small">{formatDate(user.createdAt)}</td>
                              <td className="text-end">
                                <div className="btn-group btn-group-sm" role="group" aria-label={`Acciones para ${user.name}`}>
                                  <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    onClick={() => handleEdit(user)}
                                    title="Editar usuario"
                                    aria-label={`Editar ${user.name}`}
                                  >
                                    <i className="bi bi-pencil-square" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger"
                                    onClick={() => setUserToDelete(user)}
                                    title={isSelf ? 'No podés eliminar tu propia cuenta' : 'Eliminar usuario'}
                                    aria-label={`Eliminar ${user.name}`}
                                    disabled={isSelf}
                                  >
                                    <i className="bi bi-trash3" aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        show={Boolean(userToDelete)}
        title="Eliminar usuario"
        message={
          userToDelete ? (
            <>
              ¿Seguro que querés eliminar la cuenta de <strong>{userToDelete.name}</strong>? No se
              puede eliminar un usuario con pedidos registrados ni al último administrador.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setUserToDelete(null)}
      />
    </>
  )
}

export default AdminUsers
