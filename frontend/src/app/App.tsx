import type { CSSProperties } from 'react'
import { colorTexto } from '../modulos/configuracion/modelo'
import { Acceso } from '../modulos/acceso/Acceso'
import { EspacioTrabajo } from './EspacioTrabajo'
import { useSesion } from './usarSesion'

export function App() {
  const session = useSesion()
  const { state, draft, route, message, retry } = session
  const b = state?.business
  const active = route === 'configuracion' || !b ? draft : b
  const style = {
    '--brand': active.color,
    '--sidebar': active.sidebar || active.color,
    '--sidebar-text': colorTexto(
      active.sidebar || active.color,
      active.sidebar_text,
    ),
    '--accent': active.accent,
    '--ink': colorTexto(active.color),
  } as CSSProperties

  return (
    <div className={active.dark ? 'dark app' : 'app'} style={style}>
      {!state ? (
        <main>
          {message || 'Cargando…'}
          {message && <button onClick={retry}>Reintentar</button>}
        </main>
      ) : b ? (
        <EspacioTrabajo session={session} business={b} />
      ) : (
        <Acceso session={session} />
      )}
    </div>
  )
}
