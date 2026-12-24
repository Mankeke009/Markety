import { useState } from 'react'
import { pesos } from '../../compartido/comercio'
import type { TimeSales } from '../caja/modelo'

const periods = ['Mañana', 'Tarde', 'Noche']
const ranges = ['06–12 h', '12–19 h', '19–06 h']
const days = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
]
const hourLabel = (hour: number) => String(hour).padStart(2, '0') + ':00'
const interval = (hour: number) =>
  hourLabel(hour) + '–' + hourLabel((hour + 1) % 24)
function leaders(values: number[], label: (i: number) => string) {
  const peak = Math.max(...values)
  return values.flatMap((v, i) => (v === peak ? [label(i)] : [])).join(', ')
}

export function GraficoHorarios({
  data,
  own,
}: {
  data: TimeSales[]
  own?: boolean
}) {
  const [metric, choose] = useState<'amount' | 'count'>('amount')
  const [week, showWeek] = useState(false)
  const amounts: number[] = Array(24).fill(0)
  const counts: number[] = Array(24).fill(0)
  const hours = metric === 'amount' ? amounts : counts
  const shifts: number[] = [0, 0, 0]
  const weekdays: number[] = Array(7).fill(0)
  let total = 0
  for (const row of data) {
    const value = row[metric]
    const h = row.hour
    amounts[h] += row.amount
    counts[h] += row.count
    weekdays[row.day] += value
    shifts[h >= 6 && h < 12 ? 0 : h >= 12 && h < 19 ? 1 : 2] += value
    total += value
  }
  const format = (v: number) =>
    metric === 'amount'
      ? pesos(v)
      : v.toLocaleString('es-CL') + (v === 1 ? ' venta' : ' ventas')
  const peak = Math.max(...hours)
  const labels = week ? days : periods
  const totals = week ? weekdays : shifts
  return (
    <div className="time-chart">
      <h3>{own ? 'Mis ventas por horario' : '¿Cuándo se vende más?'}</h3>
      <select
        aria-label="Comparar horarios por"
        value={metric}
        onChange={(e) => choose(e.target.value as typeof metric)}
      >
        <option value="amount">Monto vendido (CLP)</option>
        <option value="count">Cantidad de ventas</option>
      </select>
      <div className="time-peak">
        <small>Hora punta · {format(peak)}</small>
        <b>{leaders(hours, interval)}</b>
        <small>
          {week ? 'Día destacado' : 'Franja destacada'} ·{' '}
          {format(Math.max(...totals))}
        </small>
        <b>{leaders(totals, (i) => labels[i])}</b>
      </div>
      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          aria-pressed={!week}
          onClick={() => showWeek(false)}
        >
          Franjas horarias
        </button>
        <button
          type="button"
          aria-pressed={week}
          onClick={() => showWeek(true)}
        >
          Días de la semana
        </button>
      </div>
      {totals.map((v, i) => (
        <div key={labels[i]}>
          <div className="flex justify-between flex-wrap gap-1">
            <span>
              <b>{labels[i]}</b> {!week && <small>{ranges[i]}</small>}
            </span>
            <span>
              {format(v)} ·{' '}
              {(v / total).toLocaleString('es-CL', {
                style: 'percent',
                maximumFractionDigits: 1,
              })}
            </span>
          </div>
          <div className="category-track">
            <div style={{ width: (100 * v) / total + '%' }} />
          </div>
        </div>
      ))}
      <b>Ventas por hora · Chile</b>
      <div className="hours" tabIndex={0} aria-label="Horas con ventas">
        {hours.map(
          (v, h) =>
            v > 0 && (
              <div key={h} title={interval(h) + ' · ' + format(v)}>
                <div
                  style={{
                    height: Math.max(2, (68 * v) / peak),
                    opacity: v === peak ? 1 : 0.55,
                  }}
                />
                <small>{String(h).padStart(2, '0')} h</small>
              </div>
            ),
        )}
      </div>
      <details>
        <summary>Ver importes y cantidad por hora</summary>
        {hours.map(
          (v, h) =>
            v > 0 && (
              <div className="row flex-wrap" key={h}>
                <b>{interval(h)}</b>
                <span>
                  {counts[h]} {counts[h] === 1 ? 'venta' : 'ventas'}
                </span>
                <span>{pesos(amounts[h])}</span>
              </div>
            ),
        )}
      </details>
    </div>
  )
}
