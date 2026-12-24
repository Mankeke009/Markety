import type { ReactNode } from 'react'
import { pesos, fechaChile } from '../../compartido/comercio'
import { fecha, type Panel, type Tarea } from './modelo'
export type EntregaCaja = Pick<Tarea, 'id' | 'fecha' | 'hora' | 'detalle'> & {
  proveedor: string
}

export function FilaAgenda({
  t,
  nombre,
  hoy,
  children,
}: {
  t: Tarea | EntregaCaja
  nombre: string | undefined
  hoy: string
  children?: ReactNode
}) {
  const gestion = 'tipo' in t
  const estado = gestion ? t.estado : 'Pendiente'
  return (
    <div className={children ? 'fila-agenda' : 'fila-agenda consulta'}>
      <div>
        <b>{nombre}</b>
        <small>
          {gestion ? t.tipo : 'Entrega'} #{t.id} · {fecha(t.fecha)} {t.hora}{' '}
          {gestion && t.intervalo > 0 && ' · Cada ' + t.intervalo + ' días'}
        </small>
        <p>{t.detalle}</p>
      </div>
      <div>
        {gestion && (
          <b>
            {t.tipo === 'Pago'
              ? pesos(t.saldo)
              : t.monto
                ? pesos(t.monto)
                : '—'}
          </b>
        )}
        <small>
          {estado === 'Pendiente' && t.fecha < hoy ? 'Atrasado' : estado}
          {gestion && t.tipo === 'Pago' && t.saldo !== t.monto
            ? ' de ' + pesos(t.monto)
            : ''}
        </small>
      </div>
      {children}
    </div>
  )
}

export function ListaAgenda({
  rows,
  nombres,
  hoy,
  historial,
  preparar,
}: {
  rows: Tarea[]
  nombres: Map<number, string>
  hoy: string
  historial: boolean
  preparar: (t: Tarea, p: Panel, a?: string) => void
}) {
  if (!rows.length)
    return <p className="py-3">Sin registros para esta vista.</p>
  return rows.map((t) => (
    <FilaAgenda key={t.id} t={t} nombre={nombres.get(t.proveedor)} hoy={hoy}>
      {historial ? (
        <details>
          <summary>Ver actividad</summary>
          {t.historial.map((e, i) => (
            <p key={i}>
              {fechaChile(e.instante)} · {e.actor} · {e.accion}{' '}
              {e.monto ? pesos(e.monto) + ' · ' + e.medio : ''}
              {e.caja ? ' · Retiro de caja' : ''}
              {e.nueva ? ' → ' + fecha(e.nueva) : ''}
              {e.recepcion ? ' · Recepción #' + e.recepcion : ''}
            </p>
          ))}
        </details>
      ) : (
        <div className="flex flex-wrap gap-1">
          {t.tipo === 'Pago' ? (
            <button className="primary" onClick={() => preparar(t, 'Cobrar')}>
              Registrar pago
            </button>
          ) : (
            <button
              className="primary"
              onClick={() => preparar(t, 'Confirmar', 'Recibida')}
            >
              Gestionar entrega
            </button>
          )}
          <button onClick={() => preparar(t, 'Fecha')}>Reprogramar</button>
          <button onClick={() => preparar(t, 'Confirmar', 'Cancelar')}>
            Cancelar
          </button>
        </div>
      )}
    </FilaAgenda>
  ))
}
