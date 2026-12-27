import { Plus, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { importeLinea } from '../../../compartido/unidades'
import { pesos } from '../../../compartido/comercio'
import type { SaleDraft } from './usarVenta'

export function PestanasVenta({ sale }: { sale: SaleDraft }) {
  const selected = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [sale.id])
  return (
    <div className="sale-tabs" role="group" aria-label="Ventas abiertas">
      <div className="tab-strip">
        {sale.tabs.map((tab) => {
          const total =
            tab.cart.reduce(
              (sum, l) => sum + importeLinea(l.price, l.quantity, l.unit),
              0,
            ) -
            Number(tab.discount) -
            (tab.oferta?.ahorro ?? 0)
          return (
            <button
              key={tab.id}
              ref={sale.id === tab.id ? selected : null}
              type="button"
              aria-pressed={sale.id === tab.id}
              aria-label={'Venta ' + tab.id}
              disabled={sale.busy}
              onClick={() => sale.select(tab.id)}
            >
              Venta {tab.id}{' '}
              <small>
                {tab.cart.length ? (tab.oferta ? pesos(total) : '…') : 'Vacía'}
              </small>
            </button>
          )
        })}
      </div>
      <button type="button" disabled={sale.busy} onClick={sale.create}>
        <Plus size={17} />
        Nueva venta
      </button>
      {sale.tabs.length > 1 && (
        <button
          type="button"
          disabled={sale.busy}
          aria-label={'Cerrar venta ' + sale.id}
          title="Cerrar pestaña actual"
          onClick={sale.close}
        >
          <X size={18} />
        </button>
      )}
    </div>
  )
}
