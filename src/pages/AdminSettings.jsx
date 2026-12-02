import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminNav from '../components/AdminNav'
import ErrorMessage from '../components/ErrorMessage'
import Loader from '../components/Loader'
import { useStore } from '../context/store-context'
import { useToast } from '../context/toast-context'
import { settingsApi } from '../services/api'

const FIELDS = [
  {
    key: 'shipping',
    label: 'Envío',
    help: 'Costo y umbral de envío gratis. Debe ser un objeto JSON.',
    type: 'object',
    rows: 4,
  },
  {
    key: 'paymentMethods',
    label: 'Medios de pago',
    help: 'Array JSON con los medios disponibles, íconos y flags de tarjeta.',
    type: 'array',
    rows: 12,
  },
  {
    key: 'cardBrands',
    label: 'Marcas de tarjeta',
    help: 'Array JSON con marcas y prefijos para detectar la tarjeta.',
    type: 'array',
    rows: 6,
  },
  {
    key: 'orderStatusFlow',
    label: 'Flujo de estados',
    help: 'Array JSON con el orden de los estados del pedido.',
    type: 'array',
    rows: 5,
  },
  {
    key: 'orderStatuses',
    label: 'Estados de pedido',
    help: 'Objeto JSON con tono, ícono y descripción de cada estado.',
    type: 'object',
    rows: 12,
  },
  {
    key: 'provinces',
    label: 'Provincias',
    help: 'Array JSON con las provincias disponibles en el checkout.',
    type: 'array',
    rows: 8,
  },
]

function stringify(value, fallback) {
  return JSON.stringify(value ?? fallback, null, 2)
}

function buildForm(settings) {
  return {
    shipping: stringify(settings?.shipping, {}),
    paymentMethods: stringify(settings?.paymentMethods, []),
    cardBrands: stringify(settings?.cardBrands, []),
    orderStatusFlow: stringify(settings?.orderStatusFlow, []),
    orderStatuses: stringify(settings?.orderStatuses, {}),
    provinces: stringify(settings?.provinces, []),
  }
}

function SettingsForm({ settings, onSaved }) {
  const { showToast } = useToast()
  const [form, setForm] = useState(() => buildForm(settings))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleReset = () => {
    setForm(buildForm(settings))
    setErrors({})
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (saving) return

    const nextErrors = {}
    const payload = {}

    for (const field of FIELDS) {
      try {
        const parsed = JSON.parse(form[field.key])

        if (field.type === 'array' && !Array.isArray(parsed)) {
          nextErrors[field.key] = 'El valor debe ser un array JSON.'
          continue
        }

        if (
          field.type === 'object' &&
          (Array.isArray(parsed) || parsed === null || typeof parsed !== 'object')
        ) {
          nextErrors[field.key] = 'El valor debe ser un objeto JSON.'
          continue
        }

        payload[field.key] = parsed
      } catch {
        nextErrors[field.key] = 'El JSON no es válido.'
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      showToast('Revisá los campos marcados antes de guardar.', 'danger', 'Configuración inválida')
      return
    }

    setSaving(true)
    try {
      await settingsApi.update(payload)
      showToast('La configuración de la tienda se actualizó.', 'success', 'Configuración guardada')
      onSaved?.()
    } catch (updateError) {
      showToast(updateError.message, 'danger', 'No se pudo guardar la configuración')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card border-0 shadow-sm product-form" onSubmit={handleSubmit} noValidate>
      <div className="card-body p-4 p-lg-5">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
          <div>
            <h2 className="h4 mb-1">Valores de configuración</h2>
            <p className="text-secondary small mb-0">
              Cada campo es un JSON validado por el backend antes de guardarse.
            </p>
          </div>
          <span className="badge text-bg-warning">Tabla Settings</span>
        </div>

        {FIELDS.map((field) => (
          <div className="mb-4" key={field.key}>
            <label className="form-label" htmlFor={`settings-${field.key}`}>
              {field.label}
            </label>
            <textarea
              id={`settings-${field.key}`}
              name={field.key}
              rows={field.rows}
              className={`form-control font-monospace${errors[field.key] ? ' is-invalid' : ''}`}
              value={form[field.key]}
              onChange={handleChange}
              spellCheck="false"
            />
            {errors[field.key] && <div className="invalid-feedback">{errors[field.key]}</div>}
            <div className="form-text">{field.help}</div>
          </div>
        ))}

        <div className="d-flex flex-wrap gap-2">
          <button type="submit" className="btn btn-brand flex-grow-1" disabled={saving}>
            {saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
            <i className="bi bi-check2-circle me-1" aria-hidden="true" />
            Guardar configuración
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={handleReset}
            disabled={saving}
          >
            Restaurar valores actuales
          </button>
        </div>
      </div>
    </form>
  )
}

function AdminSettings() {
  const { settings, loading, error, refetch } = useStore()

  const summary = useMemo(
    () => [
      {
        label: 'Costo de envío',
        value: settings?.shipping?.cost != null ? `$${settings.shipping.cost}` : '—',
      },
      {
        label: 'Envío gratis desde',
        value:
          settings?.shipping?.freeThreshold != null
            ? `$${settings.shipping.freeThreshold}`
            : '—',
      },
      { label: 'Medios de pago', value: settings?.paymentMethods?.length ?? 0 },
      { label: 'Marcas de tarjeta', value: settings?.cardBrands?.length ?? 0 },
      { label: 'Estados de pedido', value: Object.keys(settings?.orderStatuses || {}).length },
      { label: 'Provincias', value: settings?.provinces?.length ?? 0 },
    ],
    [settings],
  )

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
                Configuración
              </li>
            </ol>
          </nav>
          <span className="section-kicker text-brand">Ajustes de la tienda</span>
          <h1 className="display-5 fw-bold text-white mb-2">Configuración</h1>
          <p className="text-white-50 mb-0">
            Editá la tabla de configuración: envío, medios de pago, marcas de tarjeta, estados de
            pedido y provincias disponibles.
          </p>
        </div>
      </section>

      <div className="container py-4 py-lg-5">
        <AdminNav />

        {error && <ErrorMessage message={error} onRetry={refetch} />}

        {loading && !settings ? (
          <Loader label="Cargando configuración de la tienda..." />
        ) : !settings ? (
          <div className="alert alert-warning">
            No hay configuración cargada. Ejecutá la semilla de la base de datos para crearla.
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-xl-8">
              <SettingsForm settings={settings} onSaved={refetch} />
            </div>

            <div className="col-xl-4">
              <aside className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                  <span className="section-kicker">Resumen</span>
                  <h2 className="h5 mt-1 mb-3">Configuración actual</h2>
                  <div className="settings-summary">
                    {summary.map((item) => (
                      <div className="settings-summary-row" key={item.label}>
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>

              <aside className="card border-0 shadow-sm">
                <div className="card-body p-4">
                  <h2 className="h6 mb-2">
                    <i className="bi bi-info-circle text-brand me-2" aria-hidden="true" />
                    Cómo se usa
                  </h2>
                  <p className="small text-secondary mb-0">
                    El checkout toma los medios de pago y las provincias desde esta tabla. El envío
                    gratis y el costo se recalculan en cada compra. Los estados disponibles se usan
                    para actualizar los pedidos desde el panel.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

export default AdminSettings
