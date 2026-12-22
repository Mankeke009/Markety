import { attrs, errorFor } from '../../shared/ui/fields'
import type { Errors } from '../../shared/api'
export function Credentials({
  setup,
  errors,
}: {
  setup: boolean
  errors: Errors
}) {
  return (
    <>
      <small>
        {setup
          ? 'Elige tus propios datos. Ejemplo de formato: tienda_sur y Feria!Verde2026. Usa una contraseña distinta.'
          : 'Ingresa tu usuario y contraseña. Si eres empleado, pide tu cuenta al administrador.'}
      </small>
      <label>
        Usuario
        <input
          {...attrs('username', errors)}
          aria-label="Usuario"
          required
          autoComplete="username"
          placeholder="Ej. tienda_sur"
        />
        {errorFor('username', errors)}
      </label>
      <label>
        Contraseña
        <input
          {...attrs('password', errors)}
          required
          type="password"
          autoComplete={setup ? 'new-password' : 'current-password'}
          placeholder="Mínimo 12 caracteres"
        />
        {errorFor('password', errors)}
      </label>
      {setup && (
        <label>
          Repite la contraseña
          <input
            {...attrs('repeat', errors)}
            type="password"
            autoComplete="new-password"
            required
          />
          {errorFor('repeat', errors)}
        </label>
      )}
    </>
  )
}
