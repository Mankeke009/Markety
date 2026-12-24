import { useEffect, useState, type ReactNode } from 'react'
import { Printer } from 'lucide-react'
import type { Sale } from './Comprobante'

// Se recuerda únicamente el ancho de la vista generada en esta pestaña.
function key(s: Sale) {
  return 'pos.preview.' + s.created + '.' + s.id
}
export function anchoVistaPrevia(s: Sale) {
  try {
    return sessionStorage.getItem(key(s)) === '58'
      ? 58
      : sessionStorage.getItem(key(s)) === '80'
        ? 80
        : null
  } catch {
    return null
  }
}
export function VistaPrevia({
  sale,
  children,
}: {
  sale: Sale
  children: ReactNode
}) {
  const [width, resize] = useState(() => {
    try {
      return (
        anchoVistaPrevia(sale) ??
        (localStorage.getItem('pos.paper') === '58' ? 58 : 80)
      )
    } catch {
      return 80
    }
  })
  useEffect(() => {
    try {
      sessionStorage.setItem(key(sale), String(width))
      localStorage.setItem('pos.paper', String(width))
    } catch {
      /* El ticket sigue disponible si el navegador impide guardar preferencias. */
    }
  }, [sale, width])
  return (
    <>
      <div className="preview-tools">
        <div role="status">
          <b className="flex items-center gap-2">
            <Printer size={18} />
            Simulación de impresión
          </b>
          <small>Ticket generado en pantalla. Sin envío a impresora.</small>
        </div>
        <div className="flex gap-2">
          {[58, 80].map((mm) => (
            <button
              key={mm}
              aria-pressed={width === mm}
              onClick={() => resize(mm)}
            >
              {mm} mm
            </button>
          ))}
        </div>
      </div>
      <article className="thermal" style={{ width: width + 'mm' }}>
        {children}
      </article>
    </>
  )
}
