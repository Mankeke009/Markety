import type { Product } from '../../../shared/commerce'
import { quantityLabel } from '../../../shared/units'
export function Badge({ item: p }: { item: Product }) {
  return (
    <span
      className={
        'stock ' + (!p.stock ? 'none' : p.stock <= p.minimum ? 'low' : '')
      }
    >
      {!p.stock ? 'Agotado' : quantityLabel(p.stock, p.unit) + ' en stock'}
    </span>
  )
}
