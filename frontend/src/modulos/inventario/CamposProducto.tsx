import { useState } from 'react'
import type { Product } from '../../compartido/comercio'
import {
  cantidadVisible,
  cantidadStock,
  type Unit,
} from '../../compartido/unidades'

export function datosProducto(form: FormData, adjust: boolean, item?: Product) {
  const unit = (form.get('unit') as Unit) ?? item?.unit ?? 'unit'
  if (adjust)
    return {
      delta: cantidadStock(form.get('delta'), unit),
      reason: form.get('reason'),
    }

  const cambio =
    item && (unit !== item.unit || (unit === 'kg' && form.has('switch_stock')))
  const stock = form.get(item ? 'new_stock' : 'stock')
  const untracked =
    unit === 'kg' &&
    (item && !cambio ? !!item.untracked : stock === '' || stock === null)
  return {
    code: form.get('code'),
    name: form.get('name'),
    category: String(form.get('category') ?? '')
      .trim()
      .replace(/\s+/g, ' '),
    price: Number(form.get('price')),
    cost: form.get('cost') === '' ? null : Number(form.get('cost')),

    unit,
    untracked,
    ...(!item
      ? { stock: untracked ? 0 : cantidadStock(stock, unit) }
      : cambio
        ? {
            previous_stock: item.stock,
            new_stock: untracked ? 0 : cantidadStock(stock, unit),
          }
        : {}),
  }
}

export function CamposProducto({
  item,
  products,
  code = '',
  adjust,
}: {
  products: Product[]
  item?: Product
  code?: string
  adjust: boolean
}) {
  const [unit, choose] = useState<Unit>(item?.unit ?? 'unit')
  const [tipo, cambiarTipo] = useState(item?.category ?? '')
  const tipos = [
    ...new Set(products.map((p) => p.category).filter((t): t is string => !!t)),
  ].sort()
  const [cambiarControl, control] = useState(false)
  const kg = unit === 'kg'
  const factor = kg ? 1000 : 1
  const label = kg ? ' (kg)' : ''
  const quantity = {
    type: 'number',
    required: true,
    step: 1 / factor,
    max: 9999999 / factor,
  }
  if (adjust)
    return (
      <>
        <label>
          {kg ? 'Kilos' : 'Unidades'} (+ entrada, − salida)
          <input
            {...quantity}
            min={-quantity.max}
            name="delta"
            placeholder={kg ? 'Ej. 0,500' : 'Ej. 3'}
          />
        </label>
        <label>
          Motivo
          <input required minLength={3} maxLength={150} name="reason" />
        </label>
      </>
    )
  return (
    <>
      <label>
        Código de barras o SKU
        <input
          required
          name="code"
          maxLength={64}
          defaultValue={item?.code ?? code}
        />
      </label>
      <label>
        Nombre del producto
        <input
          required
          name="name"
          minLength={2}
          maxLength={100}
          defaultValue={item?.name}
        />
      </label>
      <label>
        Tipo de producto (opcional)
        <input
          name="category"
          maxLength={50}
          placeholder="Ej. Bebidas"
          value={tipo}
          onChange={(e) => cambiarTipo(e.target.value)}
        />
      </label>
      {tipos.length > 0 && (
        <label>
          Elegir un tipo existente
          <select
            value={tipos.includes(tipo) ? tipo : ''}
            onChange={(e) => cambiarTipo(e.target.value)}
          >
            <option value="">Sin tipo o personalizado</option>
            {tipos.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Unidad de venta
        <select
          name="unit"

          value={unit}
          onChange={(e) => {
            choose(e.target.value as Unit)
            control(false)
          }}
        >
          <option value="unit">Por unidad</option>
          <option value="kg">Por kilo (kg)</option>
        </select>
      </label>
      {item && item.unit === unit && kg && (
        <label>
          <input
            type="checkbox"
            name="switch_stock"
            checked={cambiarControl}
            onChange={(e) => control(e.target.checked)}
          />
          {item.untracked
            ? 'Activar control de stock'
            : 'Dejar de controlar stock y retirar el saldo actual'}
        </label>
      )}
      {item && (item.unit !== unit || (cambiarControl && item.untracked)) && (
        <label>
          Stock {kg ? '(kg)' : '(unidades)'}
          <small>
            {item.untracked
              ? 'Sin control de stock.'
              : 'Actual: ' + cantidadVisible(item.stock, item.unit) + '.'}{' '}
            Revisa los precios antes de guardar.
          </small>
          <input
            {...quantity}
            min={0}
            required={!kg || cambiarControl}
            name="new_stock"
          />
        </label>
      )}
      {kg && (
        <small>
          {(!item || item.unit !== unit) &&
            'Stock opcional. Déjalo vacío para vender sin controlar existencias. '}
          Usa precios por kilo y hasta tres decimales de stock. Por ejemplo,
          0,750 kg son 750 g.
        </small>
      )}
      <label>
        Precio de venta {kg ? 'por kilo ' : ''}(CLP)
        <input
          name="price"
          type="number"
          required
          min="1"
          max={999999999}
          defaultValue={item?.price}
        />
      </label>
      <label>
        Precio de compra {kg ? 'por kilo ' : ''}(opcional)
        <input
          name="cost"
          type="number"
          min="0"
          max={999999999}
          defaultValue={item?.cost ?? ''}
        />
      </label>

      {!item && (
        <label>
          Stock inicial{label}
          <input
            {...quantity}
            key={unit}
            min="0"
            name="stock"
            required={!kg}
            defaultValue={kg ? '' : 0}
          />
        </label>
      )}
    </>
  )
}
