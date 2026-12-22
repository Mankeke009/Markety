import { useEffect, useState, type FormEvent } from 'react'
import { defaults } from '../modules/business/model'
import { api, FieldError, type Errors, type State } from '../shared/api'
import { readCredentials } from '../modules/auth/validate'

export function useSession() {
  const [state, load] = useState<State>()
  const [draft, set] = useState(defaults)
  const [route, go] = useState(location.hash.slice(1) || 'inicio')
  const [step, next] = useState(1)
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  const [errors, mark] = useState<Errors>({})
  function clear(e: FormEvent<HTMLFormElement>) {
    const key = (e.target as HTMLInputElement).name
    mark((prev) => {
      const copy = { ...prev }
      delete copy[key]
      return copy
    })
    say('')
  }
  async function run(action: () => Promise<void>) {
    wait(true)
    say('')
    mark({})
    try {
      await action()
    } catch (e) {
      if (e instanceof FieldError) {
        mark(e.fields)
        if (
          state?.setup &&
          Object.keys(e.fields).some((key) => key in defaults)
        )
          next(1)
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLInputElement>('input[aria-invalid=true]')
            ?.focus(),
        )
      } else say((e as Error).message)
    } finally {
      wait(false)
    }
  }
  async function refresh() {
    const s = await api('state')
    load(s)
    set(s.business || defaults)
  }
  useEffect(() => {
    void run(refresh)
    const change = () => {
      go(location.hash.slice(1) || 'inicio')
      say('')
      mark({})
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  const b = state?.business
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const data = new FormData(form)
    void run(async () => {
      if (b || (state?.setup && step === 1)) {
        const logo = form.elements.namedItem('logo') as HTMLInputElement
        if (logo.validationMessage)
          throw new FieldError({ logo: logo.validationMessage })
        if (b) {
          await api('business', draft)
          await refresh()
          say('Configuración guardada.')
          return
        }
        await api('validate-business', draft)
        next(2)
        window.scrollTo(0, 0)
        return
      }
      const credentials = readCredentials(data, !!state?.setup)
      if (state?.setup) {
        await api('setup', { ...credentials, business: draft })
        load({ setup: false })
      }
      await api('login', credentials)
      location.hash = 'inicio'
      await refresh()
    })
  }

  function back() {
    mark({})
    say('')
    next(1)
  }
  function logout() {
    void run(async () => {
      await api('logout', {})
      await refresh()
      next(1)
    })
  }
  return {
    state,
    draft,
    set,
    route,
    step,
    message,
    busy,
    errors,
    clear,
    submit,
    back,
    logout,
    retry: () => run(refresh),
  }
}
export type SessionView = ReturnType<typeof useSession>
