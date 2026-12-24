import { useState, useRef, type FormEvent } from 'react'
import { api } from '../../compartido/api'
import {
  fechaChile,
  pesos,
  useLista,
  type Product,
} from '../../compartido/comercio'
import {
  cantidadStock,
  cantidadVisible,
  type Unit,
} from '../../compartido/unidades'

type Line = {
  id: number
  name: string
  unit: Unit
  ordered: number
  quantity: number
  amount: number | null
  expires: string
  cost: number | null
}
type Entry = {
  id: number
  kind: string
  day: string
  supplier: string
  reason: string
  actor: string
  notes: string
  document: string
  created: string
  lines: Line[]
}
function status(n: number, ordered: number) {
  return !n
    ? 'No llegó'
    : n < ordered
      ? 'Incompleto'
      : n > ordered
        ? 'Revisa la cantidad'
        : 'Completo'
}
function date(value: string) {
  return value.split('-').reverse().join('/')
}
export function HistorialInventario() {
  const [pages, setPages] = useState<number[]>([])
  const { items, error } = useLista<Entry>(
    'supply' + (pages.length ? '?before=' + pages[pages.length - 1] : ''),
  )
  return (
    <section className="supply-log">
      <h2>Historial de entregas y mermas</h2>
      {error && <p role="alert">{error}</p>}
      {!items.length && !error && <p>No hay registros en esta página.</p>}
      {items.map((e) => {
        const pending = e.lines.some((l) => l.ordered > l.quantity)
        const total = e.lines.reduce((sum, l) => sum + (l.amount ?? 0), 0)
        return (
          <details key={e.id}>
            <summary>
              #{e.id} · {date(e.day)} · {e.kind} · {e.supplier || e.reason} ·{' '}
              {e.lines.some((l) => l.amount == null) ? 'Costo parcial ' : ''}
              {pesos(total)} {pending ? ' · Con faltantes' : ''}
            </summary>
            <small>
              Registrado por {e.actor} · {fechaChile(e.created)}{' '}
              {e.document && ' · Documento ' + e.document}
            </small>
            <p>{e.notes}</p>
            {e.lines.map((l) => (
              <div key={l.id} className="row flex-wrap">
                <strong>{l.name}</strong>
                <span>
                  {l.ordered
                    ? status(l.quantity, l.ordered) +
                      ' · ' +
                      cantidadVisible(l.quantity, l.unit) +
                      ' de ' +
                      cantidadVisible(l.ordered, l.unit)
                    : cantidadVisible(l.quantity, l.unit)}
                </span>
                {l.ordered > l.quantity && (
                  <b>
                    Faltaron {cantidadVisible(l.ordered - l.quantity, l.unit)}
                  </b>
                )}
                {l.expires && <span>Vence {date(l.expires)}</span>}
                {l.cost != null && (
                  <span>
                    Costo {pesos(l.cost)} por{' '}
                    {l.unit === 'kg' ? 'kg' : 'unidad'}
                  </span>
                )}
                <b>
                  {l.amount == null ? 'Costo desconocido' : pesos(l.amount)}
                </b>
              </div>
            ))}
          </details>
        )
      })}
      <div className="flex gap-2">
        {!!pages.length && (
          <button onClick={() => setPages(pages.slice(0, -1))}>
            Anteriores
          </button>
        )}
        {items.length === 50 && (
          <button onClick={() => setPages([...pages, items[49].id])}>
            Más registros
          </button>
        )}
      </div>
    </section>
  )
}

function Row({
  p,
  receiving,
  remove,
}: {
  p: Product
  receiving: boolean
  remove: () => void
}) {
  const factor = p.unit === 'kg' ? 1000 : 1
  const unit = factor === 1 ? 'unidades' : 'kg'
  const attrs = {
    type: 'number',
    step: 1 / factor,
    max: 9999999 / factor,
    required: true,
  }
  const [ordered, order] = useState('')
  const [received, receive] = useState('')
  return (
    <div className="supply-line">
      <div className="flex items-center justify-between">
        <strong>
          {p.name} · {p.code}
        </strong>
        <button type="button" onClick={remove}>
          Quitar
        </button>
      </div>
      <small>En stock {cantidadVisible(p.stock, p.unit)}</small>
      <div className="supply-grid">
        {receiving && (
          <label>
            Solicitado ({unit})
            <input
              {...attrs}
              min={1 / factor}
              name={'o' + p.id}
              value={ordered}
              onChange={(e) => order(e.target.value)}
            />
          </label>
        )}
        <label>
          {receiving ? 'Recibido' : 'Pérdida'} ({unit})
          <input
            {...attrs}
            min={receiving ? 0 : 1 / factor}
            max={receiving ? Number(ordered) || attrs.max : p.stock / factor}
            name={'q' + p.id}
            value={received}
            onChange={(e) => receive(e.target.value)}
          />
        </label>
        {receiving && (
          <>
            <label>
              Costo por {factor === 1 ? 'unidad' : 'kg'} (CLP)
              <input
                type="number"
                min={0}
                max={999999999}
                name={'c' + p.id}
                placeholder={p.cost == null ? 'Opcional' : String(p.cost)}
              />
            </label>
            <label>
              Vencimiento opcional
              <input
                type="date"
                disabled={!Number(received)}
                name={'v' + p.id}
              />
            </label>
          </>
        )}
      </div>
      {receiving && ordered && received !== '' && (
        <p role="status">
          {status(Number(received), Number(ordered))}{' '}
          {Number(ordered) > Number(received) &&
            ' · Faltan ' +
              cantidadVisible(
                Math.round((Number(ordered) - Number(received)) * factor),
                p.unit,
              )}
        </p>
      )}
    </div>
  )
}

export function Recepciones({
  entrega,
  items,
  day,
  receiving,
  changed,
}: {
  items: Product[]
  day: string
  receiving: boolean
  entrega?: { nombre: string; guardar: (datos: object) => Promise<void> }
  changed: () => Promise<void>
}) {
  const [rows, select] = useState<Product[]>([])
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  const [search, find] = useState('')
  const token = useRef('')
  const kind = receiving ? 'Recepción' : 'Merma'
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !rows.length) return
    const form = event.currentTarget
    const f = new FormData(form)
    const text = (key: string) => String(f.get(key) || '').trim()
    wait(true)
    try {
      const lines = rows.map(({ id, unit }) => ({
        id,
        unit,
        quantity: cantidadStock(f.get('q' + id), unit),
        ...(receiving
          ? {
              ordered: cantidadStock(f.get('o' + id), unit),
              cost: text('c' + id) ? Number(text('c' + id)) : null,
              expires: text('v' + id),
            }
          : {}),
      }))
      if (receiving && !text('supplier')) throw Error('Indica el proveedor.')
      token.current ||= crypto.randomUUID()
      const registro = {
        token: token.current,
        kind,
        day: text('day'),
        supplier: text('supplier'),
        document: text('document'),
        notes: text('notes'),
        reason: text('reason'),
        lines,
      }
      if (entrega) {
        await entrega.guardar(registro)
        return
      }
      const result = await api<{ id: number }>('supply', registro)
      token.current = ''
      form.reset()
      select([])
      find('')
      say(kind + ' registrada · #' + result.id)
      await changed()
    } catch (e) {
      say((e as Error).message)
    } finally {
      wait(false)
    }
  }
  const options = items.filter(
    (p) =>
      !p.untracked &&
      !rows.some((r) => r.id === p.id) &&
      (p.name + ' ' + p.code).toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <section>
      <h2>{receiving ? 'Recepción de mercadería' : 'Registrar merma'}</h2>
      <p>
        {receiving
          ? 'Si no llegó un producto, ingresa 0 en recibido. Deja el costo vacío para conservar el anterior.'
          : 'Se descontará stock sin retirar dinero de caja. El costo se guarda en el historial.'}
      </p>
      <form onSubmit={save}>
        <fieldset disabled={busy} className="grid gap-3 min-w-0">
          <div className="supply-grid">
            <label>
              Fecha
              <input
                required
                type="date"
                name="day"
                defaultValue={day}
                max={day}
              />
            </label>
            {receiving ? (
              <>
                <label>
                  Proveedor
                  <input
                    name="supplier"
                    maxLength={100}
                    required
                    defaultValue={entrega?.nombre}
                    readOnly={!!entrega}
                  />
                </label>
                <label>
                  Factura o guía
                  <input name="document" maxLength={60} />
                </label>
              </>
            ) : (
              <label>
                Motivo de merma
                <select name="reason" required defaultValue="">
                  <option value="">Selecciona</option>
                  {[
                    'Vencimiento',
                    'Daño',
                    'Sobrante',
                    'Consumo interno',
                    'Otra',
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <label>
            Observaciones
            <input name="notes" maxLength={300} />
          </label>
          <div className="supply-grid">
            <label>
              Buscar producto
              <input
                type="search"
                value={search}
                onChange={(e) => find(e.target.value)}
                placeholder="Nombre o código"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    const hit =
                      options.find((p) => p.code === search.trim()) ||
                      (options.length === 1 ? options[0] : null)
                    if (hit && rows.length < 100) {
                      select([...rows, hit])
                      find('')
                    }
                  }
                }}
              />
            </label>
            <label>
              Añadir producto
              <select
                disabled={rows.length >= 100}
                value=""
                onChange={(e) => {
                  const p = options.find((i) => i.id === Number(e.target.value))
                  if (p) {
                    select([...rows, p])
                    find('')
                  }
                }}
              >
                <option value="">
                  {options.length
                    ? 'Selecciona un producto'
                    : 'Sin coincidencias'}
                </option>
                {options.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name} · {p.code}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {rows.map((p) => (
            <Row
              key={p.id}
              p={p}
              receiving={receiving}
              remove={() => select(rows.filter((r) => r !== p))}
            />
          ))}
          {message && <p role="status">{message}</p>}
          <button className="primary" disabled={!rows.length || busy}>
            {receiving ? 'Guardar recepción' : 'Guardar merma'}
          </button>
        </fieldset>
      </form>
    </section>
  )
}
