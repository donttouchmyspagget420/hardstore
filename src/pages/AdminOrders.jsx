import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminNav from '../components/AdminNav'
import ConfirmModal from '../components/ConfirmModal'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import Loader from '../components/Loader'
import OrderStatusBadge from '../components/OrderStatusBadge'
import SearchBar from '../components/SearchBar'
import { useOrders } from '../hooks/useOrders'
import { useStore } from '../context/store-context'
import { useToast } from '../context/toast-context'
import { orderApi } from '../services/api'
import { formatCurrency, formatDate, formatNumber } from '../utils/format'

function AdminOrders() {
  const { orders, loading, error, refetch } = useOrders()
  const { settings } = useStore()
  const { showToast } = useToast()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [orderToDelete, setOrderToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const statuses = settings?.orderStatuses || {}
  const statusOptions = Object.keys(statuses).length
    ? Object.keys(statuses)
    : settings?.orderStatusFlow || []

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase()

    return orders.filter((order) => {
      if (statusFilter && order.status !== statusFilter) return false
      if (!term) return true

      return (
        String(order.id).includes(term) ||
        String(order.userName || '').toLowerCase().includes(term) ||
        String(order.userEmail || '').toLowerCase().includes(term) ||
        String(order.status || '').toLowerCase().includes(term)
      )
    })
  }, [orders, search, statusFilter])

  const stats = useMemo(() => {
    const activeOrders = orders.filter((order) => order.status !== 'Cancelado')
    const revenue = activeOrders.reduce((sum, order) => sum + Number(order.total || 0), 0)
    const units = activeOrders.reduce(
      (sum, order) =>
        sum + order.items.reduce((itemSum, item) => itemSum + Number(item.quantity || 0), 0),
      0,
    )
    const pending = orders.filter((order) =>
      ['Confirmado', 'Preparando'].includes(order.status),
    ).length

    return { revenue, units, pending, cancelled: orders.length - activeOrders.length }
  }, [orders])

  const handleStatusChange = async (order, status) => {
    if (!status || status === order.status || updatingId) return

    setUpdatingId(order.id)
    try {
      await orderApi.updateStatus(order.id, status)
      showToast(`El pedido #${order.id} pasó a "${status}".`, 'success', 'Estado actualizado')
      refetch()
    } catch (updateError) {
      showToast(updateError.message, 'danger', 'No se pudo actualizar el estado')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDelete = async () => {
    if (!orderToDelete) return

    setDeleting(true)
    try {
      await orderApi.remove(orderToDelete.id)
      showToast(
        `El pedido #${orderToDelete.id} se eliminó y el stock se repuso si correspondía.`,
        'success',
        'Pedido eliminado',
      )
      setOrderToDelete(null)
      refetch()
    } catch (deleteError) {
      showToast(deleteError.message, 'danger', 'No se pudo eliminar el pedido')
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
                Pedidos
              </li>
            </ol>
          </nav>
          <span className="section-kicker text-brand">Gestión de ventas</span>
          <h1 className="display-5 fw-bold text-white mb-2">Pedidos</h1>
          <p className="text-white-50 mb-0">
            Consultá todos los pedidos de la tienda, actualizá su estado y eliminá registros
            restaurando el stock cuando corresponda.
          </p>
        </div>
      </section>

      <div className="container py-4 py-lg-5">
        <AdminNav />

        <div className="row g-3 mb-4">
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-receipt" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Pedidos totales</span>
                <strong>{loading ? '—' : formatNumber(orders.length)}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-cash-stack" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Facturado (sin cancelados)</span>
                <strong>{loading ? '—' : formatCurrency(stats.revenue)}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon"><i className="bi bi-box-seam" aria-hidden="true" /></span>
              <div>
                <span className="admin-stat-label">Unidades vendidas</span>
                <strong>{loading ? '—' : formatNumber(stats.units)}</strong>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-xl-3">
            <div className="admin-stat">
              <span className="admin-stat-icon admin-stat-icon-warning">
                <i className="bi bi-hourglass-split" aria-hidden="true" />
              </span>
              <div>
                <span className="admin-stat-label">En preparación / cancelados</span>
                <strong>{loading ? '—' : `${stats.pending} / ${stats.cancelled}`}</strong>
              </div>
            </div>
          </div>
        </div>

        {error && <ErrorMessage message={error} onRetry={refetch} />}

        <div className="card border-0 shadow-sm admin-list-card">
          <div className="card-header border-0 p-4 pb-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <h2 className="h4 mb-1">Todos los pedidos</h2>
                <p className="text-secondary small mb-0">
                  {loading
                    ? 'Cargando pedidos...'
                    : `${filteredOrders.length} de ${orders.length} pedidos`}
                </p>
              </div>
              <span className="badge badge-soft">
                <i className="bi bi-shield-check me-1" aria-hidden="true" />
                Vista de administrador
              </span>
            </div>

            <div className="row g-2">
              <div className="col-md-8">
                <SearchBar
                  id="admin-orders-search"
                  value={search}
                  onChange={setSearch}
                  placeholder="Buscar por pedido, cliente, correo o estado..."
                />
              </div>
              <div className="col-md-4">
                <select
                  className="form-select"
                  aria-label="Filtrar pedidos por estado"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="">Todos los estados</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="card-body p-0">
            {loading ? (
              <Loader compact label="Consultando pedidos..." />
            ) : filteredOrders.length === 0 ? (
              <EmptyState
                title="Sin pedidos para mostrar"
                message={
                  orders.length === 0
                    ? 'Todavía no hay pedidos registrados en la tienda.'
                    : 'No hay coincidencias con los filtros aplicados.'
                }
                action={
                  orders.length > 0 ? (
                    <button
                      type="button"
                      className="btn btn-outline-dark"
                      onClick={() => {
                        setSearch('')
                        setStatusFilter('')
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
                      <th scope="col">Pedido</th>
                      <th scope="col">Cliente</th>
                      <th scope="col">Fecha</th>
                      <th scope="col" className="text-center">Unidades</th>
                      <th scope="col" className="text-end">Total</th>
                      <th scope="col">Estado</th>
                      <th scope="col" className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const units = order.items.reduce(
                        (sum, item) => sum + Number(item.quantity || 0),
                        0,
                      )

                      return (
                        <tr key={order.id}>
                          <td>
                            <strong>#{order.id}</strong>
                            <span className="text-secondary small d-block">
                              {order.paymentMethod}
                            </span>
                          </td>
                          <td>
                            <span className="fw-semibold d-block">{order.userName}</span>
                            <span className="text-secondary small">{order.userEmail}</span>
                          </td>
                          <td className="text-secondary small">{formatDate(order.createdAt)}</td>
                          <td className="text-center">{units}</td>
                          <td className="text-end fw-semibold">{formatCurrency(order.total)}</td>
                          <td>
                            <div className="d-flex flex-column gap-1">
                              <OrderStatusBadge status={order.status} />
                              <select
                                className="form-select form-select-sm"
                                aria-label={`Cambiar estado del pedido #${order.id}`}
                                value={order.status}
                                onChange={(event) => handleStatusChange(order, event.target.value)}
                                disabled={updatingId === order.id}
                              >
                                {statusOptions.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="text-end">
                            <div className="btn-group btn-group-sm" role="group" aria-label={`Acciones para el pedido #${order.id}`}>
                              <Link
                                className="btn btn-outline-secondary"
                                to={`/perfil/pedidos/${order.id}`}
                                title="Ver detalle"
                                aria-label={`Ver detalle del pedido #${order.id}`}
                              >
                                <i className="bi bi-eye" aria-hidden="true" />
                              </Link>
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                onClick={() => setOrderToDelete(order)}
                                title="Eliminar pedido"
                                aria-label={`Eliminar pedido #${order.id}`}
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

      <ConfirmModal
        show={Boolean(orderToDelete)}
        title="Eliminar pedido"
        message={
          orderToDelete ? (
            <>
              ¿Seguro que querés eliminar el pedido <strong>#{orderToDelete.id}</strong> de{' '}
              <strong>{orderToDelete.userName}</strong>? Si no estaba cancelado, el stock de sus
              productos se repondrá. Esta acción no se puede deshacer.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setOrderToDelete(null)}
      />
    </>
  )
}

export default AdminOrders
