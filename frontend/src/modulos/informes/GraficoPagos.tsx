import { useState } from 'react'
import { fechaChile, pesos } from '../../compartido/comercio'
import type { Summary } from '../caja/modelo'
import { GraficoHorarios } from './GraficoHorarios'

const colors = ['#138575', '#5175cb', '#9561c0', '#de8a36']
export function GraficoPagos({ r }: { r: Summary }) {
  const [method, filter] = useState('')
  let edge = 0
  const shares = Object.entries(r.payments).map(([name, value], i) => {
    const start = edge
    const percent = r.total ? (100 * value) / r.total : 0
    edge += percent
    return {
      name,
      value,
      percent,
      color: colors[i],
      segment: colors[i] + ' ' + start + '% ' + edge + '%',
    }
  })
  const sales = r.tickets?.filter((t) => !method || t.payments[method])

  return (
    <article className="breakdown">
      <div className="payment-summary">
        <h3>Ventas por medio de pago</h3>
        <div className="shares">
          <div
            className="ring"
            aria-hidden="true"
            style={{
              background: r.total
                ? 'conic-gradient(' +
                  shares.map((s) => s.segment).join(',') +
                  ')'
                : 'var(--line)',
            }}
          >
            <span>{r.count}</span>
          </div>
          <div>
            {shares.map((s) => (
              <div className="share" key={s.name}>
                <i style={{ background: s.color }} />
                <span>{s.name}</span>
                <small>
                  {s.percent.toLocaleString('es-CL', {
                    maximumFractionDigits: 1,
                  })}
                  %
                </small>
                <b>{pesos(s.value)}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
      {!!r.times?.length && <GraficoHorarios data={r.times} own={r.own_only} />}
      {r.times?.length === 0 && (
        <p>
          El gráfico por horario aparecerá cuando haya ventas vigentes en este
          período.
        </p>
      )}
      {r.tickets && (
        <details className="ticket-list">
          <summary>
            {r.own_only ? 'Detalle de mis ventas' : 'Detalle de ventas'} (
            {r.tickets.length})
          </summary>
          <label>
            Filtrar por medio de pago
            <select value={method} onChange={(e) => filter(e.target.value)}>
              <option value="">Todos los medios</option>
              {shares.map((s) => (
                <option key={s.name}>{s.name}</option>
              ))}
            </select>
          </label>
          <small>
            En pagos mixtos, el filtro muestra solo la parte correspondiente.
          </small>
          {!sales?.length && <p>No hay ventas para esta selección.</p>}
          {sales?.map((t) => (
            <div key={t.id} className="ticket">
              <div>
                <b>
                  #{t.id} · {t.cashier}
                </b>
                <small>{fechaChile(t.created)}</small>
              </div>
              <div>
                {Object.entries(t.payments)
                  .filter(([k]) => !method || k === method)
                  .map(([k, n]) => (
                    <span key={k}>
                      {k} · {pesos(n)}
                    </span>
                  ))}
                <b>
                  {method ? 'Importe' : 'Total'}{' '}
                  {pesos(method ? t.payments[method] : t.total)}
                </b>
              </div>
            </div>
          ))}
        </details>
      )}
    </article>
  )
}
