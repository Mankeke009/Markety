import { SaleTabs } from './cart/SaleTabs'
import { Inventory } from '../inventory/Inventory'
import { Pos } from './Pos'
import type { SaleDraft } from './cart/useSale'

export function SalesWorkspace({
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
    <Inventory admin={admin} sale={sale} />
  ) : (
    <>
      <SaleTabs sale={sale} />
      <Pos key={sale.id} admin={admin} shift={shift} sale={sale} />
    </>
  )
}
