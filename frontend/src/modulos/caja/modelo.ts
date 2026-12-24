import { useState, useEffect } from 'react'
import { api } from '../../compartido/api'

export type CategorySales = {
  name: string
  amount: number
  units: number
  grams: number
}

export type TimeSales = {
  day: number
  hour: number
  count: number
  amount: number
}

export type Summary = {
  times?: TimeSales[]
  categories?: CategorySales[]
  own_only?: boolean
  total: number
  count: number
  payments: Record<string, number>
  expenses: number
  deposits: number
  withdrawals: number
  collections: number
  cash_collections: number
  expected: number | null
  missing?: number
  cost?: number | null
  profit?: number | null
  sellers?: Record<string, number>
  top?: [string, number, ('kg' | 'unit')?][]
  tickets?:
    | {
        id: number
        created: string
        cashier: string
        total: number
        payments: Record<string, number>
      }[]
    | null
}
export type Close = {
  opening: number | null
  report: Summary
  counted: number
  difference: number | null
  reserve: number | null
  notes: string
}
export type Shift = {
  id: number | null
  active: boolean
  version: number
  opening: number | null
  opened: string
  day: string
  actor: string
  previous_day: boolean
  closed?: string
  reserve?: number | null
  report?: Summary
  close?: Close
}

export function useCaja(route: string) {
  const [shift, set] = useState<Shift>()
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  useEffect(() => {
    let stale = false
    fail('')
    api<Shift>('register' + (route === 'caja' ? '?detail=true' : ''))
      .then((data) => {
        if (!stale) set(data)
      })
      .catch((e) => {
        if (!stale) fail(e.message)
      })
    return () => {
      stale = true
    }
  }, [route])
  async function act(path: string, values: object) {
    wait(true)
    fail('')
    try {
      const data = await api<Shift>(path, values)
      set(data)
      return true
    } catch (e) {
      fail((e as Error).message)
      return false
    } finally {
      wait(false)
    }
  }
  return {
    shift,
    act,
    busy,
    error,
    check: { shift_id: shift?.id, version: shift?.version },
  }
}
export type Register = ReturnType<typeof useCaja>
