import { useState, type FormEvent } from 'react'
import { api, FieldError, type Errors } from '../../compartido/api'
import { useLista } from '../../compartido/comercio'
import { Credenciales } from '../acceso/Credenciales'
import { leerCredenciales } from '../acceso/validaciones'

type Account = { id: number; username: string; active: boolean; role: string }
export function Usuarios() {
  const { items, refresh, error } = useLista<Account>('users')
  const [message, say] = useState('')
  const [errors, mark] = useState<Errors>({})
  const [busy, wait] = useState(false)
  async function change(path: string, data: object, form?: HTMLFormElement) {
    wait(true)
    say('')
    mark({})
    try {
      await api(path, data)
      form?.reset()
      say(form ? 'Cuenta de empleado creada.' : 'Estado actualizado.')
      await refresh()
    } catch (e) {
      if (e instanceof FieldError) mark(e.fields)
      say((e as Error).message)
    } finally {
      wait(false)
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    try {
      void change('users', leerCredenciales(new FormData(form), true), form)
    } catch (e) {
      if (e instanceof FieldError) mark(e.fields)
    }
  }
  return (
    <div className="commerce split">
      <section>
        <h2>Cuentas del negocio</h2>
        <p>
          El empleado puede vender y consultar stock. Solo el administrador
          modifica precios, existencias y permisos.
        </p>
        {items.map((a) => (
          <div className="row" key={a.id}>
            <div>
              <b>{a.username}</b>
              <br />
              <small>
                {a.role === 'admin' ? 'Administrador' : 'Empleado'} ·{' '}
                {a.active ? 'Activo' : 'Inactivo'}
              </small>
            </div>
            {a.role === 'employee' && (
              <button
                disabled={busy}
                onClick={() => change('users/' + a.id + '/toggle', {})}
              >
                {a.active ? 'Desactivar' : 'Activar'}
              </button>
            )}
          </div>
        ))}
        {(error || message) && <p role="alert">{error || message}</p>}
      </section>
      <section>
        <h2>Nuevo empleado</h2>
        <form noValidate onSubmit={submit}>
          <Credenciales setup errors={errors} />
          <button className="primary" disabled={busy}>
            Crear empleado
          </button>
        </form>
      </section>
    </div>
  )
}
