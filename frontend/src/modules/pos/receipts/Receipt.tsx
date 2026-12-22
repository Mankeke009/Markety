import { Preview, previewWidth } from './Preview'
import {
  quantityLabel,
  priceSuffix,
  lineAmount,
  type Unit,
} from '../../../shared/units'
import { useState } from 'react'
import { api } from '../../../shared/api'
import { dateCL, money, useList } from '../../../shared/commerce'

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
  order: { method: string; paid: number; discount: number; note?: string }
  lines: {
    unit?: Unit
    id: number
    name: string
    quantity: number
    price: number
  }[]
  void: null | { reason: string; actor: string; created: string }
}
export function Receipt({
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
      <Preview sale={s}>
        <h2>{s.store}</h2>
        <b>Comprobante interno #{s.id}</b>
        <p>Sin validez tributaria</p>
        <small>
          {dateCL(s.created)} · {s.cashier}
        </small>
        {s.void && (
          <p role="alert">
            Anulada por {s.void.actor} · {s.void.reason} ·{' '}
            {dateCL(s.void.created)}
          </p>
        )}
        {s.lines.map((l) => (
          <div key={l.id} className="row">
            <span>
              {l.name}
              <br />
              {quantityLabel(l.quantity, l.unit)} × {money(l.price)}
              {priceSuffix(l.unit)}
            </span>
            <b>{money(lineAmount(l.price, l.quantity, l.unit))}</b>
          </div>
        ))}
        {!!s.order.discount && <p>Descuento {money(s.order.discount)}</p>}
        <strong>Total {money(s.total)}</strong>
        <p>
          {s.order.method === 'Efectivo'
            ? 'Efectivo · Recibido ' + money(s.order.paid)
            : Object.entries(s.payments ?? { [s.order.method]: s.total })
                .map(([k, v]) => k + ' ' + money(v))
                .join(' · ')}
          {s.customer && ' · ' + s.customer}
        </p>
        {s.order.method === 'Efectivo' && <h2>Vuelto {money(s.change)}</h2>}
        <p>{s.footer}</p>
      </Preview>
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
export function History({
  open,
  back,
}: {
  open: (s: Sale) => void
  back: () => void
}) {
  const { items, error } = useList<Sale>('sales')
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
            #{s.id} · {dateCL(s.created)} · {s.cashier}
            {previewWidth(s) && (
              <small className="block">Simulado · {previewWidth(s)} mm</small>
            )}
            {s.order.note && <small className="internal-note">Con nota</small>}
          </span>
          <span>
            {s.void ? 'Anulada' : s.order.method} · {money(s.total)}
          </span>
        </button>
      ))}
    </section>
  )
}
