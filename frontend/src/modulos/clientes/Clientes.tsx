import { useState, useRef, useEffect } from 'react'
import {
  Users,
  Wallet,
  LockKeyhole,
  Search,
  UserPlus,
  ChevronRight,
  X,
} from 'lucide-react'
import { RegistroCliente } from './RegistroCliente'
import { api } from '../../compartido/api'
import { pesos, fechaChile, useLista } from '../../compartido/comercio'
import type { Register } from '../caja/modelo'

export type Client = {
  id: number
  name: string
  phone: string
  ceiling: number
  balance: number
  enabled: boolean
  due: number
}
type Entry = {
  id: number
  kind: string
  actor: string
  amount: number
  created: string
  balance: number
  sale?: number
  method?: string
}
function History({ id }: { id: number }) {
  const { items, error } = useLista<Entry>('customers/' + id + '/history')
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {!error && !items.length && <small>Sin movimientos registrados.</small>}
      {items.map((e) => (
        <div className="row" key={e.id}>
          <div>
            {e.kind} {e.sale ? '#' + e.sale : e.method} · {pesos(e.amount)}
            <br />
            <small>
              {fechaChile(e.created)} · {e.actor}
            </small>
          </div>
          <b>Saldo {pesos(e.balance)}</b>
        </div>
      ))}
    </>
  )
}
export function Clientes({ reg, admin }: { reg: Register; admin: boolean }) {
  const { items, error, refresh } = useLista<Client>('customers')
  const [id, select] = useState<number | 'new'>()
  const [q, search] = useState('')
  const [filter, filterBy] = useState(0)
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const client = items.find((c) => c.id === id)
  const locked = busy || reg.busy
  useEffect(() => {
    if (id !== undefined) dialog.current?.showModal()
    else dialog.current?.close()
  }, [id])
  function open(value: typeof id) {
    say('')
    select(value)
  }
  async function change(path: string, values: object) {
    if (locked) return
    wait(true)
    say('')
    try {
      await api(path, values)
      await refresh()
      if (path === 'customers') {
        search('')
        filterBy(0)
      }
      select(undefined)
      say(
        path === 'customers'
          ? 'Cliente registrado.'
          : 'Estado del fiado actualizado.',
      )
    } catch (e) {
      say((e as Error).message)
    } finally {
      wait(false)
    }
  }
  const debtors = items.filter((c) => c.balance > 0)
  const blocked = items.filter((c) => !c.enabled)
  const groups = [items, debtors, blocked]
  const cards = [
    { title: 'Todos los clientes', value: items.length, Icon: Users },
    {
      title: 'Por cobrar',
      value: pesos(debtors.reduce((n, c) => n + c.balance, 0)),
      Icon: Wallet,
    },
    { title: 'Fiado bloqueado', value: blocked.length, Icon: LockKeyhole },
  ]
  const normalize = (v: string) =>
    v
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  const term = normalize(q.trim())
  const digits = term.replace(/\D/g, '')
  const rows = groups[filter].filter(
    (c) =>
      normalize(c.name).includes(term) ||
      (digits && c.phone.replace(/\D/g, '').includes(digits)),
  )
  return (
    <div className="client-page">
      <div className="client-stats">
        {cards.map(({ title, value, Icon }, i) => (
          <button
            key={title}
            aria-pressed={filter === i}
            onClick={() => filterBy(i)}
          >
            <Icon size={21} />
            <span>{title}</span>
            <b>{value}</b>
          </button>
        ))}
      </div>
      <section className="client-directory">
        <div className="client-tools">
          <label>
            <Search size={18} />
            <input
              type="search"
              aria-label="Buscar cliente"
              placeholder="Buscar por nombre o teléfono"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {admin && (
            <button className="primary" onClick={() => open('new')}>
              <UserPlus size={18} />
              Nuevo cliente
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        {id === undefined && message && <p role="status">{message}</p>}
        <div className="client-scroll">
          <table aria-label="Lista de clientes">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Día de pago</th>
                <th>Límite de crédito</th>
                <th>Por cobrar</th>
                <th>Estado</th>
                <th>Ficha</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} onClick={() => open(c.id)}>
                  <td>
                    <div className="client-name">
                      <span aria-hidden="true">
                        {c.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((w) => w[0])
                          .join('')
                          .toUpperCase()}
                      </span>
                      <div>
                        <b>{c.name}</b>
                        <small>{c.phone || 'Sin teléfono'}</small>
                      </div>
                    </div>
                  </td>
                  <td>Día {c.due}</td>
                  <td>{pesos(c.ceiling)}</td>
                  <td>
                    <b>{pesos(c.balance)}</b>
                  </td>
                  <td>
                    <span
                      className={
                        'client-state ' +
                        (!c.enabled
                          ? 'blocked'
                          : c.balance
                            ? 'pending'
                            : 'clear')
                      }
                    >
                      {!c.enabled
                        ? 'Bloqueado'
                        : c.balance
                          ? 'Con deuda'
                          : 'Al día'}
                    </span>
                  </td>
                  <td>
                    <button
                      aria-label={'Ver ficha de ' + c.name}
                      title="Ver ficha y abonar"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && !error && (
          <p className="client-empty">
            {!items.length
              ? 'Todavía no hay clientes registrados.'
              : 'No hay clientes que coincidan con tu búsqueda o filtro.'}
          </p>
        )}
        <footer>
          {rows.length} de {items.length} clientes · {debtors.length} con deuda
        </footer>
      </section>
      <dialog
        ref={dialog}
        className="client-dialog"
        aria-labelledby="client-title"
        onCancel={(e) => {
          e.preventDefault()
          if (!locked) open(undefined)
        }}
      >
        <div className="client-head">
          <h2 id="client-title">{client?.name || 'Nuevo cliente'}</h2>
          <button
            disabled={locked}
            aria-label="Cerrar ficha"
            onClick={() => open(undefined)}
          >
            <X size={19} />
          </button>
        </div>
        <fieldset disabled={locked} className="commerce">
          {id === 'new' && admin ? (
            <RegistroCliente
              cancel={() => open(undefined)}
              save={(values) => change('customers', values)}
            />
          ) : client ? (
            <div className="client-account" key={client.id}>
              <p>
                {client.phone || 'Sin teléfono'} · Pago el día {client.due}
              </p>
              <p>
                Deuda {pesos(client.balance)} · Límite {pesos(client.ceiling)}
              </p>
              {admin && (
                <button
                  onClick={() => change('customers/' + id + '/toggle', {})}
                >
                  {client.enabled ? 'Bloquear fiados' : 'Habilitar fiados'}
                </button>
              )}
              {reg.shift?.active && client.balance > 0 ? (
                <form
                  key={client.balance}
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const form = e.currentTarget
                    const f = new FormData(form)
                    if (
                      await reg.act('customers/' + id + '/collect', {
                        ...reg.check,
                        amount: Number(f.get('amount')),
                        method: f.get('method'),
                      })
                    ) {
                      form.reset()
                      if (await refresh()) say('Abono registrado.')
                    }
                  }}
                >
                  <label>
                    Abono
                    <input
                      type="number"
                      min="1"
                      max={client.balance}
                      required
                      name="amount"
                      defaultValue={client.balance}
                    />
                  </label>
                  <label>
                    Medio de pago
                    <select name="method">
                      <option>Efectivo</option>
                      <option>Tarjeta</option>
                      <option>Transferencia</option>
                    </select>
                  </label>
                  <button className="primary">Registrar abono</button>
                </form>
              ) : (
                client.balance > 0 &&
                !reg.shift?.active && <p>Abre caja para registrar abonos.</p>
              )}
              <h2 className="mt-4">Movimientos</h2>
              <History key={reg.shift?.version} id={client.id} />

              {reg.error && <p role="alert">{reg.error}</p>}
            </div>
          ) : null}
          {id !== undefined && (message || error) && (
            <p role="alert">{message || error}</p>
          )}
        </fieldset>
      </dialog>
    </div>
  )
}
