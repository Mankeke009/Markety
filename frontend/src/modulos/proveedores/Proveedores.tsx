import { useState } from 'react'
import { Truck, Wallet, CalendarClock, TriangleAlert, Plus } from 'lucide-react'
import { api } from '../../compartido/api'
import { pesos } from '../../compartido/comercio'
import type { Register } from '../caja/modelo'
import { ListaAgenda } from './ListaAgenda'
import { useAgenda } from './Aviso'
import { Recibir } from './Recibir'
import type { Panel } from './modelo'
import { Directorio } from './Directorio'
import { Programar } from './Programar'
import { Abono } from './Abono'
import { resumen, fecha, type Ficha, type Tarea } from './modelo'

const secciones = ['Resumen', 'Proveedores', 'Entregas', 'Pagos', 'Historial']
export function Proveedores({
  reg,
  inventario,
  caja,
}: {
  reg: Register
  inventario: boolean
  caja: boolean
}) {
  const { datos: d, error, cargar } = useAgenda()
  const [tab, ver] = useState('Resumen')
  const [panel, abrir] = useState<Panel>()
  const [ficha, elegir] = useState<Ficha>()
  const [tarea, seleccionar] = useState<Tarea>()
  const [busy, esperar] = useState(false)
  const [mensaje, decir] = useState('')
  const [filtro, filtrar] = useState('')
  const [accion, definir] = useState('')
  if (!d)
    return error ? (
      <p role="alert">
        {error} <button onClick={cargar}>Actualizar</button>
      </p>
    ) : (
      <p>Cargando agenda…</p>
    )
  const r = resumen(d)
  const nombres = new Map(d.proveedores.map((p) => [p.id, p.nombre]))
  function mostrar(vista: string) {
    ver(vista)
    abrir(undefined)
    decir('')
    filtrar('')
    seleccionar(undefined)
    elegir(undefined)
  }
  function editar(p?: Ficha) {
    elegir(p)
    abrir('Nuevo')
    decir('')
  }
  function preparar(t: Tarea, p: Panel, a = '') {
    seleccionar(t)
    abrir(p)
    definir(a)
    decir('')
  }
  async function guardar(ruta: string, datos: object) {
    if (busy) return
    esperar(true)
    decir('')
    try {
      await api('proveedores' + ruta, datos)
      await cargar()
      mostrar(
        panel === 'Nuevo'
          ? 'Proveedores'
          : panel === 'Pago'
            ? 'Pagos'
            : panel === 'Entrega'
              ? 'Entregas'
              : tab,
      )
      decir('Registro guardado.')
    } catch (e) {
      decir((e as Error).message)
    } finally {
      esperar(false)
    }
  }
  async function actuar(datos: object) {
    if (tarea)
      await guardar('/agenda/' + tarea.id, { version: tarea.version, ...datos })
  }
  const tarjetas = [
    {
      titulo: 'Entregas de hoy',
      valor: r.entregas,
      icono: Truck,
      vista: 'Entregas',
      modo: 'Hoy',
    },
    {
      titulo: 'Por pagar hoy',
      valor: pesos(r.pagar),
      icono: Wallet,
      vista: 'Pagos',
      modo: 'Hoy',
    },
    {
      titulo: 'Total pendiente',
      valor: pesos(r.total),
      icono: CalendarClock,
      vista: 'Pagos',
      modo: '',
    },
    {
      titulo: 'Pagos vencidos',
      valor: pesos(r.vencido),
      icono: TriangleAlert,
      vista: 'Pagos',
      modo: 'Atrasados',
    },
  ]
  const filas =
    tab === 'Historial'
      ? [...d.agenda].reverse()
      : r.pendientes.filter(
          (t) =>
            (tab === 'Resumen' || tab === t.tipo + 's') &&
            (!filtro ||
              (filtro === 'Hoy'
                ? t.fecha === d.hoy
                : filtro === 'Atrasados'
                  ? t.fecha < d.hoy
                  : t.fecha > d.hoy)),
        )
  function lista(rows: Tarea[]) {
    return (
      <ListaAgenda
        rows={rows}
        nombres={nombres}
        hoy={d!.hoy}
        historial={tab === 'Historial'}
        preparar={preparar}
      />
    )
  }
  return (
    <fieldset disabled={busy} className="commerce proveedores">
      <div className="stock-tabs">
        {secciones.map((s) => (
          <button key={s} aria-pressed={s === tab} onClick={() => mostrar(s)}>
            {s}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert">
          {error} <button onClick={cargar}>Actualizar</button>
        </p>
      )}
      {mensaje && (
        <p role="status" className="notice mb-3">
          {mensaje}
        </p>
      )}
      {panel ? (
        <section className="max-w-3xl mx-auto">
          <button onClick={() => mostrar(tab)}>← Volver</button>
          {tarea && (
            <h2 className="mt-3">
              {nombres.get(tarea.proveedor)} · {tarea.tipo} #{tarea.id} ·{' '}
              {fecha(tarea.fecha)} {tarea.hora}
            </h2>
          )}
          <p>{tarea?.detalle}</p>
          {panel === 'Nuevo' && <Directorio ficha={ficha} guardar={guardar} />}
          {(panel === 'Entrega' || panel === 'Pago') && (
            <Programar tipo={panel} d={d} guardar={guardar} />
          )}
          {tarea && panel === 'Cobrar' && (
            <Abono t={tarea} caja={caja} reg={reg} actuar={actuar} />
          )}
          {tarea && panel === 'Fecha' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void actuar({
                  accion: 'Reprogramar',
                  fecha: new FormData(e.currentTarget).get('fecha'),
                })
              }}
            >
              <label>
                Nueva fecha
                <input
                  name="fecha"
                  type="date"
                  required
                  defaultValue={tarea.fecha}
                />
              </label>
              <button className="primary">Guardar fecha</button>
            </form>
          )}
          {tarea &&
            panel === 'Confirmar' &&
            (accion === 'Cancelar' ? (
              <>
                <p>
                  Se cerrará el registro y se detendrá su repetición. Los abonos
                  ya realizados se conservarán.
                </p>
                <button
                  className="primary mt-4"
                  onClick={() => actuar({ accion })}
                >
                  Confirmar cancelación
                </button>
              </>
            ) : (
              <>
                {inventario && (
                  <button
                    className="primary my-4"
                    onClick={() => abrir('Recibir')}
                  >
                    Recibir y actualizar inventario
                  </button>
                )}
                <p className="my-3">
                  Registrar solo el resultado, sin modificar existencias
                </p>
                <div className="flex gap-2 flex-wrap">
                  {['Recibida', 'Incompleta', 'No llegó'].map((a) => (
                    <button key={a} onClick={() => actuar({ accion: a })}>
                      {a}
                    </button>
                  ))}
                </div>
              </>
            ))}
          {tarea && panel === 'Recibir' && (
            <Recibir
              nombre={nombres.get(tarea.proveedor)!}
              dia={d.hoy}
              actuar={actuar}
            />
          )}
        </section>
      ) : (
        <>
          {tab === 'Resumen' && (
            <div className="tarjetas-agenda">
              {tarjetas.map(({ titulo, valor, icono: Icono, vista, modo }) => (
                <button
                  key={titulo}
                  onClick={() => {
                    mostrar(vista)
                    filtrar(modo)
                  }}
                >
                  <Icono size={18} />
                  {titulo}
                  <b>{valor}</b>
                </button>
              ))}
            </div>
          )}
          <section>
            <div className="flex items-center gap-2 flex-wrap mb-4">
              <h2 className="mr-auto">
                {tab === 'Resumen' ? 'Hoy · ' + fecha(d.hoy) : tab}
              </h2>
              {tab !== 'Historial' && (
                <>
                  {tab !== 'Proveedores' && !!d.proveedores.length && (
                    <>
                      {tab !== 'Pagos' && (
                        <button onClick={() => abrir('Entrega')}>
                          Programar entrega
                        </button>
                      )}
                      {tab !== 'Entregas' && (
                        <button onClick={() => abrir('Pago')}>
                          Programar pago
                        </button>
                      )}
                    </>
                  )}
                  <button className="primary" onClick={() => editar()}>
                    <Plus size={16} />
                    Nuevo proveedor
                  </button>
                </>
              )}
            </div>
            {!d.proveedores.length ? (
              <p>
                Registra un proveedor con su nombre para empezar. Puedes seguir
                vendiendo sin configurar esta agenda.
              </p>
            ) : tab === 'Proveedores' ? (
              d.proveedores.map((p) => (
                <div key={p.id} className="row flex-wrap">
                  <div>
                    <b>{p.nombre}</b>
                    <p>
                      {p.contacto} {p.telefono}
                    </p>
                    <small>{p.notas}</small>
                  </div>
                  <button onClick={() => editar(p)}>Editar</button>
                </div>
              ))
            ) : tab === 'Resumen' ? (
              <>
                {lista(r.hoy)}
                <h2 className="mt-5">Pendientes de días anteriores</h2>
                {lista(filas.filter((t) => t.fecha < d.hoy))}
                <h2 className="mt-5">Próximas entregas y pagos</h2>
                {lista(filas.filter((t) => t.fecha > d.hoy).slice(0, 8))}
              </>
            ) : (
              <>
                {tab !== 'Historial' && (
                  <div className="stock-tabs">
                    {['', 'Hoy', 'Atrasados', 'Próximos'].map((x) => (
                      <button
                        key={x}
                        aria-pressed={filtro === x}
                        onClick={() => filtrar(x)}
                      >
                        {x || 'Todos'}
                      </button>
                    ))}
                  </div>
                )}
                {lista(filas)}
              </>
            )}
          </section>
        </>
      )}
    </fieldset>
  )
}
