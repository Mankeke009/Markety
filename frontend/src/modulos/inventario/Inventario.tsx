import { Ofertas } from '../ofertas/Ofertas'
import { CamposProducto, datosProducto } from './CamposProducto'
import { filters, estadoStock, ComprasSugeridas } from './Existencias'
import { Recepciones, HistorialInventario } from './Recepciones'
import { Limites } from './Limites'
import {
  cantidadVisible,
  sufijoPrecio,
  type Unit,
} from '../../compartido/unidades'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../../compartido/api'
import type { SaleDraft } from '../pos/carrito/usarVenta'
import { Peso } from '../pos/carrito/Peso'
import { ShoppingCart, Plus } from 'lucide-react'
import {
  useLista,
  pesos,
  coincide,
  fechaChile,
  type Product,
} from '../../compartido/comercio'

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
  const { items, error } = useLista<Movement>('movements?v=' + version)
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
              {fechaChile(m.created)} · {m.actor}
            </small>
          </div>
          <b>
            {m.delta > 0 ? '+' : ''}
            {cantidadVisible(m.delta, m.unit)} · Saldo{' '}
            {cantidadVisible(m.balance, m.unit)}
          </b>
        </div>
      ))}
    </section>
  )
}
export function Inventario({
  admin,
  sale,
}: {
  admin: boolean
  sale?: SaleDraft
}) {
  const { items, error, refresh } = useLista<Product>('products')
  const [q, search] = useState('')
  const [filter, filterBy] = useState(0)
  const [seleccion, seleccionar] = useState<Product>()
  const [tab, show] = useState('Productos')
  const day = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Santiago',
  }).format(new Date())
  const visible = (p: Product, i: number) => !i || estadoStock(p) === i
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
          cantidadVisible(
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
      const values = datosProducto(data, adjust, item)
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
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (item) dialog.current?.showModal()
  }, [item, tab])
  const editor = (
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
        <CamposProducto products={items} item={item} adjust={adjust} />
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
  )

  return (
    <div className="commerce">
      <div className="stock-tabs">
        {[
          'Productos',
          'Ofertas',
          'Recepción',
          'Mermas',
          'Compras sugeridas',
          'Historial',
          'Límites de stock',
        ]
          .filter((_, i) => admin || i < 2)
          .map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                seleccionar(undefined)
                show(t)
              }}
            >
              {t}
            </button>
          ))}
      </div>
      {tab === 'Ofertas' ? (
        <Ofertas
          admin={admin}
          productos={items}
          inicial={seleccion}
          actualizar={async () => {
            const updated = await refresh()
            if (updated) sale?.sync(updated)
          }}
        />
      ) : tab === 'Límites de stock' ? (
        <Limites
          onSaved={async () => {
            const updated = await refresh()
            if (!updated)
              throw Error(
                'Límites guardados. Vuelve a entrar en Inventario para actualizar los productos.',
              )
            sale?.sync(updated)
            filterBy(0)
          }}
        />
      ) : tab === 'Compras sugeridas' ? (
        <ComprasSugeridas items={items} />
      ) : tab === 'Historial' ? (
        <HistorialInventario />
      ) : tab !== 'Productos' ? (
        <Recepciones
          key={tab}
          day={day}
          items={items}
          receiving={tab === 'Recepción'}
          changed={async () => {
            bump((v) => v + 1)
            open()
            const updated = await refresh()
            if (updated) sale?.sync(updated)
          }}
        />
      ) : (
        <>
          <div className="stock-cards">
            {filters.map((label, i) => (
              <button
                key={label}
                aria-pressed={filter === i}
                onClick={() => filterBy(i)}
              >
                {label}
                <strong>{items.filter((p) => visible(p, i)).length}</strong>
              </button>
            ))}
          </div>
          <div className={admin && !item ? 'split' : ''}>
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
                <Peso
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
                Buscar por nombre o código o tipo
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
                .filter((p) => visible(p, filter) && coincide(p, q))
                .map((p) => (
                  <div className="row flex-wrap" key={p.id}>
                    <div className="grow">
                      <b>{p.name}</b>
                      {p.oferta && <small> · OFERTA</small>}
                      <br />
                      <small>
                        {p.category || 'Sin categoría'} · {p.code} ·{' '}
                        {pesos(p.price)}
                        {sufijoPrecio(p.unit)}
                        <br />
                        {filters[estadoStock(p)]}
                        {p.expires &&
                          ' · Vence ' +
                            p.expires.split('-').reverse().join('/')}
                      </small>
                    </div>
                    <b>
                      {p.untracked
                        ? 'Sin control de stock'
                        : cantidadVisible(p.stock, p.unit)}
                    </b>
                    <div className="flex gap-1 flex-wrap">
                      {sale && (
                        <button
                          className="primary"
                          aria-label={'Agregar al carrito ' + p.name}
                          disabled={
                            busy ||
                            sale.busy ||
                            (!p.untracked &&
                              p.stock <= (quantities.get(p.id) ?? 0)) ||
                            (quantities.get(p.id) ?? 0) >= 99999
                          }
                          onClick={() =>
                            p.unit === 'kg' ? weigh(p) : add(p, 1)
                          }
                        >
                          <ShoppingCart size={16} />
                          {!p.untracked && !p.stock
                            ? 'Agotado'
                            : p.unit === 'kg'
                              ? 'Pesar'
                              : 'Agregar'}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          seleccionar(p)
                          show('Ofertas')
                        }}
                      >
                        Oferta
                      </button>
                      {admin && (
                        <>
                          <button onClick={() => open(p)}>Editar</button>
                          {!p.untracked && (
                            <button onClick={() => open(p, true)}>
                              Ajustar
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
            </section>
            {admin &&
              (item ? (
                <dialog
                  ref={dialog}
                  className="m-auto w-full max-w-lg rounded-xl max-h-[90vh] overflow-auto"
                  onCancel={() => open()}
                >
                  {editor}
                </dialog>
              ) : (
                editor
              ))}
          </div>
          {admin && <Movements version={version} />}
        </>
      )}
    </div>
  )
}
