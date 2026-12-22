export type Unit = 'unit' | 'kg'
export const quantityLabel = (n: number, unit?: Unit) =>
  unit === 'kg'
    ? (n / 1000).toLocaleString('es-CL', {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
      }) + ' kg'
    : n + ' uds.'
export const priceSuffix = (unit?: Unit) => (unit === 'kg' ? ' / kg' : '')
export const lineAmount = (price: number, quantity: number, unit?: Unit) =>
  unit === 'kg' ? Math.floor((price * quantity + 500) / 1000) : price * quantity

export function stockInput(value: FormDataEntryValue | null, unit: Unit) {
  const text = String(value ?? '')
    .trim()
    .replace(',', '.')
  if (!/^-?(?:\d+|\d*\.\d{1,3})$/.test(text))
    throw Error('Ingresa una cantidad válida con hasta tres decimales.')
  const number = Number(text)
  if (unit === 'unit' && !Number.isInteger(number))
    throw Error('La cantidad en unidades debe ser entera.')
  return Math.round(number * (unit === 'kg' ? 1000 : 1))
}
