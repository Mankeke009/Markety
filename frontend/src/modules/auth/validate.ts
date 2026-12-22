import { FieldError, type Errors } from '../../shared/api'

export function readCredentials(data: FormData, setup: boolean) {
  const username = String(data.get('username') ?? '')
  const password = String(data.get('password') ?? '')
  const issues: Errors = {}
  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username))
    issues.username =
      'Usa de 3 a 32 letras sin tildes, números, puntos o guiones. Sin espacios.'
  if ([...password.trim()].length < 12 || [...password].length > 128)
    issues.password =
      'Usa entre 12 y 128 caracteres. Los espacios al principio y al final no cuentan para el mínimo.'
  if (setup && (!data.get('repeat') || password !== data.get('repeat')))
    issues.repeat = 'Repite exactamente la misma contraseña.'
  if (Object.keys(issues).length) throw new FieldError(issues)
  return { username, password }
}
