import type { Product } from '../../../compartido/comercio'
import { cantidadVisible } from '../../../compartido/unidades'
export function IndicadorStock({ item: p }: { item: Product }) {
  if (p.untracked) return <span>Sin control de stock</span>
  return (
    <span
      className={
        'stock ' + (!p.stock ? 'none' : p.stock <= p.minimum ? 'low' : '')
      }
    >
      {!p.stock ? 'Agotado' : cantidadVisible(p.stock, p.unit) + ' en stock'}
    </span>
  )
}
