import { useState } from 'react'
import { api } from '../../compartido/api'
import {
  useLista,
  pesos,
  coincide,
  type Product,
} from '../../compartido/comercio'

const tipos = {
  precio: 'Precio especial',
  porcentaje: 'Descuento porcentual',
  cantidad: 'Promoción por cantidad',
}
type Plan = {
  id?: number
  version: number
  nombre: string
  tipo: keyof typeof tipos
  valor: number
  cantidad: number
  repetir: boolean
  productos: number[]
  desde: string
  hasta: string
  activa: boolean
  estado?: string
}
const nuevo = (p?: Product): Plan => ({
  version: 0,
  nombre: '',
  tipo: 'precio',
  valor: 0,
  cantidad: 2,
  repetir: true,
  productos: p ? [p.id] : [],
  desde: '',
  hasta: '',
  activa: true,
})
const descripcion = (p: Plan) =>
  p.tipo === 'cantidad'
    ? p.cantidad + ' por ' + pesos(p.valor)
    : p.tipo === 'porcentaje'
      ? p.valor + ' % de descuento'
      : pesos(p.valor)
const fecha = (dia: string) => dia.split('-').reverse().join('/')
export function Ofertas({
  productos,
  admin,
  inicial,
  actualizar,
}: {
  productos: Product[]
  admin: boolean
  inicial?: Product
  actualizar: () => Promise<void>
}) {
  const { items, error, refresh } = useLista<Plan>('ofertas')
  const [plan, editar] = useState<Plan | undefined>(() =>
    inicial ? nuevo(inicial) : undefined,
  )
  const [q, buscar] = useState('')
  const [filtro, filtrar] = useState('')
  const [mensaje, avisar] = useState('')
  const [busy, esperar] = useState(false)
  const [pagina, paginar] = useState(0)
  function abrir(p?: Plan) {
    editar(p)
    buscar('')
    paginar(0)
    avisar('')
  }
  function cambiar(parte: Partial<Plan>) {
    if (plan) editar({ ...plan, ...parte })
    avisar('')
  }
  function asociados(p: Plan) {
    return productos.filter((i) => p.productos.includes(i.id))
  }
  async function guardar(p: Plan) {
    if (busy) return
    if (!p.productos.length || p.nombre.trim().length < 2)
      return avisar('Escribe un nombre y selecciona al menos un producto.')
    if (
      p.activa &&
      asociados(p).some(
        (i) =>
          p.tipo !== 'porcentaje' &&
          p.valor >= i.price * (p.tipo === 'cantidad' ? p.cantidad : 1),
      )
    )
      return avisar(
        'La oferta debe rebajar el precio habitual de cada producto.',
      )
    if (p.hasta && p.desde > p.hasta)
      return avisar('Revisa las fechas de la oferta.')
    if (
      p.activa &&
      p.tipo === 'cantidad' &&
      !p.repetir &&
      p.productos.length < p.cantidad
    )
      return avisar('Selecciona más productos o permite repetir.')
    if (
      p.activa &&
      p.tipo === 'cantidad' &&
      asociados(p).some((i) => i.unit === 'kg')
    )
      return avisar(
        'Las promociones por cantidad son para productos por unidad.',
      )
    esperar(true)
    try {
      const { id, estado, ...data } = p
      await api(id ? 'ofertas/' + id : 'ofertas', data)
      await Promise.all([refresh(), actualizar()])
      abrir()
      filtrar('')
    } catch (e) {
      avisar((e as Error).message)
    } finally {
      esperar(false)
    }
  }
  const resultados = productos.filter(
    (i) => coincide(i, q) && !plan?.productos.includes(i.id),
  )
  const grupo = plan?.tipo === 'cantidad'
  const lista = items.filter(
    (p) =>
      (!filtro || p.estado === filtro) &&
      (p.nombre.toLowerCase().includes(q.toLowerCase()) ||
        asociados(p).some((i) => coincide(i, q))),
  )
  return (
    <section className="panel-ofertas">
      <fieldset disabled={busy}>
        {!plan ? (
          <>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="mr-auto">Ofertas y promociones</h2>
              <button className="primary" onClick={() => abrir(nuevo())}>
                Nueva oferta
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 my-3">
              <label>
                Buscar oferta o producto
                <input
                  type="search"
                  placeholder="Nombre o código"
                  value={q}
                  onChange={(e) => buscar(e.target.value)}
                />
              </label>
              <label>
                Estado
                <select
                  value={filtro}
                  onChange={(e) => filtrar(e.target.value)}
                >
                  <option value="">Todos</option>
                  {['Activa', 'Programada', 'Finalizada', 'Desactivada'].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
              </label>
            </div>
            {!lista.length && (
              <p className="py-4">No hay ofertas para esta vista.</p>
            )}
            {lista.map((p) => (
              <div className="row flex-wrap gap-3" key={p.id}>
                <div className="flex-1 min-w-48 break-words">
                  <b>
                    {p.nombre} · {descripcion(p)}
                  </b>
                  <p>
                    {asociados(p)
                      .map((i) => i.name)
                      .join(', ')}
                  </p>
                  <small>
                    {p.estado} · {p.desde ? fecha(p.desde) : 'Sin inicio fijo'}{' '}
                    — {p.hasta ? fecha(p.hasta) : 'Sin término'}
                  </small>
                </div>
                <button onClick={() => abrir(p)}>Editar oferta</button>
                {p.activa && (
                  <button onClick={() => guardar({ ...p, activa: false })}>
                    Desactivar
                  </button>
                )}
              </div>
            ))}
          </>
        ) : (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              void guardar(plan)
            }}
          >
            <h2>{plan.id ? 'Editar oferta' : 'Nueva oferta'}</h2>
            <label>
              Nombre de la oferta
              <input
                required
                minLength={2}
                maxLength={80}
                value={plan.nombre}
                onChange={(e) => cambiar({ nombre: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label>
                Tipo de oferta
                <select
                  value={plan.tipo}
                  onChange={(e) =>
                    cambiar({ tipo: e.target.value as Plan['tipo'], valor: 0 })
                  }
                >
                  {Object.entries(tipos).map(([k, v]) => (
                    <option value={k} key={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {plan.tipo === 'porcentaje'
                  ? 'Descuento (%)'
                  : grupo
                    ? 'Precio del grupo (CLP)'
                    : 'Precio especial (CLP)'}
                <input
                  required
                  type="number"
                  min={1}
                  max={plan.tipo === 'porcentaje' ? 99 : 999999999}
                  value={plan.valor || ''}
                  onChange={(e) => cambiar({ valor: Number(e.target.value) })}
                />
              </label>
              {grupo && (
                <>
                  <label>
                    Cantidad por grupo
                    <input
                      required
                      min={2}
                      max={100}
                      type="number"
                      value={plan.cantidad || ''}
                      onChange={(e) =>
                        cambiar({ cantidad: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="opcion-precio">
                    <input
                      type="checkbox"
                      checked={plan.repetir}
                      onChange={(e) => cambiar({ repetir: e.target.checked })}
                    />{' '}
                    Permitir repetir productos
                  </label>
                </>
              )}
              <label>
                Desde (opcional)
                <input
                  type="date"
                  value={plan.desde}
                  onChange={(e) => cambiar({ desde: e.target.value })}
                />
              </label>
              <label>
                Hasta inclusive (opcional)
                <input
                  type="date"
                  min={plan.desde}
                  value={plan.hasta}
                  onChange={(e) => cambiar({ hasta: e.target.value })}
                />
              </label>
            </div>
            <label className="opcion-precio">
              <input
                type="checkbox"
                checked={plan.activa}
                onChange={(e) => cambiar({ activa: e.target.checked })}
              />{' '}
              Activar oferta
            </label>
            <h2>Productos participantes · {plan.productos.length}</h2>
            {grupo && (
              <small>
                El ahorro y la utilidad por unidad son estimaciones con el
                precio promedio del grupo. Solo se aplica al completar el grupo.
              </small>
            )}
            {asociados(plan).map((i) => {
              const precio =
                plan.tipo === 'porcentaje'
                  ? Math.max(
                      1,
                      Math.round((i.price * (100 - plan.valor)) / 100),
                    )
                  : grupo
                    ? Math.round(plan.valor / (plan.cantidad || 1))
                    : plan.valor
              return (
                <div className="row" key={i.id}>
                  <div>
                    <b>
                      {i.name} · {pesos(i.price)}
                      {i.unit === 'kg' ? ' / kg' : ''}
                    </b>
                    {plan.valor > 0 && (
                      <p>
                        Oferta {pesos(precio)} · Ahorro{' '}
                        {pesos(i.price - precio)}{' '}
                        {admin &&
                          (i.cost == null
                            ? '· Sin costo registrado'
                            : '· Utilidad ' + pesos(precio - i.cost))}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      cambiar({
                        productos: plan.productos.filter((id) => id !== i.id),
                      })
                    }
                  >
                    Quitar
                  </button>
                </div>
              )
            })}
            <label>
              Buscar producto por nombre o código
              <input
                type="search"
                value={q}
                onChange={(e) => {
                  buscar(e.target.value)
                  paginar(0)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.preventDefault()
                }}
              />
            </label>
            <div className="max-h-44 overflow-auto grid gap-1">
              {resultados.slice(0, 20 + pagina * 20).map((i) => (
                <button
                  key={i.id}
                  type="button"
                  disabled={grupo && i.unit === 'kg'}
                  onClick={() => {
                    cambiar({ productos: [...plan.productos, i.id] })
                    buscar('')
                  }}
                >
                  Añadir {i.name} · {i.code} · {pesos(i.price)}
                  {i.unit === 'kg' ? ' / kg' : ''}
                </button>
              ))}
              {resultados.length > 20 + pagina * 20 && (
                <button type="button" onClick={() => paginar(pagina + 1)}>
                  Ver más
                </button>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => abrir()}>
                Cancelar
              </button>
              <button className="primary">Guardar oferta</button>
            </div>
          </form>
        )}
        {(error || mensaje) && <p role="alert">{mensaje || error}</p>}
      </fieldset>
    </section>
  )
}
