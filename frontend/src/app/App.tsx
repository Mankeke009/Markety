import type { CSSProperties } from 'react'
import { ink } from '../modules/business/model'
import { Access } from '../modules/auth/Access'
import { Workspace } from './Workspace'
import { useSession } from './useSession'

export function App() {
  const session = useSession()
  const { state, draft, route, message, retry } = session
  const b = state?.business
  const active = route === 'configuracion' || !b ? draft : b
  const style = {
    '--brand': active.color,
    '--accent': active.accent,
    '--ink': ink(active.color),
  } as CSSProperties

  return (
    <div className={active.dark ? 'dark app' : 'app'} style={style}>
      {!state ? (
        <main>
          {message || 'Cargando…'}
          {message && <button onClick={retry}>Reintentar</button>}
        </main>
      ) : b ? (
        <Workspace session={session} business={b} />
      ) : (
        <Access session={session} />
      )}
    </div>
  )
}
