import { PestanasVenta } from './carrito/PestanasVenta'
import { Inventario } from '../inventario/Inventario'
import { PuntoVenta } from './PuntoVenta'
import type { SaleDraft } from './carrito/usarVenta'

export function AreaVentas({
  admin,
  shift,
  inventory,
  sale,
}: {
  admin: boolean
  shift: number
  inventory: boolean
  sale: SaleDraft
}) {
  return inventory ? (
    <Inventario admin={admin} sale={sale} />
  ) : (
    <>
      <PestanasVenta sale={sale} />
      <PuntoVenta key={sale.id} admin={admin} shift={shift} sale={sale} />
    </>
  )
}
