import { useState } from 'react'
import { api } from '../../shared/api'
import { money, dateCL, useList } from '../../shared/commerce'
import type { Close, Summary } from './model'
import { SalesChart } from './SalesChart'
import { quantityLabel, type Unit } from '../../shared/units'

export function amount(value: number | null | undefined) {
  return value == null ? 'Sin determinar' : money(value)
}
export function Totals({ r }: { r: Summary }) {
  return (
    <div className="totals">
      <div className="row">
        <h2>
          {r.count} {r.count === 1 ? 'venta' : 'ventas'}
        </h2>
        <strong>{money(r.total)}</strong>
      </div>
      <SalesChart r={r} />
      <div>
        Abonos de fiados<b>{money(r.collections)}</b>
      </div>
      <div>
        Abonos en efectivo<b>{money(r.cash_collections)}</b>
      </div>
      <div>
        Ingresos adicionales<b>{money(r.deposits)}</b>
      </div>
      <div>
        Retiros<b>{money(r.withdrawals)}</b>
      </div>
      <div>
        Gastos<b>{money(r.expenses)}</b>
      </div>
      {r.profit !== undefined && (
        <>
          <div>
            Costo de lo vendido<b>{amount(r.cost)}</b>
          </div>
          <div>
            Ganancia estimada<b>{amount(r.profit)}</b>
          </div>
          {!!r.missing && (
            <p role="alert">
              {r.missing} ventas sin costo completo. Registra el precio de
              compra antes de vender.
            </p>
          )}
        </>
      )}
    </div>
  )
}
export function Closing({ c }: { c: Close }) {
  return (
    <div className="totals">
      <Totals r={c.report} />
      <div>
        Fondo inicial<b>{amount(c.opening)}</b>
      </div>
      <div>
        Efectivo esperado<b>{amount(c.report.expected)}</b>
      </div>
      <div>
        Efectivo contado<b>{money(c.counted)}</b>
      </div>
      <div>
        Diferencia<b>{amount(c.difference)}</b>
      </div>
      {c.reserve != null && (
        <>
          <div>
            Fondo siguiente<b>{money(c.reserve)}</b>
          </div>
          <div>
            Para retirar<b>{money(c.counted - c.reserve)}</b>
          </div>
        </>
      )}
      <p>{c.notes}</p>
    </div>
  )
}
type Event = Close & {
  id: number
  shift: number
  created: string
  actor: string
  kind: string
  amount?: number
  reason?: string
  opening?: number | null
}
export function Log() {
  const { items, error } = useList<Event>('register/history')
  return (
    <section>
      <h2>Historial de caja</h2>
      <small>Últimos 200 movimientos y cierres</small>
      {error && <p role="alert">{error}</p>}
      {items.map((e) => (
        <details key={e.id}>
          <summary>
            #{e.shift} · {e.kind} · {dateCL(e.created)} · {e.actor}
          </summary>
          {e.report ? (
            <Closing c={e} />
          ) : (
            <p>
              {e.reason}{' '}
              {e.kind === 'Apertura' || e.kind === 'Corrección de fondo'
                ? amount(e.opening)
                : e.amount
                  ? money(e.amount)
                  : ''}
            </p>
          )}
        </details>
      ))}
    </section>
  )
}
export function Reports() {
  const [result, set] = useState<{
    start: string
    low: { name: string; stock: number; unit: Unit }[]
    outstanding: number
    end: string
    report: Summary
  }>()
  const [error, fail] = useState('')
  async function request(query = '') {
    try {
      fail('')
      set(await api('reports' + query))
    } catch (e) {
      fail((e as Error).message)
    }
  }
  const r = result?.report
  return (
    <div className="commerce split">
      <section>
        <h2>Resumen por jornada</h2>
        <p>Las ventas se agrupan por fecha de apertura en Chile.</p>
        <button className="primary my-4" onClick={() => request()}>
          Consultar esta semana
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            void request('?start=' + f.get('start') + '&end=' + f.get('end'))
          }}
        >
          <label>
            Desde
            <input name="start" type="date" required />
          </label>
          <label>
            Hasta
            <input name="end" type="date" required />
          </label>
          <button className="primary">Consultar período</button>
        </form>
        {error && <p role="alert">{error}</p>}
      </section>
      {r && (
        <section>
          <h2>
            {result?.start} al {result?.end}
          </h2>
          <Totals r={r} />
          <h2>Ventas por cajero</h2>
          {Object.entries(r.sellers || {}).map(([k, v]) => (
            <p key={k}>
              {k} · {money(v)}
            </p>
          ))}
          <h2>Más vendidos</h2>
          {r.top?.map(([k, v, unit]) => (
            <p key={k + unit}>
              {k} · {v.toLocaleString('es-CL')} {unit === 'kg' ? 'kg' : 'uds.'}
            </p>
          ))}
          {result && (
            <>
              <h2>Estado actual del negocio</h2>
              <p>Fiados pendientes · {money(result.outstanding)}</p>
              <h2>Stock bajo · {result.low.length}</h2>
              {result.low.map((p, i) => (
                <p key={i}>
                  {p.name} · {quantityLabel(p.stock, p.unit)}
                </p>
              ))}
            </>
          )}
        </section>
      )}
    </div>
  )
}
