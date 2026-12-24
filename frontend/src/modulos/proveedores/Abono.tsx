import { useState } from 'react'
import type { Register } from '../caja/modelo'
import { pesos } from '../../compartido/comercio'
import type { Tarea } from './modelo'
import { leer } from './Formularios'
export function Abono({
  t,
  reg,
  caja,
  actuar,
}: {
  t: Tarea
  reg: Register
  caja: boolean
  actuar: (datos: object) => Promise<void>
}) {
  const [medio, cambiar] = useState('Efectivo')
  return (
    <form
      onSubmit={(e) => {
        const f = leer(e)
        void actuar({
          accion: 'Abonar',
          monto: Number(f.monto),
          medio,
          caja: !!f.caja,
          shift_id: reg.shift?.id,
          version_caja: reg.shift?.version,
        })
      }}
    >
      <h2>Saldo pendiente · {pesos(t.saldo)}</h2>
      <label>
        Monto a pagar
        <input
          type="number"
          name="monto"
          required
          min={1}
          max={t.saldo}
          defaultValue={t.saldo}
        />
      </label>
      <label>
        Medio de pago
        <select value={medio} onChange={(e) => cambiar(e.target.value)}>
          <option>Efectivo</option>
          <option>Transferencia</option>
          <option>Tarjeta</option>
        </select>
      </label>
      {medio === 'Efectivo' &&
        caja &&
        (reg.shift?.active ? (
          <label>
            <input name="caja" type="checkbox" /> Descontar de caja como retiro
          </label>
        ) : (
          <small>Caja cerrada. El pago se registrará fuera de caja.</small>
        ))}
      <button className="primary">Confirmar pago</button>
    </form>
  )
}
