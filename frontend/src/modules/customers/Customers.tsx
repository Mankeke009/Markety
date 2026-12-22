import { useState } from 'react'
import { api } from '../../shared/api'
import { money, dateCL, useList } from '../../shared/commerce'
import type { Register } from '../cash/model'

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
  const { items, error } = useList<Entry>('customers/' + id + '/history')
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {items.map((e) => (
        <div className="row" key={e.id}>
          <div>
            {e.kind} {e.sale ? '#' + e.sale : e.method} · {money(e.amount)}
            <br />
            <small>
              {dateCL(e.created)} · {e.actor}
            </small>
          </div>
          <b>Saldo {money(e.balance)}</b>
        </div>
      ))}
    </>
  )
}
export function Customers({ reg, admin }: { reg: Register; admin: boolean }) {
  const { items, error, refresh } = useList<Client>('customers')
  const [id, select] = useState<number>()
  const [q, search] = useState('')
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  const client = items.find((c) => c.id === id)
  async function change(path: string, values: object) {
    wait(true)
    say('')
    try {
      await api(path, values)
      await refresh()
      select(undefined)
      say('Datos guardados.')
    } catch (e) {
      say((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <fieldset disabled={reg.busy || busy} className="commerce split">
      <section>
        <h2>Por cobrar · {money(items.reduce((n, c) => n + c.balance, 0))}</h2>
        <label>
          Buscar cliente
          <input
            type="search"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {admin && (
          <button
            onClick={() => {
              select(undefined)
              say('')
            }}
          >
            Nuevo cliente
          </button>
        )}
        {items
          .filter((c) => c.name.toLowerCase().includes(q.toLowerCase()))
          .map((c) => (
            <button
              className="row w-full"
              key={c.id}
              onClick={() => {
                select(c.id)
                say('')
              }}
            >
              <span>
                {c.name} {!c.enabled && '· Bloqueado'}
              </span>
              <b>{money(c.balance)}</b>
            </button>
          ))}
        {(message || error) && <p role="alert">{message || error}</p>}
      </section>
      {client ? (
        <section key={client.id}>
          <h2>{client.name}</h2>
          <p>
            {client.phone} · Pago el día {client.due}
          </p>
          <p>
            Deuda {money(client.balance)} · Límite {money(client.ceiling)}
          </p>
          {admin && (
            <button onClick={() => change('customers/' + id + '/toggle', {})}>
              {client.enabled ? 'Bloquear fiados' : 'Habilitar fiados'}
            </button>
          )}
          {reg.shift?.active && client.balance > 0 ? (
            <form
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
                  await refresh()
                  say('Abono registrado.')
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
            !reg.shift?.active && <p>Abre caja para registrar abonos.</p>
          )}
          <h2 className="mt-4">Movimientos</h2>
          <History key={reg.shift?.version} id={client.id} />
        </section>
      ) : admin ? (
        <section>
          <h2>Registrar cliente</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              void change('customers', {
                name: f.get('name'),
                phone: f.get('phone'),
                ceiling: Number(f.get('ceiling')),
                due: Number(f.get('due')),
              })
            }}
          >
            <label>
              Nombre y apellido
              <input required name="name" minLength={2} maxLength={80} />
            </label>
            <label>
              Teléfono
              <input name="phone" maxLength={25} />
            </label>
            <label>
              Límite de crédito
              <input required type="number" min="0" name="ceiling" />
            </label>
            <label>
              Día habitual de pago
              <input
                required
                type="number"
                min="1"
                max="31"
                name="due"
                defaultValue={30}
              />
            </label>
            <button className="primary">Guardar cliente</button>
          </form>
        </section>
      ) : (
        <section>Selecciona un cliente para consultar o abonar.</section>
      )}
    </fieldset>
  )
}
