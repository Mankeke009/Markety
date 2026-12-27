import { useState, useRef } from 'react'
import type { Register } from './modelo'
import { pesos, fechaChile } from '../../compartido/comercio'
import { Totales, Cierre, HistorialCaja, amount } from '../informes/Informes'

export function Caja({
  reg,
  admin,
  pos = false,
  pendingSales = 0,
}: {
  reg: Register
  admin: boolean
  pos?: boolean
  pendingSales?: number
}) {
  const { shift: s, act, busy, check } = reg
  const [start, initial] = useState('')
  const [counted, count] = useState('')
  const [reserve, leave] = useState('')
  const [log, toggle] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [preview, show] = useState<{
    title: string
    rows: [string, string][]
    warning: string
    execute: () => void
  }>()
  if (!s) return null
  function open(opening: number | null) {
    show({
      title: 'Abrir caja',
      rows: [
        ['Fondo inicial', opening === null ? 'Sin monto' : pesos(opening)],
      ],
      warning: s?.id
        ? 'Al comenzar otra jornada ya no podrás reabrir la anterior.'
        : '',
      execute: () => {
        void act('register/open', { opening, previous: s?.id }).then((ok) => {
          if (ok) location.hash = 'ventas'
        })
      },
    })
    dialog.current?.showModal()
  }
  return (
    <fieldset disabled={busy} className="commerce register">
      <dialog
        ref={dialog}
        aria-labelledby="confirmar-caja"
        className="m-auto w-full max-w-md rounded-xl"
      >
        <section>
          <h2 id="confirmar-caja">{preview?.title}</h2>
          <small>
            {new Date().toLocaleDateString('es-CL', {
              timeZone: 'America/Santiago',
            })}
          </small>
          {preview?.rows.map(([label, value]) => (
            <div className="row" key={label}>
              {label}
              <b>{value}</b>
            </div>
          ))}
          {preview?.warning && <p role="alert">{preview.warning}</p>}
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => dialog.current?.close()}>Cancelar</button>
            <button
              className="primary"
              onClick={() => {
                dialog.current?.close()
                preview?.execute()
              }}
            >
              {preview?.title}
            </button>
          </div>
        </section>
      </dialog>
      {admin && !pos && (
        <button className="mb-3" onClick={() => toggle(!log)}>
          {log ? 'Volver a caja' : 'Ver historial de caja'}
        </button>
      )}
      {log ? (
        <HistorialCaja />
      ) : !s.active ? (
        <div className="split commerce">
          <section>
            <h2>
              {s.id ? 'Caja cerrada · Jornada #' + s.id : 'Empezar el día'}
            </h2>
            {s.closed && <p>Último cierre · {fechaChile(s.closed)}</p>}
            {s.id && admin && (
              <button
                className="primary my-4"
                onClick={() => {
                  if (
                    confirm(
                      'Se conservará el fondo inicial. Si retiraste dinero, regístralo como retiro al reabrir. ¿Reabrir esta jornada?',
                    )
                  )
                    void act('register/reopen', check).then((ok) => {
                      if (ok) location.hash = 'ventas'
                    })
                }}
              >
                Reabrir caja
              </button>
            )}
            {s.id && !admin && (
              <p>
                Solicita al administrador que reabra la última jornada si
                necesitas agregar ventas.
              </p>
            )}
            {s.id && <h2>Empezar otra jornada</h2>}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                open(start === '' ? null : Number(start))
              }}
            >
              <label>
                Dinero inicial (opcional)
                <input
                  type="number"
                  min="0"
                  max="999999999999"
                  value={start}
                  onChange={(e) => initial(e.target.value)}
                  placeholder="Ej. 30000"
                />
              </label>
              {s.reserve != null && (
                <button
                  type="button"
                  onClick={() => initial(String(s.reserve))}
                >
                  Usar fondo anterior · {pesos(s.reserve)}
                </button>
              )}
              <small>
                En blanco no se calcula la diferencia de efectivo. Escribe 0 si
                empiezas sin dinero.
              </small>
              <button className="primary">
                {s.id ? 'Comenzar nueva jornada' : 'Empezar el día'}
              </button>
              <button type="button" onClick={() => open(null)}>
                Comenzar sin monto
              </button>
            </form>
          </section>
          {s.close ? (
            <section className="print-close">
              <h2>Cierre de jornada #{s.id}</h2>
              <Cierre c={s.close} />
              <button onClick={() => window.print()}>Imprimir cierre</button>
            </section>
          ) : (
            <section>
              <h2>{s.id ? 'Jornada finalizada' : 'Prepara tu caja'}</h2>
              {s.id ? (
                <a href="#caja">Consultar último cierre</a>
              ) : (
                <p>
                  El fondo inicial sirve para dar vuelto. Las ganancias dependen
                  de las ventas, costos y gastos registrados.
                </p>
              )}
            </section>
          )}
        </div>
      ) : s.report ? (
        <div className="commerce split">
          <section>
            <h2>Jornada #{s.id}</h2>
            <small>
              {s.actor} · {fechaChile(s.opened)}
            </small>
            <Totales r={s.report} />
            <div className="row">
              Fondo inicial<b>{amount(s.opening)}</b>
            </div>
            <div className="row">
              Efectivo esperado<b>{amount(s.report.expected)}</b>
            </div>
            {admin && (
              <details>
                <summary>Corregir fondo inicial</summary>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const form = e.currentTarget
                    const f = new FormData(form)
                    if (
                      await act('register/correct', {
                        ...check,
                        opening: Number(f.get('opening')),
                        reason: f.get('reason'),
                      })
                    )
                      form.reset()
                  }}
                >
                  <label>
                    Fondo inicial corregido
                    <input type="number" required min="0" name="opening" />
                  </label>
                  <label>
                    Motivo de la corrección
                    <input
                      required
                      minLength={3}
                      maxLength={150}
                      name="reason"
                    />
                  </label>
                  <button className="primary">Actualizar fondo</button>
                </form>
              </details>
            )}
            <a href="#ventas">Continuar vendiendo</a>
          </section>
          <section>
            {admin && (
              <details>
                <summary>Registrar gasto, retiro o ingreso</summary>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const form = e.currentTarget
                    const f = new FormData(form)
                    if (
                      await act('register/move', {
                        ...check,
                        kind: f.get('kind'),
                        amount: Number(f.get('amount')),
                        reason: f.get('reason'),
                      })
                    )
                      form.reset()
                  }}
                >
                  <label>
                    Movimiento
                    <select name="kind">
                      <option>Gasto</option>
                      <option>Ingreso</option>
                      <option>Retiro</option>
                    </select>
                  </label>
                  <label>
                    Monto en efectivo
                    <input type="number" min="1" required name="amount" />
                  </label>
                  <label>
                    Motivo
                    <input
                      name="reason"
                      minLength={3}
                      maxLength={150}
                      required
                    />
                  </label>
                  <button className="primary">Guardar movimiento</button>
                </form>
              </details>
            )}
            <h2>Cerrar el día</h2>
            <p className="my-2">
              Efectivo esperado · <b>{amount(s.report.expected)}</b>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                const expected = s.report!.expected
                const rows: [string, string][] = [
                  ['Ventas', pesos(s.report!.total)],
                ]
                if (admin)
                  rows.push([
                    'Ganancia estimada',
                    amount(s.report!.profit ?? null),
                  ])
                rows.push(
                  ['Efectivo esperado', amount(expected)],
                  ['Contado', pesos(Number(counted))],
                  [
                    'Diferencia',
                    amount(
                      expected == null ? null : Number(counted) - expected,
                    ),
                  ],
                  [
                    'Fondo para mañana',
                    reserve ? pesos(Number(reserve)) : 'Sin monto',
                  ],
                )
                show({
                  title: 'Cerrar caja',
                  rows,
                  warning: pendingSales
                    ? 'Se descartarán ' + pendingSales + ' carritos sin cobrar.'
                    : '',
                  execute: () => {
                    void act('register/close', {
                      ...check,
                      counted: Number(counted),
                      reserve: reserve === '' ? null : Number(reserve),
                      notes: f.get('notes'),
                    })
                  },
                })
                dialog.current?.showModal()
              }}
            >
              <label>
                Efectivo contado
                <input
                  type="number"
                  min="0"
                  required
                  value={counted}
                  onChange={(e) => count(e.target.value)}
                />
              </label>
              <b>
                Diferencia ·{' '}
                {amount(
                  s.report.expected == null || !counted
                    ? null
                    : Number(counted) - s.report.expected,
                )}
              </b>
              <label>
                Fondo para mañana (opcional)
                <input
                  type="number"
                  min="0"
                  max={counted || undefined}
                  value={reserve}
                  onChange={(e) => leave(e.target.value)}
                />
              </label>
              {counted && reserve && (
                <p>Para retirar · {pesos(Number(counted) - Number(reserve))}</p>
              )}
              <label>
                Observaciones
                <input name="notes" maxLength={250} />
              </label>
              <button className="primary">Confirmar cierre</button>
            </form>
          </section>
        </div>
      ) : (
        <p>Consultando jornada…</p>
      )}
    </fieldset>
  )
}
