import { useEffect, useRef, useState } from 'react'
import { api } from '../../../compartido/api'
type Cotizacion = {
  ahorro: number
  filas: Record<number, { importe: number; ofertas: string[] }>
}
import type { Product } from '../../../compartido/comercio'

type Row = Product & { quantity: number }
function empty(id: number) {
  return {
    id,
    cart: [] as Row[],
    oferta: undefined as Cotizacion | undefined,
    note: '',
    method: 'Efectivo',
    discount: '',
    cash: '',
    client: '',
    parts: {} as Record<string, number>,
    pending: { current: { body: '', token: '' } },
  }
}
type Draft = ReturnType<typeof empty>

export function useVenta(shift: number | null) {
  const [owner, bind] = useState(shift)
  const [tabs, save] = useState(() => [empty(1)])
  const [active, select] = useState(1)
  const next = useRef(2)
  const [busy, wait] = useState(false)
  const hasItems = tabs.some((tab) => tab.cart.length > 0)
  useEffect(() => {
    if (!hasItems) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasItems])
  if (owner !== shift) {
    bind(shift)
    save([empty(1)])
    select(1)
    next.current = 2
  }
  const current = tabs.find((t) => t.id === active)!
  function patch(update: (d: Draft) => Partial<Draft>) {
    save((old) =>
      old.map((d) => (d.id === active ? { ...d, ...update(d) } : d)),
    )
  }
  const [fallo, avisar] = useState('')
  const [intento, reintentar] = useState(0)
  const carrito = current.cart
  useEffect(() => {
    let valido = true
    avisar('')
    if (!carrito.length || current.oferta) return
    const lines = carrito.map(({ id, price, unit, quantity }) => ({
      id,
      price,
      unit,
      quantity,
    }))
    api<Cotizacion>('cotizar', { lines })
      .then((oferta) => {
        if (valido) patch((d) => (d.cart === carrito ? { oferta } : {}))
      })
      .catch((e) => {
        if (valido) avisar(e.message)
      })
    return () => {
      valido = false
    }
  }, [carrito, intento, current.oferta])
  function update(item: Product, delta: number) {
    const row = current.cart.find((l) => l.id === item.id)
    const quantity = (row?.quantity ?? 0) + delta
    if (
      delta > 0 &&
      ((!item.untracked && quantity > item.stock) || quantity > 99999)
    )
      return 'Stock insuficiente para ' + item.name
    patch((d) => {
      const cart = row
        ? d.cart
            .map((l) => (l.id === item.id ? { ...item, quantity } : l))
            .filter((l) => l.quantity > 0)
        : [...d.cart, { ...item, quantity }]
      return cart.length ? { cart, oferta: undefined } : empty(active)
    })
    return ''
  }
  function sync(items: Product[]) {
    const catalog = new Map(items.map((p) => [p.id, p]))
    save((old) =>
      old.map((d) => ({
        ...d,
        oferta: undefined,
        cart: d.cart.map((l) => ({ ...l, ...catalog.get(l.id) })),
      })),
    )
  }
  function create() {
    const id = next.current++
    save((old) => [...old, empty(id)])
    select(id)
  }
  function close() {
    if (
      current.cart.length &&
      !confirm('¿Descartar la venta ' + active + ' sin cobrar?')
    )
      return
    const others = tabs.filter((t) => t.id !== active)
    if (!others.length) return
    save(others)
    select(others[0].id)
  }
  return {
    ...current,
    fallo,
    reintentar: () => reintentar((n) => n + 1),
    tabs,
    select,
    create,
    close,
    update,
    sync,
    busy,
    wait,
    clear: () => patch(() => empty(active)),
    setNote: (note: string) => patch(() => ({ note })),
    pay: (method: string) => patch(() => ({ method })),
    receive: (cash: string) => patch(() => ({ cash })),
    reduce: (discount: string) => patch(() => ({ discount })),
    choose: (client: string) => patch(() => ({ client })),
    divide: (parts: Record<string, number>) => patch(() => ({ parts })),
  }
}
export type SaleDraft = ReturnType<typeof useVenta>
