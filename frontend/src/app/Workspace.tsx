import { useSale } from '../modules/pos/cart/useSale'
import { Users } from '../modules/users/Users'
import { Inventory } from '../modules/inventory/Inventory'
import { SalesWorkspace } from '../modules/pos/SalesWorkspace'
import { useState } from 'react'
import {
  Menu,
  Store,
  Contact,
  Settings2,
  LogOut,
  PanelLeft,
} from 'lucide-react'
import { modules, keys } from './navigation'
import type { SessionView } from './useSession'
import type { Business } from '../modules/business/model'
import { Settings } from '../modules/business/Settings'
import { Cash } from '../modules/cash/Register'
import { useRegister } from '../modules/cash/model'
import { Reports } from '../modules/cash/Reports'
import { Customers } from '../modules/customers/Customers'
import { dateCL } from '../shared/commerce'
import { Submit } from '../shared/ui/Submit'

export function Workspace({
  session,
  business: b,
}: {
  session: SessionView
  business: Business
}) {
  const {
    state,
    route: requested,
    draft,
    set,
    errors,
    clear,
    submit,
    message,
    busy,
    logout,
  } = session
  const [compact, toggle] = useState(false)
  const reg = useRegister(requested)
  const shift = reg.shift
  const sale = useSale(shift?.active ? shift.id : null)
  const pendingSales = sale.tabs.filter((t) => t.cart.length).length
  if (!state) return null
  const admin = state.role === 'admin'
  const available = keys.filter(
    (k) =>
      (b.modules.includes(k) ||
        (k === 'caja' && b.modules.includes('ventas'))) &&
      (admin || ['ventas', 'inventario', 'caja'].includes(k)),
  )
  const route =
    requested === 'inicio'
      ? available[0] || (admin ? 'configuracion' : 'ninguno')
      : requested
  const current = available.find((k) => k === route)
  const links = [
    ...available.map((k) => [k, ...modules[k]] as const),
    ...(available.includes('ventas')
      ? [['clientes', 'Clientes y fiados', Contact] as const]
      : []),
    ...(admin ? [['configuracion', 'Configuración', Settings2] as const] : []),
  ]
  const title = links.find((l) => l[0] === route)?.[1]
  return (
    <div className={'flex min-h-screen ' + (compact ? 'compact' : '')}>
      <aside>
        <div className="identity">
          {b.logo ? <img src={b.logo} alt="Logo" /> : <Store />}
          <span>{b.name}</span>
        </div>
        <nav>
          {links.map(([id, label, Icon]) => (
            <a
              key={id}
              title={label}
              aria-label={label}
              aria-current={route === id ? 'page' : undefined}
              href={'#' + id}
              onClick={() => set(b)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <button
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          onClick={() => {
            if (
              !pendingSales ||
              confirm('Hay carritos pendientes. ¿Descartarlos y cerrar sesión?')
            )
              logout()
          }}
        >
          <LogOut size={19} />
          <span>Cerrar sesión</span>
        </button>
      </aside>
      <div className="flex-1 min-w-0">
        <header>
          <button aria-label="Alternar menú" onClick={() => toggle(!compact)}>
            <Menu />
          </button>
          <b className="truncate">
            {state.demo ? 'DEMOSTRACIÓN · ' : ''}
            {b.name}
          </b>
          {shift && available.includes('caja') && (
            <a
              className={'shift-badge ' + (shift.active ? 'opened' : '')}
              href="#caja"
            >
              {shift.active
                ? 'Caja abierta · ' + dateCL(shift.opened).split(',').pop()
                : 'Caja cerrada'}
            </a>
          )}
          <small className="ml-auto shrink-0">
            {state.username} · {admin ? 'Administrador' : 'Empleado'}
          </small>
        </header>
        <main>
          <small>{state.date?.split('-').reverse().join('/')} · Chile</small>
          <h1>{title || 'Ruta no disponible'}</h1>
          {reg.error && (
            <p role="alert">
              {reg.error}{' '}
              <button onClick={() => location.reload()}>Actualizar</button>
            </p>
          )}
          {shift?.active && shift.previous_day && (
            <p className="notice">
              Estás continuando la jornada del {shift.day}. Puedes cerrarla
              desde Caja.
            </p>
          )}
          {current === 'caja' ? (
            <Cash reg={reg} admin={admin} pendingSales={pendingSales} />
          ) : route === 'clientes' && available.includes('ventas') ? (
            <Customers reg={reg} admin={admin} />
          ) : current === 'informes' ? (
            <Reports />
          ) : (current === 'ventas' || current === 'inventario') &&
            available.includes('ventas') &&
            shift?.active &&
            shift.id ? (
            <SalesWorkspace
              sale={sale}
              key={shift.id}
              admin={admin}
              shift={shift.id}
              inventory={current === 'inventario'}
            />
          ) : current === 'ventas' ? (
            <Cash admin={admin} reg={reg} pos />
          ) : current === 'inventario' ? (
            <Inventory admin={admin} />
          ) : current === 'usuarios' && admin ? (
            <Users />
          ) : route === 'configuracion' && admin ? (
            <section>
              <form noValidate onInput={clear} onSubmit={submit}>
                <Settings errors={errors} value={draft} set={set} />
                <Submit busy={busy} label="Guardar cambios" />
              </form>
            </section>
          ) : (
            <section>
              <PanelLeft />
              <h2>
                {current
                  ? 'Módulo en preparación'
                  : 'Módulo no disponible para tu cuenta'}
              </h2>
              <a href="#inicio">Volver al inicio</a>
            </section>
          )}
          {message && <p role="alert">{message}</p>}
        </main>
      </div>
    </div>
  )
}
