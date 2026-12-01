// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ConfirmModal from '../../src/components/ConfirmModal'
import ErrorMessage from '../../src/components/ErrorMessage'
import Loader from '../../src/components/Loader'
import QuantityControl from '../../src/components/QuantityControl'
import StarRating from '../../src/components/StarRating'

afterEach(() => {
  cleanup()
  document.body.classList.remove('modal-open')
})

describe('StarRating', () => {
  it('muestra las estrellas llenas según el valor', () => {
    const { container } = render(<StarRating value={3} />)

    expect(screen.getByLabelText('Calificación: 3 de 5')).toBeInTheDocument()
    expect(container.querySelectorAll('.bi-star-fill')).toHaveLength(3)
    expect(container.querySelectorAll('.bi-star')).toHaveLength(2)
  })

  it('dibuja media estrella para valores con .5', () => {
    const { container } = render(<StarRating value={4.5} />)

    expect(container.querySelectorAll('.bi-star-fill')).toHaveLength(4)
    expect(container.querySelectorAll('.bi-star-half')).toHaveLength(1)
  })

  it('notifica la calificación elegida cuando es interactivo', () => {
    const onChange = vi.fn()
    render(<StarRating value={2} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: '4 estrellas' }))

    expect(onChange).toHaveBeenCalledWith(4)
    expect(screen.getByRole('button', { name: '2 estrellas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('muestra el valor numérico y la cantidad de opiniones', () => {
    const { container } = render(<StarRating value={4.25} count={7} showValue />)

    expect(container.textContent).toContain('4.3')
    expect(container.textContent).toContain('(7)')
  })
})

describe('QuantityControl', () => {
  it('aumenta y disminuye respetando los límites', () => {
    const onChange = vi.fn()
    render(<QuantityControl value={2} max={3} onChange={onChange} />)

    expect(screen.getByLabelText('Cantidad seleccionada')).toHaveValue(2)

    fireEvent.click(screen.getByRole('button', { name: 'Agregar una unidad' }))
    expect(onChange).toHaveBeenLastCalledWith(3)

    fireEvent.click(screen.getByRole('button', { name: 'Quitar una unidad' }))
    expect(onChange).toHaveBeenLastCalledWith(1)

    fireEvent.change(screen.getByLabelText('Cantidad seleccionada'), {
      target: { value: '3' },
    })
    expect(onChange).toHaveBeenLastCalledWith(3)
  })

  it('deshabilita los botones al llegar a los extremos', () => {
    const { rerender } = render(<QuantityControl value={3} max={3} onChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Agregar una unidad' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Quitar una unidad' })).toBeEnabled()

    rerender(<QuantityControl value={1} min={1} max={3} onChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Quitar una unidad' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Agregar una unidad' })).toBeEnabled()
  })

  it('no emite cambios cuando está deshabilitado', () => {
    const onChange = vi.fn()
    render(<QuantityControl value={2} onChange={onChange} disabled />)

    fireEvent.click(screen.getByRole('button', { name: 'Agregar una unidad' }))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Cantidad seleccionada')).toBeDisabled()
  })

  it('recorta valores fuera de rango', () => {
    render(<QuantityControl value={99} min={1} max={5} onChange={vi.fn()} />)

    expect(screen.getByLabelText('Cantidad seleccionada')).toHaveValue(5)
    expect(screen.getByRole('button', { name: 'Agregar una unidad' })).toBeDisabled()
  })
})

describe('ErrorMessage', () => {
  it('muestra el mensaje y permite reintentar', () => {
    const onRetry = vi.fn()
    render(<ErrorMessage message="La API no responde" onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent('La API no responde')
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos')

    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('oculta el botón cuando no hay reintento', () => {
    render(<ErrorMessage message="Error" />)

    expect(screen.queryByRole('button', { name: /Reintentar/ })).not.toBeInTheDocument()
  })
})

describe('Loader', () => {
  it('anuncia el estado de carga con el texto indicado', () => {
    const { container } = render(<Loader compact label="Cargando categorías..." />)

    expect(screen.getByRole('status')).toHaveTextContent('Cargando categorías...')
    expect(container.querySelector('.py-4')).not.toBeNull()
    expect(container.querySelector('.spinner-border')).not.toBeNull()
  })
})

describe('ConfirmModal', () => {
  function renderModal(overrides = {}) {
    const props = {
      show: true,
      title: 'Eliminar producto',
      message: '¿Seguro que querés eliminarlo?',
      confirmLabel: 'Sí, eliminar',
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
      ...overrides,
    }

    return { ...render(<ConfirmModal {...props} />), props }
  }

  it('no renderiza nada cuando show es false', () => {
    const { container } = renderModal({ show: false })

    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('se monta en document.body mediante un React Portal', () => {
    const { container } = renderModal()

    const dialog = screen.getByRole('dialog')

    expect(document.body.contains(dialog)).toBe(true)
    expect(container.contains(dialog)).toBe(false)
    expect(document.body).toHaveClass('modal-open')
    expect(screen.getByText('Eliminar producto')).toBeInTheDocument()
    expect(screen.getByText('¿Seguro que querés eliminarlo?')).toBeInTheDocument()
  })

  it('ejecuta las acciones de confirmar y cancelar', () => {
    const { props } = renderModal()

    fireEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }))
    expect(props.onConfirm).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(props.onCancel).toHaveBeenCalledTimes(1)
  })

  it('cierra con Escape y al hacer clic en el fondo', () => {
    const { props } = renderModal()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(props.onCancel).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('dialog'))
    expect(props.onCancel).toHaveBeenCalledTimes(2)
  })

  it('no cierra al hacer clic dentro del contenido', () => {
    const { props } = renderModal()

    fireEvent.click(screen.getByText('¿Seguro que querés eliminarlo?'))

    expect(props.onCancel).not.toHaveBeenCalled()
  })

  it('bloquea las acciones mientras está cargando', () => {
    const { props } = renderModal({ loading: true })

    const confirm = screen.getByRole('button', { name: /Sí, eliminar/ })

    expect(confirm).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled()
    expect(confirm.querySelector('.spinner-border')).not.toBeNull()

    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('dialog'))

    expect(props.onCancel).not.toHaveBeenCalled()
    expect(props.onConfirm).not.toHaveBeenCalled()
  })

  it('restaura el scroll al desmontarse', () => {
    const { unmount } = renderModal()

    expect(document.body).toHaveClass('modal-open')

    unmount()

    expect(document.body).not.toHaveClass('modal-open')
  })
})
