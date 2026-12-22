import { useState } from 'react'
import { lineAmount } from '../../shared/units'
import { useList, type Product } from '../../shared/commerce'
import { Cart } from './cart/Cart'
import { Payment } from './checkout/Payment'
import { QuickEdit } from './catalog/QuickEdit'
import { Receipt, History, type Sale } from './receipts/Receipt'
import type { SaleDraft } from './cart/useSale'

export function Pos({
  admin,
  shift,
  sale,
}: {
  admin: boolean
  shift: number
  sale: SaleDraft
}) {
  const { items, refresh, error } = useList<Product>('products?pos=true')
  const [message, say] = useState('')
  const [receipt, show] = useState<Sale>()
  const [history, list] = useState(false)
  const [editor, edit] = useState<{ item?: Product; code: string }>()
  const subtotal = sale.cart.reduce(
    (sum, l) => sum + lineAmount(l.price, l.quantity, l.unit),
    0,
  )
  async function refreshStock() {
    const latest = await refresh()
    if (latest) sale.sync(latest)
  }
  if (editor)
    return (
      <QuickEdit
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
      <Receipt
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
  if (history) return <History open={show} back={() => list(false)} />
  return (
    <fieldset className="commerce split pos" disabled={sale.busy}>
      <Cart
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
      <Payment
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
