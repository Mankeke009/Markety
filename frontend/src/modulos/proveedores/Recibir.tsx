import { useLista, type Product } from '../../compartido/comercio'
import { Recepciones } from '../inventario/Recepciones'
export function Recibir({
  nombre,
  dia,
  actuar,
}: {
  nombre: string
  dia: string
  actuar: (datos: object) => Promise<void>
}) {
  const { items, error } = useLista<Product>('products')
  if (error) return <p role="alert">{error}</p>
  return (
    <Recepciones
      items={items}
      day={dia}
      receiving
      changed={async () => {}}
      entrega={{
        nombre,
        guardar: (recepcion) => actuar({ accion: 'Recibida', recepcion }),
      }}
    />
  )
}
