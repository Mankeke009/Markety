import type { Ficha } from './modelo'
import { leer, type Guardar } from './Formularios'
export function Directorio({
  ficha,
  guardar,
}: {
  ficha?: Ficha
  guardar: Guardar
}) {
  return (
    <form
      onSubmit={(e) => {
        const datos = leer(e)
        void guardar(ficha ? '/ficha/' + ficha.id : '', datos)
      }}
    >
      <h2>{ficha ? 'Editar proveedor' : 'Nuevo proveedor'}</h2>
      <div className="supply-grid">
        <label>
          Nombre comercial
          <input
            name="nombre"
            required
            maxLength={100}
            defaultValue={ficha?.nombre}
          />
        </label>
        <label>
          RUT (opcional)
          <input name="rut" maxLength={15} defaultValue={ficha?.rut} />
        </label>
      </div>
      <div className="supply-grid">
        <label>
          Contacto
          <input
            name="contacto"
            maxLength={100}
            defaultValue={ficha?.contacto}
          />
        </label>
        <label>
          Teléfono
          <input
            type="tel"
            name="telefono"
            maxLength={30}
            defaultValue={ficha?.telefono}
          />
        </label>
      </div>
      <label>
        Dirección
        <input
          name="direccion"
          maxLength={150}
          defaultValue={ficha?.direccion}
        />
      </label>
      <label>
        Productos y condiciones de pago
        <input name="notas" maxLength={400} defaultValue={ficha?.notas} />
      </label>
      <button className="primary">Guardar proveedor</button>
    </form>
  )
}
