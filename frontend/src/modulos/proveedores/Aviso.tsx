import { useEffect, useState } from 'react'
import { api } from '../../compartido/api'
import { pesos } from '../../compartido/comercio'
import { resumen, type Datos } from './modelo'
export function useAgenda() {
  const [datos, set] = useState<Datos>()
  const [error, fail] = useState('')
  async function cargar() {
    try {
      set(await api<Datos>('proveedores'))
      fail('')
    } catch (e) {
      fail((e as Error).message)
    }
  }
  useEffect(() => {
    void cargar()
  }, [])
  return { datos, error, cargar }
}
export function Aviso() {
  const { datos } = useAgenda()
  if (!datos) return null
  const r = resumen(datos)
  if (!r.hoy.length && !r.vencido) return null
  return (
    <a href="#proveedores" className="notice mb-3">
      Proveedores · Hoy {r.entregas} entregas y {pesos(r.pagar)} por pagar ·
      Vencido {pesos(r.vencido)}
    </a>
  )
}
