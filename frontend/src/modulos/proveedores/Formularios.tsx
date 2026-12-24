import type { FormEvent } from 'react'

export type Guardar = (ruta: string, datos: object) => Promise<void>
export function leer(e: FormEvent<HTMLFormElement>) {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<
    string,
    string
  >
}
