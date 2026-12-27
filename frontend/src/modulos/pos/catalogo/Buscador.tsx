import type { RefObject } from 'react'
import { Search, ChevronDown } from 'lucide-react'
import { coincide, pesos, type Product } from '../../../compartido/comercio'
import { sufijoPrecio } from '../../../compartido/unidades'
import { IndicadorStock } from './IndicadorStock'

type Props = {
  admin: boolean
  items: Product[]
  scanner: RefObject<HTMLInputElement | null>
  q: string
  search: (value: string) => void
  catalog: boolean
  expand: (value: boolean) => void
  say: (message: string) => void
  add: (item: Product) => void
  editing: (item: Product | null) => void
}
export function Buscador({
  admin,
  items,
  scanner,
  q,
  search,
  catalog,
  expand,
  say,
  add,
  editing,
}: Props) {
  const matches = items.filter((p) => coincide(p, q))
  function scan() {
    if (!q.trim()) return
    const hit = items.find((p) => p.code === q.trim())
    if (hit) add(hit)
    else
      say(
        matches.length
          ? 'El código debe coincidir completo. También puedes elegir de la lista.'
          : 'Código no encontrado.',
      )
  }

  return (
    <div className="picker">
      <div className="searchline">
        <Search size={18} />
        <button
          className="browse"
          aria-expanded={catalog || !!q}
          onClick={() => {
            if (catalog || q) {
              expand(false)
              search('')
            } else expand(true)
            scanner.current?.focus()
          }}
        >
          Productos <ChevronDown size={16} />
        </button>
      </div>
      <input
        ref={scanner}
        autoFocus
        type="search"
        aria-label="Buscar producto"
        placeholder="Escanea un código o busca por nombre"
        value={q}
        onChange={(e) => {
          search(e.target.value)
          expand(false)
          say('')
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            search('')
            expand(false)
          }
          if (e.key === 'Enter') {
            e.preventDefault()
            scan()
          }
        }}
      />
      {(catalog || q) && (
        <div className="matches">
          {admin && q && !items.some((p) => p.code === q.trim()) && (
            <button onClick={() => editing(null)}>
              Registrar nuevo producto
            </button>
          )}
          {!matches.length && <small>Sin coincidencias</small>}
          {!items.length && (
            <p className="my-4">
              El administrador debe agregar productos en Inventario.
            </p>
          )}
          <div className="catalog">
            {matches.slice(0, 60).map((p) => (
              <div key={p.id} className="flex items-center gap-1">
                <button
                  className="row w-full text-left"
                  disabled={!p.untracked && !p.stock}
                  onClick={() => add(p)}
                >
                  <span>
                    {p.name} {p.oferta && <small>· OFERTA</small>}
                    <br />
                    <small>
                      {p.code} · <IndicadorStock item={p} />
                    </small>
                  </span>
                  <b>
                    {pesos(p.price)}
                    {sufijoPrecio(p.unit)}
                  </b>
                </button>
                {admin && (
                  <button
                    aria-label={'Editar ' + p.name}
                    onClick={() => editing(p)}
                  >
                    Editar
                  </button>
                )}
              </div>
            ))}
            {matches.length > 60 && (
              <small>Mostrando 60 resultados. Escribe para filtrar.</small>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
