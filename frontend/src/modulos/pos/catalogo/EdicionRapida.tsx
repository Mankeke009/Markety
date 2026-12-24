import { CamposProducto, datosProducto } from '../../inventario/CamposProducto'
import { cantidadVisible } from '../../../compartido/unidades'
import { useState } from 'react'
import { api } from '../../../compartido/api'
import type { Product } from '../../../compartido/comercio'

export function EdicionRapida({
  products,
  item,
  code,
  done,
}: {
  products: Product[]
  item?: Product
  code: string
  done: (saved: boolean) => void
}) {
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [adjust, mode] = useState(false)
  return (
    <section className="max-w-lg mx-auto">
      <h2>{item ? 'Editar ' + item.name : 'Registrar nuevo producto'}</h2>
      {item && !item.untracked && (
        <button onClick={() => mode(!adjust)}>
          {adjust
            ? 'Volver a precios'
            : 'Ajustar stock · ' +
              cantidadVisible(item.stock, item.unit) +
              ' disponibles'}
        </button>
      )}
      <form
        key={String(adjust)}
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          wait(true)
          try {
            await api(
              item
                ? 'products/' + item.id + (adjust ? '/stock' : '')
                : 'products',
              datosProducto(f, adjust, item),
            )
            done(true)
          } catch (e) {
            fail((e as Error).message)
          } finally {
            wait(false)
          }
        }}
      >
        <CamposProducto
          products={products}
          item={item}
          adjust={adjust}
          code={code}
        />
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          Guardar producto
        </button>
        <button type="button" onClick={() => done(false)}>
          Cancelar
        </button>
      </form>
    </section>
  )
}
