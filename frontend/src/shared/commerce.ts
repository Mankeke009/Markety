import type { Unit } from './units'
import { useEffect, useState } from 'react'
import { api } from './api'

export type Product = {
  unit: Unit
  id: number
  name: string
  code: string
  price: number
  stock: number
  cost?: number | null
  minimum: number
}
export const money = (n: number) => '$' + n.toLocaleString('es-CL')
export const dateCL = (date: string) =>
  new Date(date).toLocaleString('es-CL', { timeZone: 'America/Santiago' })
export const match = (p: Product, q: string) =>
  [p.name, p.code].some((v) => v.toLowerCase().includes(q.trim().toLowerCase()))

export function useList<T>(path: string) {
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
