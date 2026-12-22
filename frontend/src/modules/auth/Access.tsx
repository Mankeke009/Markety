import { Store } from 'lucide-react'
import type { SessionView } from '../../app/useSession'
import { Submit } from '../../shared/ui/Submit'
import { Settings } from '../business/Settings'
import { Credentials } from './Credentials'

export function Access({ session }: { session: SessionView }) {
  const {
    state,
    step,
    submit,
    clear,
    busy,
    draft,
    set,
    errors,
    message,
    back,
  } = session
  if (!state) return null
  return (
    <main className="grid place-items-center min-h-screen">
      <section
        className={
          state.setup && step === 1 ? 'w-full max-w-2xl' : 'w-full max-w-md'
        }
      >
        <Store size={32} />
        <small>
          {state.setup
            ? 'Configuración inicial · Paso ' + step + ' de 2'
            : 'Acceso local'}
        </small>
        <h1>
          {state.setup
            ? step === 1
              ? 'Registra tu negocio'
              : 'Crea tu administrador'
            : 'Iniciar sesión'}
        </h1>
        {!state.setup && (
          <p className="mb-4">
            Usa tu cuenta de administrador o empleado. Los permisos se aplican
            al ingresar.
          </p>
        )}
        <form onSubmit={submit} noValidate onInput={clear}>
          <fieldset disabled={busy} className="grid gap-4 min-w-0">
            {state.setup && step === 1 ? (
              <>
                <small>
                  El nombre comercial es obligatorio. Puedes completar el resto
                  más adelante.
                </small>
                <Settings value={draft} set={set} errors={errors} />
              </>
            ) : (
              <Credentials setup={!!state.setup} errors={errors} />
            )}
          </fieldset>
          {message && <p role="alert">{message}</p>}
          <div className="flex justify-end gap-2">
            {state.setup && step === 2 && (
              <button disabled={busy} type="button" onClick={back}>
                Volver
              </button>
            )}
            <Submit
              busy={busy}
              label={
                state.setup
                  ? step === 1
                    ? 'Continuar'
                    : 'Crear cuenta'
                  : 'Ingresar'
              }
            />
          </div>
        </form>
      </section>
    </main>
  )
}
