import type { SaleDraft } from '../carrito/usarVenta'
import type { Sale } from '../comprobantes/Comprobante'
import type { Client } from '../../clientes/Clientes'
import { api } from '../../../compartido/api'
import { pesos, useLista } from '../../../compartido/comercio'
import { importeLinea } from '../../../compartido/unidades'

type Props = {
  admin: boolean
  sale: SaleDraft
  shift: number
  subtotal: number
  report: (text: string) => void
  completed: (s: Sale) => void
  refreshStock: () => Promise<void>
}
export function Cobro({
  admin,
  sale,
  shift,
  subtotal,
  report,
  completed,
  refreshStock,
}: Props) {
  const {
    cart,
    note,
    setNote,
    method,
    pay,
    discount,
    reduce,
    cash,
    receive,
    client,
    choose,
    parts,
    divide,
    pending,
    busy,
    wait,
  } = sale

  const total = subtotal - Number(discount)
  const paid = method === 'Efectivo' ? Number(cash) : total
  const clients = useLista<Client>('customers')

  const credit =
    method === 'Fiado' ? total : method === 'Mixto' ? parts.Fiado || 0 : 0
  const customer = clients.items.find((c) => c.id === Number(client))
  const invalidCredit =
    credit > 0 &&
    (!customer ||
      !customer.enabled ||
      customer.balance + credit > customer.ceiling)
  const mixed = method === 'Mixto'
  const splitTotal = Object.values(parts).reduce((s, n) => s + n, 0)

  async function sell() {
    if (
      busy ||
      !cart.length ||
      !sale.oferta ||
      (sale.oferta.ahorro && Number(discount))
    )
      return
    const order = {
      ...(note.trim() ? { note: note.trim() } : {}),
      method,
      shift_id: shift,
      customer_id: credit ? Number(client) : null,
      parts: mixed
        ? Object.fromEntries(Object.entries(parts).filter(([, n]) => n > 0))
        : null,
      ahorro: sale.oferta.ahorro,
      discount: Number(discount),
      paid,
      lines: cart.map(({ id, price, quantity, unit }) => ({
        id,
        price,
        quantity,
        unit,
      })),
    }
    const body = JSON.stringify(order)
    if (pending.current.body !== body)
      pending.current = { body, token: crypto.randomUUID() }
    wait(true)
    report('')
    try {
      const receipt = await api<Sale>('sales', {
        ...order,
        token: pending.current.token,
      })
      sale.clear()
      completed(receipt)
    } catch (e) {
      report((e as Error).message)
    } finally {
      await refreshStock()
      wait(false)
    }
  }

  return (
    <section className="payment">
      <h2>Cobro</h2>
      {sale.fallo && (
        <p role="alert">
          {sale.fallo}
          <button onClick={sale.reintentar}>Reintentar</button>
        </p>
      )}
      {!!sale.oferta?.ahorro && (
        <p className="notice">
          Ahorro en ofertas {pesos(sale.oferta.ahorro)}
          {Number(discount) > 0
            ? ' · Quita el descuento manual para cobrar.'
            : ''}
        </p>
      )}
      {cart.length > 0 && (
        <details className="sale-note">
          <summary>
            {note.trim() ? 'Editar nota interna' : 'Agregar nota (opcional)'}
          </summary>
          <label>
            Nota interna
            <textarea
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Retira el pedido mañana a las 10."
            />
          </label>
          <small>
            Solo para el negocio. No se imprime. · {note.length}/500
          </small>
        </details>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void sell()
        }}
      >
        {admin && (
          <label>
            Descuento (CLP)
            <input
              type="number"
              min={0}
              max={Math.max(0, subtotal - 1)}
              placeholder="0"
              value={discount}
              onChange={(e) => reduce(e.target.value)}
            />
          </label>
        )}
        <strong>Total {pesos(total)}</strong>
        <label>
          Medio de pago
          <select value={method} onChange={(e) => pay(e.target.value)}>
            <option>Efectivo</option>
            <option>Tarjeta</option>
            <option>Transferencia</option>
            <option>Fiado</option>
            <option>Mixto</option>
          </select>
        </label>
        {mixed && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {['Efectivo', 'Tarjeta', 'Transferencia', 'Fiado'].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    type="number"
                    min="0"
                    value={parts[k] || ''}
                    onChange={(e) =>
                      divide({ ...parts, [k]: Number(e.target.value) })
                    }
                  />
                </label>
              ))}
            </div>
            <b>Saldo por asignar {pesos(total - splitTotal)}</b>
          </>
        )}
        {credit > 0 && (
          <>
            <label>
              Cliente para fiado
              <select
                required
                value={client}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Selecciona un cliente</option>
                {clients.items.map((c) => (
                  <option key={c.id} value={c.id} disabled={!c.enabled}>
                    {c.name} · {c.phone}
                  </option>
                ))}
              </select>
            </label>
            {clients.error && <p role="alert">{clients.error}</p>}
            {customer && (
              <p>
                Deuda {pesos(customer.balance)} · Nueva deuda{' '}
                {pesos(customer.balance + credit)} · Límite{' '}
                {pesos(customer.ceiling)} · Pago día {customer.due}
              </p>
            )}
            {customer && invalidCredit && (
              <p role="alert">Crédito insuficiente o bloqueado.</p>
            )}
          </>
        )}
        {method === 'Efectivo' ? (
          <>
            <label>
              Efectivo recibido
              <input
                required
                type="number"
                min={Math.max(total, 1)}
                value={cash}
                onChange={(e) => receive(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-1">
              {[1000, 2000, 5000, 10000, 20000].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => receive(String(n))}
                >
                  {pesos(n)}
                </button>
              ))}
              <button type="button" onClick={() => receive(String(total))}>
                Monto exacto
              </button>
            </div>
            <b>
              {paid >= total
                ? 'Vuelto ' + pesos(paid - total)
                : 'Faltan ' + pesos(total - paid)}
            </b>
          </>
        ) : method === 'Fiado' ? (
          <small>El efectivo ingresa al registrar un abono.</small>
        ) : (
          <small>
            Confirma el pago en tu terminal o banco antes de registrar la venta.
          </small>
        )}

        <button
          className="primary"
          disabled={
            busy ||
            !sale.oferta ||
            !!(sale.oferta.ahorro && Number(discount)) ||
            !cart.length ||
            cart.some(
              (l) =>
                (!l.untracked && l.quantity > l.stock) ||
                importeLinea(l.price, l.quantity, l.unit) < 1,
            ) ||
            total <= 0 ||
            paid < total ||
            invalidCredit ||
            (mixed &&
              (total !== splitTotal ||
                Object.values(parts).filter((n) => n > 0).length < 2))
          }
        >
          {busy ? 'Guardando…' : 'Registrar venta'}
        </button>
      </form>
    </section>
  )
}
