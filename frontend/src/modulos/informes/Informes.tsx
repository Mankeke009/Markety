import { useState } from 'react'
import { api } from '../../compartido/api'
import { pesos, fechaChile, useLista } from '../../compartido/comercio'
import type { Close, Summary } from '../caja/modelo'
import { GraficoPagos } from './GraficoPagos'
import { GraficoCategorias } from './GraficoCategorias'
import { cantidadVisible, type Unit } from '../../compartido/unidades'

export function amount(value: number | null | undefined) {
  return value == null ? 'Sin determinar' : pesos(value)
}
export function Totales({ r }: { r: Summary }) {
  return (
    <div className="totals">
      <div className="row">
        <h2>
          {r.count} {r.count === 1 ? 'venta' : 'ventas'}
        </h2>
        <strong>{pesos(r.total)}</strong>
      </div>
      <GraficoPagos r={r} />
      {!!r.categories?.length && <GraficoCategorias data={r.categories} />}
      <div>
        Abonos de fiados<b>{pesos(r.collections)}</b>
      </div>
      <div>
        Abonos en efectivo<b>{pesos(r.cash_collections)}</b>
      </div>
      <div>
        Ingresos adicionales<b>{pesos(r.deposits)}</b>
      </div>
      <div>
        Retiros<b>{pesos(r.withdrawals)}</b>
      </div>
      <div>
        Gastos<b>{pesos(r.expenses)}</b>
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
export function Cierre({ c }: { c: Close }) {
  return (
    <div className="totals">
      <Totales r={c.report} />
      <div>
        Fondo inicial<b>{amount(c.opening)}</b>
      </div>
      <div>
        Efectivo esperado<b>{amount(c.report.expected)}</b>
      </div>
      <div>
        Efectivo contado<b>{pesos(c.counted)}</b>
      </div>
      <div>
        Diferencia<b>{amount(c.difference)}</b>
      </div>
      {c.reserve != null && (
        <>
          <div>
            Fondo siguiente<b>{pesos(c.reserve)}</b>
          </div>
          <div>
            Para retirar<b>{pesos(c.counted - c.reserve)}</b>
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
export function HistorialCaja() {
  const { items, error } = useLista<Event>('register/history')
  return (
    <section>
      <h2>Historial de caja</h2>
      <small>Últimos 200 movimientos y cierres</small>
      {error && <p role="alert">{error}</p>}
      {items.map((e) => (
        <details key={e.id}>
          <summary>
            #{e.shift} · {e.kind} · {fechaChile(e.created)} · {e.actor}
          </summary>
          {e.report ? (
            <Cierre c={e} />
          ) : (
            <p>
              {e.reason}{' '}
              {e.kind === 'Apertura' || e.kind === 'Corrección de fondo'
                ? amount(e.opening)
                : e.amount
                  ? pesos(e.amount)
                  : ''}
            </p>
          )}
        </details>
      ))}
    </section>
  )
}
export function Informes() {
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
    <div className="commerce reports">
      <section
        className="report-query"
        aria-label="Consulta por fecha de apertura de caja en Chile"
      >
        <button className="primary" onClick={() => request()}>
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
        <section className="report-results">
          <small>
            Jornadas abiertas del {result?.start.split('-').reverse().join('/')}{' '}
            al {result?.end.split('-').reverse().join('/')} · Chile
          </small>
          <Totales r={r} />
          <div className="report-lists">
            <div>
              <h2>Ventas por cajero</h2>
              {Object.entries(r.sellers || {}).map(([k, v]) => (
                <p key={k}>
                  {k} · {pesos(v)}
                </p>
              ))}
            </div>
            <div>
              <h2>Más vendidos</h2>
              {r.top?.map(([k, v, unit]) => (
                <p key={k + unit}>
                  {k} · {v.toLocaleString('es-CL')}{' '}
                  {unit === 'kg' ? 'kg' : 'uds.'}
                </p>
              ))}
            </div>
            {result && (
              <div>
                <h2>Estado actual del negocio</h2>
                <p>Fiados pendientes · {pesos(result.outstanding)}</p>
                <h2>Stock bajo · {result.low.length}</h2>
                {result.low.map((p, i) => (
                  <p key={i}>
                    {p.name} · {cantidadVisible(p.stock, p.unit)}
                  </p>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
