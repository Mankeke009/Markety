import { RecorteLogo } from './RecorteLogo'
import { atributos, errorCampo } from '../../compartido/controles/campos'
import type { Errors } from '../../compartido/api'
import { keys, modules } from '../../app/navegacion'
import { colorTexto, type Business } from './modelo'
import { useState, type Dispatch, type SetStateAction } from 'react'
export function Configuracion({
  value: b,
  set,
  errors,
}: {
  value: Business
  set: Dispatch<SetStateAction<Business>>
  errors: Errors
}) {
  const [error, report] = useState('')
  const [recorte, recortar] = useState<{
    imagen: HTMLImageElement
    input: HTMLInputElement
  }>()
  const examples = {
    name: 'Minimarket Los Aromos',
    legal: 'Comercial Los Aromos SpA',
    rut: '12.345.678-5',
    address: 'Av. Central 123, Santiago',
    phone: '+56 9 1234 5678',
    email: 'contacto@ejemplo.cl',
    receipt: 'Gracias por tu compra',
  }
  const fields = {
    name: 'Nombre comercial *',
    legal: 'Razón social',
    rut: 'RUT',
    address: 'Dirección',
    phone: 'Teléfono',
    email: 'Correo electrónico',
    receipt: 'Pie del comprobante interno',
  }
  return (
    <div className="grid grid-cols-2 gap-4">
      {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
        <label key={k}>
          {fields[k]}
          <input
            {...atributos(k, errors)}
            placeholder={'Ej. ' + examples[k]}
            value={b[k]}
            required={k === 'name'}
            minLength={k === 'name' ? 2 : undefined}
            maxLength={k === 'name' ? 60 : k === 'phone' ? 25 : 200}
            type={k === 'email' ? 'email' : 'text'}
            pattern={
              k === 'rut' ? String.raw`[0-9.]{6,10}\-?[0-9kK]` : undefined
            }
            onChange={(e) => set({ ...b, [k]: e.target.value })}
          />
          {errorCampo(k, errors)}
        </label>
      ))}
      <label>
        IVA de referencia (%)
        <input
          {...atributos('tax', errors)}
          type="number"
          required
          min="0"
          max="100"
          value={Number.isNaN(b.tax) ? '' : b.tax}
          onChange={(e) => set({ ...b, tax: e.target.valueAsNumber })}
        />
        {errorCampo('tax', errors)}
      </label>
      <label>
        Color principal
        <input
          type="color"
          value={b.color}
          onChange={(e) => set({ ...b, color: e.target.value })}
        />
      </label>
      <label>
        Color secundario
        <input
          type="color"
          value={b.accent}
          onChange={(e) => set({ ...b, accent: e.target.value })}
        />
      </label>
      <div>
        <label>
          Color de barra lateral
          <input
            type="color"
            value={b.sidebar || b.color}
            onChange={(e) => set({ ...b, sidebar: e.target.value })}
          />
        </label>
        <button type="button" onClick={() => set({ ...b, sidebar: '' })}>
          Usar color principal
        </button>
      </div>
      <div>
        <label>
          Texto e iconos de la barra
          <input
            type="color"
            value={b.sidebar_text || colorTexto(b.sidebar || b.color)}
            onChange={(e) => set({ ...b, sidebar_text: e.target.value })}
          />
        </label>
        <button type="button" onClick={() => set({ ...b, sidebar_text: '' })}>
          Contraste automático
        </button>
        {b.sidebar_text &&
          colorTexto(b.sidebar || b.color, b.sidebar_text) !==
            b.sidebar_text && (
            <small>Se ajustó el contraste para facilitar la lectura.</small>
          )}
      </div>
      <label className="col-span-2">
        Logo opcional · PNG o JPEG de hasta 1 MB
        <input
          {...atributos('logo', error ? { logo: error } : errors)}
          type="file"
          accept="image/png,image/jpeg"
          onChange={async (e) => {
            const input = e.target
            const file = e.target.files?.[0]
            input.setCustomValidity('')
            report('')
            if (!file) return
            function invalid(text: string) {
              input.setCustomValidity(text)
              report(text)
            }
            if (
              file.size > 1024 * 1024 ||
              !['image/png', 'image/jpeg'].includes(file.type)
            ) {
              invalid('Elige un archivo PNG o JPEG de hasta 1 MB.')
              return
            }
            input.setCustomValidity('Espera a que termine de cargar el logo.')
            const reader = new FileReader()
            const imagen = new Image()
            const fallo = () => {
              if (input.files?.[0] === file)
                invalid('No se pudo abrir la imagen. Elige otro PNG o JPEG.')
            }
            imagen.onload = () => {
              if (input.files?.[0] === file) recortar({ imagen, input })
            }
            imagen.onerror = fallo
            reader.onload = () => {
              imagen.src = String(reader.result)
            }
            reader.onerror = fallo
            reader.readAsDataURL(file)
          }}
        />
        {errorCampo('logo', error ? { logo: error } : errors)}
      </label>
      {recorte && (
        <RecorteLogo
          imagen={recorte.imagen}
          cerrar={(logo) => {
            recorte.input.setCustomValidity('')
            recorte.input.value = ''
            if (logo) set((prev) => ({ ...prev, logo }))
            recortar(undefined)
          }}
        />
      )}
      {(b.logo || error) && (
        <button
          type="button"
          onClick={(e) => {
            const input = e.currentTarget.form!.elements.namedItem(
              'logo',
            ) as HTMLInputElement
            input.value = ''
            input.setCustomValidity('')
            report('')
            set({ ...b, logo: '' })
            input.dispatchEvent(new Event('input', { bubbles: true }))
          }}
        >
          {b.logo && (
            <img className="size-9 object-contain" src={b.logo} alt="Logo" />
          )}
          Quitar logo
        </button>
      )}
      <label>
        <input
          type="checkbox"
          checked={b.dark}
          onChange={() => set({ ...b, dark: !b.dark })}
        />{' '}
        Tema oscuro
      </label>
      {b.modules.includes('proveedores') && (
        <label className="col-span-2">
          <input
            type="checkbox"
            checked={!!b.avisos}
            onChange={(e) => set({ ...b, avisos: e.target.checked })}
          />{' '}
          Mostrar avisos de proveedores en el punto de venta del administrador
        </label>
      )}
      <h2 className="col-span-2">Módulos habilitados</h2>
      {keys.map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={b.modules.includes(k)}
            onChange={(e) =>
              set({
                ...b,
                modules: e.target.checked
                  ? [...b.modules, k]
                  : b.modules.filter((m) => m !== k),
              })
            }
          />{' '}
          {modules[k][0]}
        </label>
      ))}
    </div>
  )
}
