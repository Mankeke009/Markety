import { atributos, errorCampo } from '../../compartido/controles/campos'
import type { Errors } from '../../compartido/api'
export function Credenciales({
  administrador,
  setup,
  errors,
}: {
  administrador?: boolean
  setup: boolean
  errors: Errors
}) {
  return (
    <>
      <small>
        {administrador
          ? 'Entrarás directo a vender. Esta clave protege los ajustes y las funciones administrativas. Usa un PIN de 4 a 128 dígitos o una contraseña de 12 a 128 caracteres.'
          : setup
            ? 'Elige tus propios datos. Ejemplo de formato: tienda_sur y Feria!Verde2026. Usa una contraseña distinta.'
            : 'Ingresa tu usuario y contraseña. Si eres empleado, pide tu cuenta al administrador.'}
      </small>
      {administrador ? (
        <input type="hidden" name="username" value="admin" />
      ) : (
        <label>
          Usuario
          <input
            {...atributos('username', errors)}
            aria-label="Usuario"
            required
            autoComplete="username"
            placeholder="Ej. tienda_sur"
          />
          {errorCampo('username', errors)}
        </label>
      )}
      <label>
        Contraseña
        <input
          {...atributos('password', errors)}
          required
          type="password"
          autoComplete={setup ? 'new-password' : 'current-password'}
          placeholder={
            administrador
              ? 'PIN desde 4 dígitos o contraseña larga'
              : 'Mínimo 12 caracteres'
          }
        />
        {errorCampo('password', errors)}
      </label>
      {setup && (
        <label>
          Repite la contraseña
          <input
            {...atributos('repeat', errors)}
            type="password"
            autoComplete="new-password"
            required
          />
          {errorCampo('repeat', errors)}
        </label>
      )}
    </>
  )
}
