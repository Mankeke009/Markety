import type { Unit } from './unidades'
import { useEffect, useState } from 'react'
import { api } from './api'

export type Product = {
  pricing?: import('../modulos/precios/Calculadora').Objetivo | null
  oferta?: boolean
  unit: Unit
  id: number
  name: string
  category: string | null
  code: string
  price: number
  untracked?: boolean
  stock: number
  cost?: number | null
  minimum: number
  maximum: number
  expires?: string | null
}
export const pesos = (n: number) => '$' + n.toLocaleString('es-CL')
export const fechaChile = (date: string) =>
  new Date(date).toLocaleString('es-CL', { timeZone: 'America/Santiago' })
export const coincide = (p: Product, q: string) =>
  [p.name, p.code, p.category || 'Sin categoría'].some((v) =>
    v.toLowerCase().includes(q.trim().toLowerCase()),
  )

export function useLista<T>(path: string) {
  const [items, set] = useState<T[]>([])
  const [error, fail] = useState('')
  async function refresh() {
    try {
      const rows = await api<T[]>(path)
      set(rows)
      fail('')
      return rows
    } catch (e) {
      fail((e as Error).message)
    }
  }
  useEffect(() => {
    void refresh()
  }, [path])
  return { items, refresh, error }
}
