import { useState, type FormEvent } from 'react'
import { api, FieldError, type Errors } from '../../shared/api'
import { useList } from '../../shared/commerce'
import { Credentials } from '../auth/Credentials'
import { readCredentials } from '../auth/validate'

type Account = { id: number; username: string; active: boolean; role: string }
export function Users() {
  const { items, refresh, error } = useList<Account>('users')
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
      void change('users', readCredentials(new FormData(form), true), form)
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
          <Credentials setup errors={errors} />
          <button className="primary" disabled={busy}>
            Crear empleado
          </button>
        </form>
      </section>
    </div>
  )
}
