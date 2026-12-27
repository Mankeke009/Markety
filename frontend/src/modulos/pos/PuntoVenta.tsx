import { useState } from 'react'
import { importeLinea } from '../../compartido/unidades'
import { useLista, type Product } from '../../compartido/comercio'
import { Carrito } from './carrito/Carrito'
import { Cobro } from './cobro/Cobro'
import { EdicionRapida } from './catalogo/EdicionRapida'
import {
  Comprobante,
  HistorialVentas,
  type Sale,
} from './comprobantes/Comprobante'
import type { SaleDraft } from './carrito/usarVenta'

export function PuntoVenta({
  admin,
  shift,
  sale,
}: {
  admin: boolean
  shift: number
  sale: SaleDraft
}) {
  const { items, refresh, error } = useLista<Product>('products?pos=true')
  const [message, say] = useState('')
  const [receipt, show] = useState<Sale>()
  const [history, list] = useState(false)
  const [editor, edit] = useState<{ item?: Product; code: string }>()
  const subtotal =
    sale.cart.reduce(
      (sum, l) => sum + importeLinea(l.price, l.quantity, l.unit),
      0,
    ) - (sale.oferta?.ahorro ?? 0)
  async function refreshStock() {
    const latest = await refresh()
    if (latest) sale.sync(latest)
  }
  if (editor)
    return (
      <EdicionRapida
        products={items}
        item={editor.item}
        code={editor.code}
        done={async (saved) => {
          edit(undefined)
          if (saved) {
            await refreshStock()
            say('Producto actualizado. Revisa el total antes de cobrar.')
          }
        }}
      />
    )
  if (receipt)
    return (
      <Comprobante
        sale={receipt}
        admin={admin}
        close={() => {
          show(undefined)
          list(false)
        }}
        changed={(s) => {
          show(s)
          void refreshStock()
        }}
      />
    )
  if (history) return <HistorialVentas open={show} back={() => list(false)} />
  return (
    <fieldset className="commerce split pos" disabled={sale.busy}>
      <Carrito
        admin={admin}
        sale={sale}
        items={items}
        error={error}
        message={message}
        say={say}
        subtotal={subtotal}
        history={() => list(true)}
        edit={(item, code) => edit({ item, code })}
      />
      <Cobro
        sale={sale}
        admin={admin}
        shift={shift}
        subtotal={subtotal}
        report={say}
        completed={show}
        refreshStock={refreshStock}
      />
    </fieldset>
  )
}
