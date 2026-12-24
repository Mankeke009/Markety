import type { Business } from '../modulos/configuracion/modelo'
export type State = {
  demo?: boolean
  setup?: boolean
  business?: Business
  username?: string
  date?: string
  role?: 'admin' | 'employee'
}

export type Errors = Record<string, string>
export class FieldError extends Error {
  constructor(public fields: Errors) {
    super('Revisa los campos indicados.')
  }
}
const tab = crypto.randomUUID()
export async function api<T = State>(path: string, body?: unknown): Promise<T> {
  const res = await fetch('/api/' + path, {
    method: body ? (path === 'business' ? 'PUT' : 'POST') : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-POS': 'local',
      'X-Markety-Tab': tab,
    },
    body: JSON.stringify(body),
  }).catch(() => {
    throw Error('No se pudo conectar al servicio local.')
  })
  const data = await res
    .json()
    .catch(() => ({ detail: 'Respuesta inesperada del servicio.' }))
  if (res.status === 401 && path !== 'login') window.location.reload()
  if (data.fields && Object.keys(data.fields).length)
    throw new FieldError(data.fields)
  if ([404, 405].includes(res.status) && path === 'stock-limits')
    throw Error(
      'El servidor no reconoce los límites generales. Termina las ventas pendientes, reinicia Markety con el mismo perfil y vuelve a iniciar sesión.',
    )
  if ([404, 405].includes(res.status) && path === 'validate-business')
    throw Error(
      'El servidor necesita actualizarse. Detén el servicio con Ctrl + C, ejecuta iniciar.cmd y vuelve a pulsar Continuar sin recargar esta página.',
    )
  if (!res.ok || data.detail) throw Error(data.detail)
  return data
}
