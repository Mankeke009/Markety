import type { Errors } from '../api'
export function attrs(name: string, errors: Errors) {
  return {
    name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? 'error-' + name : undefined,
  }
}
export function errorFor(name: string, errors: Errors) {
  return (
    errors[name] && (
      <span role="alert" className="field-error" id={'error-' + name}>
        {errors[name]}
      </span>
    )
  )
}
