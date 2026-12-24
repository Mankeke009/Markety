import { useState } from 'react'
import { pesos } from '../../compartido/comercio'
import { cantidadVisible } from '../../compartido/unidades'
import type { CategorySales } from '../caja/modelo'

type Metric = 'amount' | 'units' | 'grams'

export function GraficoCategorias({ data }: { data: CategorySales[] }) {
  const [metric, setMetric] = useState<Metric>('amount')
  const rows = data
    .filter((row) => row[metric] > 0)
    .sort((a, b) => b[metric] - a[metric] || a.name.localeCompare(b.name, 'es'))
  const total = rows.reduce((n, row) => n + row[metric], 0)
  return (
    <article
      className="category-chart"
      aria-label="Ventas por tipo de producto"
    >
      <h3>Ventas por tipo de producto</h3>
      <select
        aria-label="Comparar categorías por"
        value={metric}
        onChange={(e) => setMetric(e.target.value as Metric)}
      >
        <option value="amount">Monto vendido (CLP)</option>
        <option value="units">Unidades vendidas</option>
        <option value="grams">Kilos vendidos</option>
      </select>
      {!rows.length && <p>Sin ventas para esta medida.</p>}
      {rows.map((row) => {
        const value = row[metric]
        const share = value / total
        return (
          <div key={row.name}>
            <div className="flex justify-between gap-2">
              <strong>{row.name}</strong>
              <span>
                {metric === 'amount'
                  ? pesos(value)
                  : cantidadVisible(
                      value,
                      metric === 'grams' ? 'kg' : 'unit',
                    )}{' '}
                ·{' '}
                {share.toLocaleString('es-CL', {
                  style: 'percent',
                  maximumFractionDigits: 1,
                })}
              </span>
            </div>
            <div className="category-track" aria-hidden="true">
              <div style={{ width: share * 100 + '%' }} />
            </div>
          </div>
        )
      })}
    </article>
  )
}
