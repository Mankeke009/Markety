import { useState } from 'react'
import type { Product } from '../../shared/commerce'
import { stockInput, type Unit } from '../../shared/units'

export function productData(form: FormData, adjust: boolean, item?: Product) {
  const unit = item?.unit ?? (form.get('unit') as Unit)
  if (adjust)
    return {
      delta: stockInput(form.get('delta'), unit),
      reason: form.get('reason'),
    }
  return {
    code: form.get('code'),
    name: form.get('name'),
    price: Number(form.get('price')),
    cost: form.get('cost') === '' ? null : Number(form.get('cost')),
    minimum: stockInput(form.get('minimum'), unit),
    ...(!item ? { unit, stock: stockInput(form.get('stock'), unit) } : {}),
  }
}

export function ProductFields({
  item,
  code = '',
  adjust,
}: {
  item?: Product
  code?: string
  adjust: boolean
}) {
  const [unit, choose] = useState<Unit>(item?.unit ?? 'unit')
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
        Unidad de venta
        <select
          name="unit"
          disabled={!!item}
          value={unit}
          onChange={(e) => choose(e.target.value as Unit)}
        >
          <option value="unit">Por unidad</option>
          <option value="kg">Por kilo (kg)</option>
        </select>
      </label>
      {kg && (
        <small>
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
      <label>
        Stock mínimo{label}
        <input
          {...quantity}
          min="0"
          name="minimum"
          defaultValue={item ? item.minimum / factor : 3}
        />
      </label>
      {!item && (
        <label>
          Stock inicial{label}
          <input {...quantity} min="0" name="stock" defaultValue={0} />
        </label>
      )}
    </>
  )
}
