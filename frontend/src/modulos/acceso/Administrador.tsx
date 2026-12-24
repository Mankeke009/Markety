import { pinValido } from './validaciones'
import { useState, useRef, type FormEvent } from 'react'
import { api, FieldError } from '../../compartido/api'
import type { SessionView } from '../../app/usarSesion'

type Props = { session: SessionView }
export function ModoAdministrador({ session }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function unlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    try {
      await session.unlock(
        String(new FormData(e.currentTarget).get('password')),
      )
    } catch (err) {
      setError(
        err instanceof FieldError
          ? err.fields.password || err.message
          : (err as Error).message,
      )
    } finally {
      setBusy(false)
    }
  }
  if (session.state?.role === 'admin')
    return (
      <button className="ml-auto shrink-0" onClick={session.logout}>
        Bloquear administración
      </button>
    )
  return (
    <>
      <button
        className="ml-auto shrink-0"
        onClick={() => {
          setError('')
          dialog.current?.showModal()
        }}
      >
        Modo administrador
      </button>
      <dialog
        className="m-auto w-full max-w-md rounded-xl"
        ref={dialog}
        onClose={(e) => e.currentTarget.querySelector('form')?.reset()}
      >
        <section>
          <h2>Modo administrador</h2>
          <form className="grid gap-3" onSubmit={unlock}>
            <small>
              El acceso no vence por tiempo. Usa «Bloquear administración» al
              terminar.
            </small>
            <label>
              Contraseña
              <input
                type="password"
                name="password"
                required
                maxLength={128}
                autoComplete="off"
                aria-invalid={!!error}
                onInput={() => setError('')}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button disabled={busy} className="primary">
              Desbloquear
            </button>
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancelar
            </button>
          </form>
        </section>
      </dialog>
    </>
  )
}

export function CambiarClave({ session }: Props) {
  const [error, setError] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const password = String(data.get('password'))
    if (
      (!pinValido(password) && [...password.trim()].length < 12) ||
      password !== data.get('repeat')
    )
      return setError(
        'Usa un PIN de al menos 4 dígitos o una contraseña de 12 caracteres o más. Repítela exactamente.',
      )
    try {
      await api('admin/password', { current: data.get('current'), password })
      session.logout()
    } catch (err) {
      setError((err as Error).message)
    }
  }
  return (
    <details className="mt-4">
      <summary>Cambiar contraseña de administración</summary>
      <form className="grid gap-3 mt-3" onSubmit={submit}>
        <label>
          Contraseña actual
          <input
            type="password"
            name="current"
            required
            autoComplete="current-password"
          />
        </label>
        <label>
          Nueva contraseña o PIN (mínimo 4 dígitos)
          <input
            type="password"
            name="password"
            required
            minLength={4}
            maxLength={128}
            autoComplete="new-password"
          />
        </label>
        <label>
          Repite la nueva contraseña
          <input
            type="password"
            name="repeat"
            required
            autoComplete="new-password"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary">Cambiar contraseña y volver a venta</button>
      </form>
    </details>
  )
}
