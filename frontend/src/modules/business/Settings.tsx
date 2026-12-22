import { attrs, errorFor } from '../../shared/ui/fields'
import type { Errors } from '../../shared/api'
import { keys, modules } from '../../app/navigation'
import type { Business } from './model'
import { useState, type Dispatch, type SetStateAction } from 'react'
export function Settings({
  value: b,
  set,
  errors,
}: {
  value: Business
  set: Dispatch<SetStateAction<Business>>
  errors: Errors
}) {
  const [error, report] = useState('')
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
            {...attrs(k, errors)}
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
          {errorFor(k, errors)}
        </label>
      ))}
      <label>
        IVA de referencia (%)
        <input
          {...attrs('tax', errors)}
          type="number"
          required
          min="0"
          max="100"
          value={Number.isNaN(b.tax) ? '' : b.tax}
          onChange={(e) => set({ ...b, tax: e.target.valueAsNumber })}
        />
        {errorFor('tax', errors)}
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
      <label className="col-span-2">
        Logo · PNG o JPEG de hasta 210 KB y 1024 px
        <input
          {...attrs('logo', error ? { logo: error } : errors)}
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
              file.size > 215040 ||
              !['image/png', 'image/jpeg'].includes(file.type)
            ) {
              invalid('Revisa el tamaño y el formato del logo.')
              return
            }
            input.setCustomValidity('Espera a que termine de cargar el logo.')
            const reader = new FileReader()
            reader.onload = () => {
              if (input.files?.[0] === file) {
                input.setCustomValidity('')
                set((prev) => ({ ...prev, logo: String(reader.result) }))
              }
            }
            reader.onerror = () => invalid('No se pudo leer el archivo.')
            reader.readAsDataURL(file)
          }}
        />
        {errorFor('logo', error ? { logo: error } : errors)}
      </label>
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
