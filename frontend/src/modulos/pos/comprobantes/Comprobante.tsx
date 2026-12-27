import { VistaPrevia, anchoVistaPrevia } from './VistaPrevia'
import {
  cantidadVisible,
  sufijoPrecio,
  importeLinea,
  type Unit,
} from '../../../compartido/unidades'
import { useState } from 'react'
import { api } from '../../../compartido/api'
import { fechaChile, pesos, useLista } from '../../../compartido/comercio'

export type Sale = {
  id: number
  store: string
  footer: string
  payments?: Record<string, number>
  customer?: string
  created: string
  cashier: string
  subtotal: number
  total: number
  change: number
  order: {
    ahorro?: number
    method: string
    paid: number
    discount: number
    note?: string
  }
  lines: {
    unit?: Unit
    id: number
    name: string
    ofertas?: string[]
    amount?: number
    quantity: number
    price: number
  }[]
  void: null | { reason: string; actor: string; created: string }
}
export function Comprobante({
  sale: s,
  admin,
  close,
  changed,
}: {
  sale: Sale
  admin: boolean
  close: () => void
  changed: (s: Sale) => void
}) {
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  async function cancel() {
    const reason = window.prompt(
      'Motivo de anulación (mínimo 3 caracteres). Se devolverán las unidades al inventario.',
    )
    if (reason === null) return
    if (reason.trim().length < 3) {
      fail('Escribe un motivo de al menos 3 caracteres.')
      return
    }
    wait(true)
    try {
      changed(await api<Sale>('sales/' + s.id + '/void', { reason }))
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <section className="receipt mx-auto max-w-lg">
      <VistaPrevia sale={s}>
        <h2>{s.store}</h2>
        <b>Comprobante interno #{s.id}</b>
        <p>Sin validez tributaria</p>
        <small>
          {fechaChile(s.created)} · {s.cashier}
        </small>
        {s.void && (
          <p role="alert">
            Anulada por {s.void.actor} · {s.void.reason} ·{' '}
            {fechaChile(s.void.created)}
          </p>
        )}
        {s.lines.map((l) => (
          <div key={l.id} className="row">
            <span>
              {l.name}
              <br />
              {cantidadVisible(l.quantity, l.unit)} × {pesos(l.price)}
              {sufijoPrecio(l.unit)}
            </span>
            <b>
              {pesos(l.amount ?? importeLinea(l.price, l.quantity, l.unit))}
            </b>
          </div>
        ))}
        {!!s.order.ahorro && (
          <p>
            Ofertas ·{' '}
            {[...new Set(s.lines.flatMap((l) => l.ofertas ?? []))].join(', ')} ·
            Ahorro {pesos(s.order.ahorro)}
          </p>
        )}
        {!!s.order.discount && <p>Descuento {pesos(s.order.discount)}</p>}
        <strong>Total {pesos(s.total)}</strong>
        <p>
          {s.order.method === 'Efectivo'
            ? 'Efectivo · Recibido ' + pesos(s.order.paid)
            : Object.entries(s.payments ?? { [s.order.method]: s.total })
                .map(([k, v]) => k + ' ' + pesos(v))
                .join(' · ')}
          {s.customer && ' · ' + s.customer}
        </p>
        {s.order.method === 'Efectivo' && <h2>Vuelto {pesos(s.change)}</h2>}
        <p>{s.footer}</p>
      </VistaPrevia>
      {s.order.note && (
        <div className="internal-note">
          <b>Nota interna</b>
          <p>{s.order.note}</p>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button className="primary" disabled={busy} onClick={close}>
          Volver a venta
        </button>
        <button onClick={() => window.print()}>Imprimir o guardar PDF</button>
        {admin && !s.void && (
          <button disabled={busy} onClick={cancel}>
            Anular
          </button>
        )}
      </div>
    </section>
  )
}
export function HistorialVentas({
  open,
  back,
}: {
  open: (s: Sale) => void
  back: () => void
}) {
  const { items, error } = useLista<Sale>('sales')
  return (
    <section>
      <div className="row">
        <h2>Últimas 50 ventas</h2>
        <button onClick={back}>Volver a venta</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!items.length && <p>Sin ventas registradas.</p>}
      {items.map((s) => (
        <button className="row w-full" key={s.id} onClick={() => open(s)}>
          <span>
            #{s.id} · {fechaChile(s.created)} · {s.cashier}
            {anchoVistaPrevia(s) && (
              <small className="block">
                Simulado · {anchoVistaPrevia(s)} mm
              </small>
            )}
            {s.order.note && <small className="internal-note">Con nota</small>}
          </span>
          <span>
            {s.void ? 'Anulada' : s.order.method} · {pesos(s.total)}
          </span>
        </button>
      ))}
    </section>
  )
}
