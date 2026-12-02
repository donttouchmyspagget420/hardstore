import { NavLink } from 'react-router-dom'

const ADMIN_LINKS = [
  { to: '/admin', label: 'Inventario', icon: 'bi-box-seam', end: true },
  { to: '/admin/categorias', label: 'Categorías', icon: 'bi-tags' },
  { to: '/admin/pedidos', label: 'Pedidos', icon: 'bi-receipt' },
  { to: '/admin/opiniones', label: 'Opiniones', icon: 'bi-chat-square-text' },
  { to: '/admin/usuarios', label: 'Usuarios', icon: 'bi-people' },
  { to: '/admin/configuracion', label: 'Configuración', icon: 'bi-sliders' },
]

function AdminNav() {
  return (
    <nav className="admin-nav card border-0 shadow-sm mb-4" aria-label="Secciones de administración">
      <div className="card-body p-2 d-flex flex-wrap gap-1">
        {ADMIN_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `btn btn-sm ${isActive ? 'btn-brand' : 'btn-outline-dark'}`
            }
          >
            <i className={`bi ${link.icon} me-1`} aria-hidden="true" />
            {link.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default AdminNav
