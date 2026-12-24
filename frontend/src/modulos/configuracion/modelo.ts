import { keys } from '../../app/navegacion'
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
  sidebar: '',
  sidebar_text: '',
  avisos: false,
  dark: false,
  logo: '',
  modules: keys,
}
export type Business = typeof defaults
function luminance(hex: string) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((x) => parseInt(x, 16) / 255)
  const linear = (n: number) =>
    n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}
export function colorTexto(hex: string, preferred?: string) {
  const bg = luminance(hex) + 0.05
  if (preferred) {
    const fg = luminance(preferred) + 0.05
    if (Math.max(bg, fg) / Math.min(bg, fg) >= 4.5) return preferred
  }
  return bg > 0.229 ? '#000' : '#fff'
}
