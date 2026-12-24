import type { Product } from '../../compartido/comercio'
import { pesos } from '../../compartido/comercio'
import { cantidadVisible, importeLinea } from '../../compartido/unidades'

export const filters = ['Todos', 'Agotados', 'Stock bajo', 'Normal', 'Exceso']
export function estadoStock(p: Product) {
  if (p.untracked) return -1
  return !p.stock ? 1 : p.stock <= p.minimum ? 2 : p.stock > p.maximum ? 4 : 3
}
export function listaCompras(products: Product[]) {
  return products.filter(
    (p) => !p.untracked && p.stock <= p.minimum && p.stock < p.maximum,
  )
}
export function ComprasSugeridas({ items }: { items: Product[] }) {
  const rows = listaCompras(items)
  let unknown = 0,
    total = 0
  return (
    <section>
      <h2>Compras sugeridas · {rows.length}</h2>
      <p>
        Al llegar al mínimo se sugiere completar hasta el máximo. Revisa los
        pedidos pendientes antes de comprar.
      </p>
      {rows.map((p) => {
        const n = p.maximum - p.stock
        const cost = p.cost == null ? null : importeLinea(p.cost, n, p.unit)
        if (cost == null) unknown++
        else total += cost
        return (
          <div className="row flex-wrap" key={p.id}>
            <div>
              <b>{p.name}</b>
              <br />
              <small>
                Disponible {cantidadVisible(p.stock, p.unit)} · Máximo{' '}
                {cantidadVisible(p.maximum, p.unit)}
              </small>
            </div>
            <strong>Comprar {cantidadVisible(n, p.unit)}</strong>
            <b>{cost == null ? 'Sin costo registrado' : pesos(cost)}</b>
          </div>
        )
      })}
      {!rows.length ? (
        <p>No hay productos que reponer.</p>
      ) : (
        <div className="row">
          <b>
            {unknown ? 'Subtotal conocido' : 'Total estimado'} · {pesos(total)}
          </b>
          {!!unknown && <small>Falta el costo de {unknown} productos.</small>}
        </div>
      )}
    </section>
  )
}
