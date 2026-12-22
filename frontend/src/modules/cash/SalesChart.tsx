import { useState } from 'react'
import { dateCL, money } from '../../shared/commerce'
import type { Summary } from './model'

const colors = ['#138575', '#5175cb', '#9561c0', '#de8a36']
export function SalesChart({ r }: { r: Summary }) {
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
  const byHour = new Map<string, number>()
  const day = new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    day: '2-digit',
    month: '2-digit',
  })
  const hour = new Intl.DateTimeFormat('es-CL', {
    hour: '2-digit',
    hourCycle: 'h23',
    timeZone: 'America/Santiago',
  })
  for (const ticket of r.tickets ?? []) {
    const dt = new Date(ticket.created)
    const key = day.format(dt) + ' · ' + hour.format(dt)
    byHour.set(key, (byHour.get(key) || 0) + ticket.total)
  }
  const hours = [...byHour].reverse()
  const max = Math.max(1, ...byHour.values())
  return (
    <article className="breakdown">
      <h3>Ventas por medio de pago</h3>
      <div className="shares">
        <div
          className="ring"
          aria-hidden="true"
          style={{
            background: r.total
              ? 'conic-gradient(' + shares.map((s) => s.segment).join(',') + ')'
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
              <b>{money(s.value)}</b>
            </div>
          ))}
        </div>
      </div>
      {hours.length > 0 && (
        <>
          <h3>{r.own_only ? 'Mis ventas por hora' : 'Ventas por hora'}</h3>
          <div className="hours">
            {hours.map(([key, value]) => (
              <div key={key} title={key + ' h · ' + money(value)}>
                <div style={{ height: Math.max(2, (68 * value) / max) }} />
                <small>{key.split(' · ')[1]} h</small>
              </div>
            ))}
          </div>
        </>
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
                <small>{dateCL(t.created)}</small>
              </div>
              <div>
                {Object.entries(t.payments)
                  .filter(([k]) => !method || k === method)
                  .map(([k, n]) => (
                    <span key={k}>
                      {k} · {money(n)}
                    </span>
                  ))}
                <b>
                  {method ? 'Importe' : 'Total'}{' '}
                  {money(method ? t.payments[method] : t.total)}
                </b>
              </div>
            </div>
          ))}
        </details>
      )}
    </article>
  )
}
