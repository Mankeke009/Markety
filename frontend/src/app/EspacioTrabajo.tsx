import { PanelMovil } from '../modulos/movil/PanelMovil'
import { Precios } from '../modulos/precios/Calculadora'
import {
  ModoAdministrador,
  CambiarClave,
} from '../modulos/acceso/Administrador'
import { useVenta } from '../modulos/pos/carrito/usarVenta'
import { Proveedores } from '../modulos/proveedores/Proveedores'
import { Aviso } from '../modulos/proveedores/Aviso'
import { EntregasCaja } from '../modulos/proveedores/EntregasCaja'
import { Usuarios } from '../modulos/usuarios/Usuarios'
import { Inventario } from '../modulos/inventario/Inventario'
import { AreaVentas } from '../modulos/pos/AreaVentas'
import { useState } from 'react'
import { Menu, Store, Contact, Settings2, PanelLeft } from 'lucide-react'
import { modules, keys } from './navegacion'
import type { SessionView } from './usarSesion'
import type { Business } from '../modulos/configuracion/modelo'
import { Configuracion } from '../modulos/configuracion/Configuracion'
import { Caja } from '../modulos/caja/Caja'
import { useCaja } from '../modulos/caja/modelo'
import { Informes } from '../modulos/informes/Informes'
import { Clientes } from '../modulos/clientes/Clientes'
import { fechaChile } from '../compartido/comercio'
import { Guardar } from '../compartido/controles/Guardar'

export function EspacioTrabajo({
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
  } = session
  const [menu, setMenu] = useState(
    () => localStorage.getItem('markety.menu') || 'expanded',
  )
  const compact = menu === 'compact'
  const action =
    menu === 'hidden'
      ? 'Mostrar barra lateral'
      : compact
        ? 'Ocultar barra lateral'
        : 'Mostrar solo iconos'
  function toggle() {
    const next = menu === 'hidden' ? 'expanded' : compact ? 'hidden' : 'compact'
    localStorage.setItem('markety.menu', next)
    setMenu(next)
  }
  const reg = useCaja(requested)
  const shift = reg.shift
  const sale = useVenta(shift?.active ? shift.id : null)
  const pendingSales = sale.tabs.filter((t) => t.cart.length).length
  if (!state) return null
  const admin = state.role === 'admin'
  const available = keys.filter(
    (k) =>
      (b.modules.includes(k) ||
        (k === 'caja' && b.modules.includes('ventas'))) &&
      (admin || ['ventas', 'inventario', 'caja', 'proveedores'].includes(k)),
  )
  const route =
    requested === 'inicio'
      ? available[0] || (admin ? 'configuracion' : 'ninguno')
      : requested
  const current = available.find((k) => k === route)
  const links = [
    ...available
      .filter((k) => ['ventas', 'inventario', 'caja'].includes(k))
      .map((k) => [k, ...modules[k]] as const),
    ...(available.includes('ventas')
      ? [['clientes', 'Clientes y fiados', Contact] as const]
      : []),
    ...available
      .filter((k) => !['ventas', 'inventario', 'caja'].includes(k))
      .map((k) => [k, ...modules[k]] as const),
    ...(admin ? [['configuracion', 'Configuración', Settings2] as const] : []),
  ]
  const title = links.find((l) => l[0] === route)?.[1]
  return (
    <div className={'flex min-h-screen ' + (compact ? 'compact' : '')}>
      <aside className={menu === 'hidden' ? 'sidebar-hidden' : ''}>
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
      </aside>
      <div className="flex-1 min-w-0">
        <header>
          <button aria-label="Alternar menú" title={action} onClick={toggle}>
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
                ? 'Caja abierta · ' + fechaChile(shift.opened).split(',').pop()
                : 'Caja cerrada'}
            </a>
          )}
          <ModoAdministrador session={session} />
        </header>
        <main key={state.role}>
          <small>{state.date?.split('-').reverse().join('/')} · Chile</small>
          <h1>{title || 'Ruta no disponible'}</h1>
          {admin &&
            current === 'ventas' &&
            available.includes('proveedores') &&
            b.avisos && <Aviso key={shift?.id} />}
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
            <Caja reg={reg} admin={admin} pendingSales={pendingSales} />
          ) : route === 'clientes' && available.includes('ventas') ? (
            <Clientes reg={reg} admin={admin} />
          ) : current === 'informes' ? (
            <Informes />
          ) : (current === 'ventas' || current === 'inventario') &&
            available.includes('ventas') &&
            shift?.active &&
            shift.id ? (
            <AreaVentas
              sale={sale}
              key={shift.id}
              admin={admin}
              shift={shift.id}
              inventory={current === 'inventario'}
            />
          ) : current === 'ventas' ? (
            <Caja admin={admin} reg={reg} pos />
          ) : current === 'inventario' ? (
            <Inventario admin={admin} />
          ) : current === 'proveedores' && !admin ? (
            <EntregasCaja />
          ) : current === 'proveedores' && admin ? (
            <Proveedores
              reg={reg}
              inventario={available.includes('inventario')}
              caja={b.modules.includes('caja')}
            />
          ) : current === 'usuarios' && admin ? (
            <Usuarios />
          ) : route === 'configuracion' && admin ? (
            <section>
              <form noValidate onInput={clear} onSubmit={submit}>
                <Configuracion errors={errors} value={draft} set={set} />
                <Guardar busy={busy} label="Guardar cambios" />
              </form>
              <PanelMovil proveedores={b.modules.includes('proveedores')} />
              <Precios />
              <CambiarClave session={session} />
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
