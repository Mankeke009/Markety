import type { Errors } from '../api'
export function atributos(name: string, errors: Errors) {
  return {
    name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? 'error-' + name : undefined,
  }
}
export function errorCampo(name: string, errors: Errors) {
  return (
    errors[name] && (
      <span role="alert" className="field-error" id={'error-' + name}>
        {errors[name]}
      </span>
    )
  )
}
