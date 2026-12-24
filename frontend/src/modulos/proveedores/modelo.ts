export type Ficha = {
  id: number
  nombre: string
  telefono: string
  contacto: string
  direccion: string
  rut: string
  notas: string
}
export type Tipo = 'Entrega' | 'Pago'
export type Panel =
  'Nuevo' | Tipo | 'Cobrar' | 'Recibir' | 'Fecha' | 'Confirmar'
export type Tarea = {
  id: number
  proveedor: number
  tipo: Tipo
  detalle: string
  fecha: string
  hora: string
  monto: number
  saldo: number
  intervalo: number
  estado: string
  version: number
  historial: {
    actor: string
    instante: string
    accion: string
    monto?: number
    medio?: string
    caja?: boolean
    fecha: string
    nueva?: string
    recepcion?: number
  }[]
}
export type Datos = { hoy: string; proveedores: Ficha[]; agenda: Tarea[] }
export const fecha = (dia: string) => dia.split('-').reverse().join('/')
export function resumen(d: Datos) {
  const pendientes = d.agenda
    .filter((t) => t.estado === 'Pendiente')
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))
  const hoy = pendientes.filter((t) => t.fecha === d.hoy)
  const suma = (filas: Tarea[]) => filas.reduce((n, t) => n + t.saldo, 0)
  return {
    pendientes,
    hoy,
    entregas: hoy.filter((t) => t.tipo === 'Entrega').length,
    pagar: suma(hoy),
    vencido: suma(pendientes.filter((t) => t.fecha < d.hoy)),
    total: suma(pendientes),
  }
}
