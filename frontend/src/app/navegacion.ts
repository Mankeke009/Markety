import {
  ShoppingBasket,
  Package,
  Banknote,
  Truck,
  ChartColumn,
  Users,
} from 'lucide-react'
export const modules = {
  ventas: ['Punto de venta', ShoppingBasket],
  inventario: ['Inventario', Package],
  caja: ['Caja', Banknote],
  informes: ['Informes', ChartColumn],
  usuarios: ['Usuarios', Users],
  proveedores: ['Proveedores', Truck],
} as const
export const keys = Object.keys(modules) as (keyof typeof modules)[]
