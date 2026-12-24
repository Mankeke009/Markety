import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { api } from '../../compartido/api'
import { FilaAgenda, type EntregaCaja } from './ListaAgenda'

type Agenda = { hoy: string; entregas: EntregaCaja[] }

export function EntregasCaja() {
  const [datos, setDatos] = useState<Agenda>()
  const [error, setError] = useState('')
  const [cargando, esperar] = useState(true)
  const [vista, elegir] = useState(0)
  async function cargar() {
    esperar(true)
    setError('')
    try {
      setDatos(await api<Agenda>('proveedores/entregas'))
    } catch (e) {
      setDatos(undefined)
      setError((e as Error).message)
    } finally {
      esperar(false)
    }
  }
  useEffect(() => {
    void cargar()
  }, [])
  const hoy = datos?.hoy ?? ''
  const entregas = datos?.entregas ?? []
  const grupos = [
    {
      titulo: 'Hoy',
      filas: entregas.filter((e) => e.fecha === hoy),
      vacio: 'No quedan entregas pendientes para hoy.',
    },
    {
      titulo: 'Atrasadas',
      filas: entregas.filter((e) => e.fecha < hoy),
      vacio: 'No hay entregas atrasadas.',
    },
    {
      titulo: 'Próximas',
      filas: entregas.filter((e) => e.fecha > hoy),
      vacio: 'No hay próximas entregas programadas.',
    },
  ]
  const grupo = grupos[vista]
  return (
    <fieldset className="commerce proveedores" aria-busy={cargando}>
      <section>
        <div className="flex items-center gap-2 flex-wrap mb-4">
          <h2 className="mr-auto">Entregas pendientes</h2>
          <button disabled={cargando} onClick={cargar}>
            <RefreshCw size={16} />
            {cargando ? 'Consultando…' : 'Actualizar'}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {datos && (
          <>
            <div
              className="stock-tabs"
              role="group"
              aria-label="Filtrar entregas"
            >
              {grupos.map((g, i) => (
                <button
                  key={g.titulo}
                  aria-pressed={vista === i}
                  onClick={() => elegir(i)}
                >
                  {g.titulo} · {g.filas.length}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              {!grupo.filas.length && <p className="py-3">{grupo.vacio}</p>}
              {grupo.filas.map((t) => (
                <FilaAgenda key={t.id} t={t} nombre={t.proveedor} hoy={hoy} />
              ))}
            </div>
          </>
        )}
      </section>
    </fieldset>
  )
}
