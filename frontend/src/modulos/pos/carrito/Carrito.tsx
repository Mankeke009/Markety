import { useLayoutEffect, useRef, useState } from 'react'
import { ShoppingBasket, Minus, Plus, Trash2, Pencil } from 'lucide-react'
import { Peso } from './Peso'
import type { SaleDraft } from './usarVenta'
import { Buscador } from '../catalogo/Buscador'
import { IndicadorStock } from '../catalogo/IndicadorStock'
import { pesos, type Product } from '../../../compartido/comercio'
import {
  cantidadVisible,
  sufijoPrecio,
  importeLinea,
} from '../../../compartido/unidades'

type Props = {
  admin: boolean
  sale: SaleDraft
  items: Product[]
  error: string
  message: string
  say: (text: string) => void
  subtotal: number
  history: () => void
  edit: (item: Product | undefined, code: string) => void
}
export function Carrito({
  admin,
  sale,
  items,
  error,
  message,
  say,
  subtotal,
  history,
  edit,
}: Props) {
  const { cart, update } = sale
  const scanner = useRef<HTMLInputElement>(null)
  const [q, search] = useState('')
  const [catalog, expand] = useState(false)
  const [weight, weigh] = useState<{ item: Product; replace: boolean }>()

  // Recuperar el lector al cerrar el diálogo, antes de otra entrada de teclado.
  useLayoutEffect(() => {
    if (!weight) scanner.current?.focus()
  }, [weight])

  function add(item: Product) {
    if (!item.untracked && !item.stock) {
      say('Producto agotado · ' + item.name)
      return
    }
    if (item.unit === 'kg') weigh({ item, replace: false })
    else change(item, 1)
  }
  function change(item: Product, delta: number) {
    expand(false)
    const problem = update(item, delta)
    if (problem) {
      say(problem)
      return
    }
    search('')
    say('')
    scanner.current?.focus()
  }

  function reset() {
    sale.clear()
    say('')
    search('')
  }
  return (
    <section className="basket">
      {weight && (
        <Peso
          item={weight.item}
          existing={cart.find((l) => l.id === weight.item.id)?.quantity ?? 0}
          replace={weight.replace}
          apply={(delta) => {
            weigh(undefined)
            change(weight.item, delta)
          }}
          cancel={() => weigh(undefined)}
        />
      )}
      <div className="flex justify-between items-center">
        <h2 className="flex gap-2">
          <ShoppingBasket />
          Carrito
        </h2>
        <small>
          {cart.length} {cart.length === 1 ? 'producto' : 'productos'}
        </small>
        <button onClick={history}>Historial</button>
      </div>

      <Buscador
        admin={admin}
        items={items}
        scanner={scanner}
        q={q}
        search={search}
        catalog={catalog}
        expand={expand}
        say={say}
        add={add}
        editing={(p) => edit(p ?? undefined, q.trim())}
      />
      {error && <p role="alert">{error}</p>}
      {message && <p role="alert">{message}</p>}
      {cart.some((l) => !l.untracked && l.quantity > l.stock) && (
        <p role="alert">
          Cambió el stock disponible. Reduce la cantidad o elimina el producto
          agotado para cobrar.
        </p>
      )}
      <div className="basket-actions">
        <small>
          Venta {sale.id} · Usa «Nueva venta» para atender a otro cliente.
        </small>
        <button
          disabled={!cart.length}
          onClick={() => {
            if (confirm('¿Vaciar el carrito?')) reset()
          }}
        >
          Vaciar
        </button>
      </div>
      <div className="basket-head">
        <span>Producto</span>
        <span>Cantidad</span>
        <span>Importe</span>
        <span />
      </div>
      <div className="basket-rows">
        {!cart.length && (
          <div className="cart-empty">
            <ShoppingBasket size={36} />
            <b>Carrito vacío</b>
            <small>Escanea un código o elige un producto.</small>
          </div>
        )}
        {cart.map((l) => (
          <div className="basket-row" key={l.id}>
            <div>
              <div className="flex items-center gap-1">
                <b>{l.name}</b>
                {admin && (
                  <button
                    aria-label={'Editar en carrito ' + l.name}
                    onClick={() => edit(l, l.code)}
                  >
                    <Pencil size={15} />
                  </button>
                )}
              </div>
              <small>
                {pesos(l.price)}
                {sufijoPrecio(l.unit)} · {l.code}
              </small>
              <br />
              <IndicadorStock item={l} />
            </div>
            {l.unit === 'kg' ? (
              <button
                className="weight-button"
                aria-label={'Modificar peso de ' + l.name}
                onClick={() => weigh({ item: l, replace: true })}
              >
                {cantidadVisible(l.quantity, l.unit)} <Pencil size={14} />
              </button>
            ) : (
              <div className="stepper">
                <button
                  aria-label={'Restar ' + l.name}
                  onClick={() => change(l, -1)}
                >
                  <Minus size={16} />
                </button>
                <b>{l.quantity}</b>
                <button
                  aria-label={'Sumar ' + l.name}
                  onClick={() => change(l, 1)}
                >
                  <Plus size={16} />
                </button>
              </div>
            )}
            <div>
              <b>
                {pesos(
                  sale.oferta?.filas[l.id]?.importe ??
                    importeLinea(l.price, l.quantity, l.unit),
                )}
              </b>
              {sale.oferta?.filas[l.id]?.ofertas.map((n, i) => (
                <small className="block" key={i}>
                  Oferta · {n}
                </small>
              ))}
            </div>
            <button
              aria-label={'Eliminar ' + l.name}
              onClick={() => change(l, -l.quantity)}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>
      <div className="row">
        <b>Subtotal</b>
        <strong>{pesos(subtotal)}</strong>
      </div>
    </section>
  )
}
