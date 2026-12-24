import { FieldError, type Errors } from '../../compartido/api'

export const pinValido = (clave: string) => /^[0-9]{4,128}$/.test(clave)
export function leerCredenciales(
  data: FormData,
  setup: boolean,
  admin = false,
) {
  const username = String(data.get('username') ?? '')
  const password = String(data.get('password') ?? '')
  const issues: Errors = {}
  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username))
    issues.username =
      'Usa de 3 a 32 letras sin tildes, números, puntos o guiones. Sin espacios.'
  if (
    !(admin && pinValido(password)) &&
    ([...password.trim()].length < 12 || [...password].length > 128)
  )
    issues.password = admin
      ? 'Usa un PIN de 4 a 128 dígitos o una contraseña de 12 a 128 caracteres.'
      : 'Usa entre 12 y 128 caracteres. Los espacios al principio y al final no cuentan para el mínimo.'
  if (setup && (!data.get('repeat') || password !== data.get('repeat')))
    issues.repeat = 'Repite exactamente la misma contraseña.'
  if (Object.keys(issues).length) throw new FieldError(issues)
  return { username, password }
}
