import { useEffect, useRef, useState } from 'react'
import { pesos, type Product } from '../../../compartido/comercio'
import {
  cantidadVisible,
  importeLinea,
  cantidadStock,
} from '../../../compartido/unidades'

export function Peso({
  item,
  existing,
  replace,
  apply,
  cancel,
}: {
  item: Product
  existing: number
  replace: boolean
  apply: (delta: number) => void
  cancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [value, set] = useState(
    replace ? String(existing / 1000).replace('.', ',') : '',
  )
  const [grams, mode] = useState(false)
  useEffect(() => {
    ref.current?.showModal()
    ref.current?.querySelector('input')?.select()
  }, [])
  let n = 0
  try {
    n = cantidadStock(value, grams ? 'unit' : 'kg')
  } catch {
    n = 0
  }
  const total = n + (replace ? 0 : existing)
  const amount = importeLinea(item.price, total, 'kg')
  const valid =
    n > 0 &&
    (item.untracked || total <= item.stock) &&
    total <= 99999 &&
    amount >= 1
  return (
    <dialog className="weigh" ref={ref} onCancel={cancel}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) apply(total - existing)
        }}
      >
        <h2>{item.name}</h2>
        <small>
          {pesos(item.price)} / kg ·{' '}
          {item.untracked
            ? 'Sin control de stock'
            : 'Disponible ' + cantidadVisible(item.stock, 'kg')}
        </small>
        <div className="flex gap-2">
          {['Kilogramos', 'Gramos'].map((text, i) => (
            <button
              key={text}
              type="button"
              aria-pressed={grams === !!i}
              onClick={() => {
                if (grams !== !!i) {
                  mode(!!i)
                  set(n ? String(i ? n : n / 1000).replace('.', ',') : '')
                }
                ref.current?.querySelector('input')?.select()
              }}
            >
              {text}
            </button>
          ))}
        </div>
        <label>
          {grams ? 'Peso en gramos' : 'Peso en kilos'}
          <input
            inputMode="decimal"
            autoFocus
            required
            value={value}
            placeholder={grams ? '750' : '0,750'}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        {value && !valid && (
          <p role="alert">
            {!item.untracked && total > item.stock
              ? 'Stock insuficiente.'
              : total > 99999
                ? 'Máximo por línea 99,999 kg.'
                : 'Ingresa un peso positivo en gramos enteros o kilos con hasta tres decimales y un importe de al menos $1.'}
          </p>
        )}
        <div className="row">
          Total en carrito · {cantidadVisible(total, 'kg')}
          <b>{pesos(amount)}</b>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={cancel}>
            Cancelar
          </button>
          <button className="primary" disabled={!valid}>
            {replace ? 'Actualizar peso' : 'Agregar al carrito'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
