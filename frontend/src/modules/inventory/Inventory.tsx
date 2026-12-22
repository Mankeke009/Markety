import { ProductFields, productData } from './ProductFields'
import { quantityLabel, priceSuffix, type Unit } from '../../shared/units'
import { useState, type FormEvent } from 'react'
import { api } from '../../shared/api'
import type { SaleDraft } from '../pos/cart/useSale'
import { Weight } from '../pos/cart/Weight'
import { ShoppingCart, Plus } from 'lucide-react'
import {
  useList,
  money,
  match,
  dateCL,
  type Product,
} from '../../shared/commerce'

type Movement = {
  unit: Unit
  id: number
  name: string
  delta: number
  balance: number
  reason: string
  actor: string
  created: string
}
function Movements({ version }: { version: number }) {
  const { items, error } = useList<Movement>('movements?v=' + version)
  return (
    <section className="mt-4">
      <h2>Últimos 50 movimientos</h2>
      {error && <p role="alert">{error}</p>}
      {items.map((m) => (
        <div className="row" key={m.id}>
          <div>
            <b>{m.name}</b> · {m.reason}
            <br />
            <small>
              {dateCL(m.created)} · {m.actor}
            </small>
          </div>
          <b>
            {m.delta > 0 ? '+' : ''}
            {quantityLabel(m.delta, m.unit)} · Saldo{' '}
            {quantityLabel(m.balance, m.unit)}
          </b>
        </div>
      ))}
    </section>
  )
}
export function Inventory({
  admin,
  sale,
}: {
  admin: boolean
  sale?: SaleDraft
}) {
  const { items, error, refresh } = useList<Product>('products')
  const [q, search] = useState('')
  const [item, select] = useState<Product>()
  const [adjust, mode] = useState(false)
  const [busy, wait] = useState(false)
  const [message, say] = useState('')
  const [version, bump] = useState(0)
  const [weight, weigh] = useState<Product>()
  const [notice, notify] = useState('')
  const quantities = new Map(sale?.cart.map((l) => [l.id, l.quantity]))
  function add(product: Product, delta: number) {
    if (!sale) return
    const issue = sale.update(product, delta)
    notify(
      issue ||
        product.name +
          ' · ' +
          quantityLabel(
            (quantities.get(product.id) ?? 0) + delta,
            product.unit,
          ) +
          ' en el carrito',
    )
  }
  function open(p?: Product, stock = false) {
    select(p)
    mode(stock)
    say('')
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    wait(true)
    try {
      const values = productData(data, adjust, item)
      await api(
        'products' + (item ? '/' + item.id : '') + (adjust ? '/stock' : ''),
        values,
      )
      form.reset()
      open()
      bump((v) => v + 1)
      say('Inventario actualizado.')
      const updated = await refresh()
      if (updated) sale?.sync(updated)
    } catch (e) {
      say((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="commerce">
      <div className={admin ? 'split' : ''}>
        <section>
          <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
            <h2>Productos · {items.length}</h2>
            {admin && (
              <button
                type="button"
                onClick={() => {
                  open()
                  requestAnimationFrame(() =>
                    document
                      .querySelector<HTMLInputElement>(
                        '#product-editor input[name=code]',
                      )
                      ?.focus(),
                  )
                }}
              >
                <Plus size={16} />
                Crear producto
              </button>
            )}
          </div>
          {sale && (
            <div className="inventory-cart">
              <a
                href="#ventas"
                className="flex items-center gap-2 font-semibold"
              >
                <ShoppingCart size={18} />
                Ver carrito ({sale.cart.length}) · Venta {sale.id}
              </a>
              <small role="status">
                {notice || 'El stock se descuenta al cobrar.'}
              </small>
            </div>
          )}
          {sale && weight && (
            <Weight
              item={weight}
              existing={quantities.get(weight.id) ?? 0}
              replace={false}
              apply={(delta) => {
                add(weight, delta)
                weigh(undefined)
              }}
              cancel={() => weigh(undefined)}
            />
          )}
          <label>
            Buscar por nombre o código
            <input
              type="search"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          {!items.length && (
            <p className="mt-4">Aún no hay productos registrados.</p>
          )}
          {items
            .filter((p) => match(p, q))
            .map((p) => (
              <div className="row flex-wrap" key={p.id}>
                <div className="grow">
                  <b>{p.name}</b>
                  <br />
                  <small>
                    {p.code} · {money(p.price)}
                    {priceSuffix(p.unit)}
                  </small>
                </div>
                <b>{quantityLabel(p.stock, p.unit)}</b>
                <div className="flex gap-1 flex-wrap">
                  {sale && (
                    <button
                      className="primary"
                      aria-label={'Agregar al carrito ' + p.name}
                      disabled={
                        busy ||
                        sale.busy ||
                        p.stock <= (quantities.get(p.id) ?? 0) ||
                        (quantities.get(p.id) ?? 0) >= 99999
                      }
                      onClick={() => (p.unit === 'kg' ? weigh(p) : add(p, 1))}
                    >
                      <ShoppingCart size={16} />
                      {!p.stock
                        ? 'Agotado'
                        : p.unit === 'kg'
                          ? 'Pesar'
                          : 'Agregar'}
                    </button>
                  )}
                  {admin && (
                    <>
                      <button onClick={() => open(p)}>Editar</button>
                      <button onClick={() => open(p, true)}>Ajustar</button>
                    </>
                  )}
                </div>
              </div>
            ))}
        </section>
        {admin && (
          <section>
            <h2>
              {adjust
                ? 'Ajustar stock de ' + item?.name
                : item
                  ? 'Editar producto'
                  : 'Nuevo producto'}
            </h2>
            <form
              id="product-editor"
              key={String(item?.id) + adjust + version}
              onSubmit={submit}
            >
              <ProductFields item={item} adjust={adjust} />
              {message && <p role="alert">{message}</p>}
              <button className="primary" disabled={busy}>
                {item ? 'Guardar cambios' : 'Agregar producto'}
              </button>
              {item && (
                <button type="button" onClick={() => open()}>
                  Cancelar
                </button>
              )}
            </form>
          </section>
        )}
      </div>
      {admin && <Movements version={version} />}
    </div>
  )
}
