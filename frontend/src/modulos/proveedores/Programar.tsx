import type { Datos, Tipo } from './modelo'
import { leer, type Guardar } from './Formularios'
export function Programar({
  d,
  tipo,
  guardar,
}: {
  d: Datos
  tipo: Tipo
  guardar: Guardar
}) {
  return (
    <form
      onSubmit={(e) => {
        const f = leer(e)
        void guardar('/agenda', {
          ...f,
          tipo,
          proveedor: Number(f.proveedor),
          monto: Number(f.monto),
          intervalo: Number(f.intervalo),
        })
      }}
    >
      <h2>{tipo === 'Pago' ? 'Programar pago' : 'Programar entrega'}</h2>
      <label>
        Selecciona proveedor
        <select
          required
          name="proveedor"
          defaultValue={d.proveedores.length === 1 ? d.proveedores[0].id : ''}
        >
          <option value="">Seleccionar</option>
          {d.proveedores.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre} {p.rut}
            </option>
          ))}
        </select>
      </label>
      <label>
        {tipo === 'Pago' ? 'Concepto o factura' : 'Mercadería esperada'}
        <input name="detalle" maxLength={300} />
      </label>
      <div className="supply-grid">
        <label>
          {tipo === 'Pago' ? 'Vencimiento' : 'Fecha prevista'}
          <input required type="date" name="fecha" defaultValue={d.hoy} />
        </label>
        <label>
          Hora opcional
          <input type="time" name="hora" />
        </label>
      </div>
      <div className="supply-grid">
        <label>
          {tipo === 'Pago'
            ? 'Monto a pagar (CLP)'
            : 'Costo estimado (opcional)'}
          <input
            type="number"
            max={999999999999}
            name="monto"
            min={tipo === 'Pago' ? 1 : 0}
            required={tipo === 'Pago'}
          />
        </label>
        <label>
          Repetir
          <select name="intervalo">
            <option value="0">Una sola vez</option>
            <option value="1">Cada día</option>
            <option value="7">Cada semana</option>
            <option value="14">Cada 2 semanas</option>
            <option value="15">Cada 15 días</option>
            <option value="30">Cada 30 días</option>
          </select>
        </label>
      </div>
      <small>
        Al completar el registro se agenda la siguiente fecha.{' '}
        {tipo === 'Entrega'
          ? 'El costo estimado no genera deuda. Programa los pagos por separado.'
          : 'El dinero solo se descuenta al registrar un pago y elegir usar caja.'}
      </small>
      <button className="primary">Guardar programación</button>
    </form>
  )
}
