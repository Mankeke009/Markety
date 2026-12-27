import { useEffect, useState } from 'react'
import { api } from '../../compartido/api'
import { pesos, type Product } from '../../compartido/comercio'

export type Objetivo = {
  metodo: 'costo' | 'margen'
  porcentaje: number
  redondeo: number
}
const inicial: Objetivo = { metodo: 'costo', porcentaje: 30, redondeo: 1 }
function useObjetivo() {
  const [general, set] = useState(inicial)
  const [error, fallo] = useState('')
  useEffect(() => {
    api<Objetivo>('precios')
      .then(set)
      .catch((e) => fallo(e.message))
  }, [])
  return { general, set, error }
}
function Campos({
  valor: v,
  cambiar,
}: {
  valor: Objetivo
  cambiar: (v: Objetivo) => void
}) {
  return (
    <div className="campos-utilidad grid gap-3 my-2">
      <label>
        Calcular ganancia
        <select
          name="metodo"
          value={v.metodo}
          onChange={(e) =>
            cambiar({ ...v, metodo: e.target.value as Objetivo['metodo'] })
          }
        >
          <option value="costo">Sobre el costo</option>
          <option value="margen">Margen sobre la venta</option>
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label>
          Ganancia (%)
          <input
            name="porcentaje"
            type="number"
            required
            min={0}
            max={v.metodo === 'margen' ? 99 : 999}
            value={Number.isNaN(v.porcentaje) ? '' : v.porcentaje}
            onChange={(e) =>
              cambiar({ ...v, porcentaje: e.target.valueAsNumber })
            }
          />
        </label>
        <label>
          Redondear a
          <select
            name="redondeo"
            value={v.redondeo}
            onChange={(e) =>
              cambiar({ ...v, redondeo: Number(e.target.value) })
            }
          >
            {[1, 10, 50, 100].map((x) => (
              <option key={x} value={x}>
                {x === 1 ? 'Sin redondeo' : pesos(x)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
export function Precios() {
  const { general, set, error } = useObjetivo()
  const [mensaje, decir] = useState('')
  return (
    <details className="mt-5">
      <summary>Precios y utilidad</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            await api('precios', general)
            decir(
              'Preferencias guardadas. Los precios existentes se mantienen.',
            )
          } catch (e) {
            decir((e as Error).message)
          }
        }}
      >
        <Campos
          valor={general}
          cambiar={(v) => {
            set(v)
            decir('')
          }}
        />
        <button className="primary" disabled={!!error}>
          Guardar preferencias de precios
        </button>
        <p role="status">{error || mensaje}</p>
      </form>
    </details>
  )
}
export function Calculadora({ item, kg }: { item?: Product; kg: boolean }) {
  const { general, error } = useObjetivo()
  const [propio, personalizar] = useState(item?.pricing ?? null)
  const v = propio ?? general
  const [costo, cambiarCosto] = useState(String(item?.cost ?? ''))
  const [venta, cambiarVenta] = useState(String(item?.price ?? ''))
  const base = Number(costo),
    precio = Number(venta)
  const objetivo =
    v.metodo === 'costo'
      ? (base * (100 + v.porcentaje)) / 100
      : (base * 100) / (100 - v.porcentaje)
  const ideal = Math.ceil(objetivo / v.redondeo) * v.redondeo
  const valido = costo !== '' && ideal > 0 && ideal <= 999999999
  const sufijo = kg ? ' por kilo' : ''
  return (
    <>
      <label>
        Precio de compra{sufijo} (opcional)
        <input
          name="cost"
          type="number"
          min="0"
          max={999999999}
          value={costo}
          onChange={(e) => cambiarCosto(e.target.value)}
        />
      </label>
      <div className="panel-utilidad">
        <label className="opcion-precio">
          <input
            type="checkbox"
            name="personal"
            checked={!!propio}
            onChange={(e) => personalizar(e.target.checked ? general : null)}
          />{' '}
          Personalizar utilidad
        </label>
        {propio ? (
          <Campos valor={propio} cambiar={personalizar} />
        ) : (
          <small>
            {error ||
              'Objetivo general · ' +
                v.porcentaje +
                ' % ' +
                (v.metodo === 'costo' ? 'sobre costo' : 'de margen')}
          </small>
        )}
        <div className="precio-ideal">
          <div aria-live="polite">
            <small>Precio ideal</small>
            <b>{valido ? pesos(ideal) : '—'}</b>
          </div>
          <button
            type="button"
            className="primary"
            disabled={!valido}
            onClick={() => cambiarVenta(String(ideal))}
          >
            Usar sugerido
          </button>
        </div>
      </div>
      <label>
        Precio de venta{sufijo} (CLP)
        <input
          name="price"
          type="number"
          required
          min="1"
          max={999999999}
          value={venta}
          onChange={(e) => cambiarVenta(e.target.value)}
        />
      </label>
      {costo !== '' && precio > 0 && (
        <div className={precio < base ? 'notice' : 'py-2'}>
          <b>
            Utilidad{sufijo} · {pesos(precio - base)}
          </b>
          <br />
          <small>
            {base > 0
              ? (((precio - base) * 100) / base).toFixed(2) +
                ' % sobre costo · '
              : ''}
            {(((precio - base) * 100) / precio).toFixed(2)} % de margen
          </small>
          {precio < base && <p>Venta bajo el costo de compra.</p>}
        </div>
      )}
    </>
  )
}
