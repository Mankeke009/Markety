import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../compartido/api'

type Values = { minimum: number; maximum: number }

export function Limites({ onSaved }: { onSaved: () => Promise<void> }) {
  const [values, set] = useState<Values>()
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [saved, confirm] = useState(false)
  useEffect(() => {
    api<Values>('stock-limits')
      .then(set)
      .catch((e) => fail(e.message))
  }, [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const data = new FormData(e.currentTarget)
    const minimum = Number(data.get('minimum'))
    const maximum = Number(data.get('maximum'))
    if (maximum <= minimum) {
      fail('El máximo debe ser mayor que el mínimo.')
      return
    }
    wait(true)
    fail('')
    try {
      await api('stock-limits', { minimum, maximum })
      await onSaved()
      confirm(true)
    } catch (err) {
      fail((err as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <section>
      <h2>Límites generales de stock</h2>
      <p>
        Estos valores se aplican a todos los productos actuales y futuros. Se
        cuentan en unidades o en kilos según el producto.
      </p>
      {values && (
        <form
          onSubmit={submit}
          onInput={() => {
            fail('')
            confirm(false)
          }}
        >
          <div className="supply-grid">
            <label>
              Stock mínimo
              <input
                type="number"
                required
                min={0}
                max={9998}
                name="minimum"
                defaultValue={values.minimum}
              />
            </label>
            <label>
              Stock máximo
              <input
                type="number"
                required
                min={1}
                max={9999}
                name="maximum"
                defaultValue={values.maximum}
              />
            </label>
            <button className="primary" disabled={busy}>
              Guardar límites
            </button>
          </div>
          <small>
            Al llegar al mínimo se sugiere reponer hasta el máximo. Por encima
            del máximo se marca exceso. Con cero existencias se marca agotado.
          </small>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {saved && (
        <p role="status" className="mt-3">
          Límites guardados para todo el inventario.
        </p>
      )}
    </section>
  )
}
