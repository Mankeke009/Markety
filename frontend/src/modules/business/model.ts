import { keys } from '../../app/navigation'
export const defaults = {
  name: '',
  legal: '',
  rut: '',
  address: '',
  phone: '',
  email: '',
  receipt: '',
  tax: 19,
  color: '#086859',
  accent: '#e89b51',
  dark: false,
  logo: '',
  modules: keys,
}
export type Business = typeof defaults
export function ink(hex: string) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((x) => parseInt(x, 16) / 255)
  const linear = (n: number) =>
    n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) > 0.18
    ? '#080d12'
    : '#fff'
}
