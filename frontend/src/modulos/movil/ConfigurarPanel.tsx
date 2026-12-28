/// <reference types="vite/client" />
import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import plantilla from './web/Servidor.gs?raw'
import contenido from './web/Panel.html?raw'

const inicial = {
  ventas: true,
  ganancia: true,
  productos: true,
  caja: true,
  marca: false,
  proveedores: false,
  entregas: false,
  pagos: false,
}
type Opciones = typeof inicial
export type Ajustes = { opciones: Opciones; enlace: string }
const valido =
  /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{15,220}\/exec$/
export function ConfigurarPanel({
  documento,
  proveedores,
  panel,
  url,
  guardar,
}: {
  documento: string
  proveedores: boolean
  panel: Opciones | null
  url: string
  guardar: (v: Ajustes) => void
}) {
  const [o, cambiar] = useState(panel ?? inicial)
  const [enlace, editar] = useState(url || '')
  const [copia, avisar] = useState('')
  if (!/^[\w-]+$/.test(documento))
    return <p role="alert">Identificador de hoja inválido.</p>
  const codigo = plantilla
    .replace('__DOCUMENTO__', () => documento)
    .replace('__CONTENIDO__', () => JSON.stringify(contenido))
  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo)
      avisar('Código copiado')
    } catch {
      avisar('manual')
    }
  }
  function casilla(k: keyof Opciones, t: string) {
    return (
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={o[k]}
          onChange={(e) => cambiar({ ...o, [k]: e.target.checked })}
        />
        {t}
      </label>
    )
  }
  const error =
    !o.ventas && !o.ganancia && !o.productos && !o.caja
      ? 'Selecciona un dato del resumen.'
      : enlace && !valido.test(enlace)
        ? 'Usa el enlace de Apps Script terminado en /exec.'
        : ''
  return (
    <section className="grid gap-3 min-w-0 border-t pt-4">
      <h3>Vista privada del celular</h3>
      <p>
        1. Elige qué ver. El historial completo de ventas se mantiene en Sheets.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {casilla('ventas', 'Ventas y número de compras')}
        {casilla('ganancia', 'Ganancia estimada')}
        {casilla('productos', 'Top 3 de productos')}
        {casilla('caja', 'Estado de caja')}
      </div>
      <b>Datos adicionales para enviar a Google</b>
      {casilla('marca', 'Nombre, logo, color y tema del negocio')}
      {proveedores && (
        <>
          {casilla('entregas', 'Proveedores y detalle de entregas')}
          {casilla('pagos', 'Proveedores, fechas de pago y saldos')}
        </>
      )}
      <small>
        Se incluirán las fechas anteriores y futuras de las opciones marcadas.
        Los cambios se reflejan tras un envío exitoso.
      </small>
      <button
        type="button"
        disabled={!!error}
        className="primary justify-self-start"
        onClick={() =>
          guardar({
            opciones: {
              ...o,
              proveedores: proveedores && (o.entregas || o.pagos),
              entregas: proveedores && o.entregas,
              pagos: proveedores && o.pagos,
            },
            enlace,
          })
        }
      >
        Guardar y sincronizar panel
      </button>
      <p>
        2. Copia el código y abre un{' '}
        <a
          className="underline"
          href="https://script.google.com/home/projects/create"
          target="_blank"
          rel="noreferrer"
        >
          proyecto de Apps Script
        </a>{' '}
        con la cuenta de la hoja. Reemplaza el contenido de Código.gs y guarda.
      </p>
      <button type="button" className="justify-self-start" onClick={copiar}>
        Copiar código del panel
      </button>
      {copia === 'manual' ? (
        <textarea
          aria-label="Código para copiar"
          readOnly
          value={codigo}
          onFocus={(e) => e.target.select()}
        />
      ) : (
        <span role="status">{copia}</span>
      )}
      <p>
        3. Implementar → Nueva implementación → Aplicación web. Ejecutar como
        yo, acceso «Solo yo». Autoriza y pega la URL para generar el QR. Vuelve
        a guardar el panel.
      </p>
      <label>
        Enlace privado (opcional)
        <input
          type="url"
          placeholder="https://script.google.com/macros/s/…/exec"
          value={enlace}
          onChange={(e) => editar(e.target.value.trim())}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {valido.test(url) && (
        <>
          <a className="underline" href={url} target="_blank" rel="noreferrer">
            Abrir panel privado
          </a>
          <QRCodeSVG
            value={url}
            size={180}
            marginSize={4}
            title="Acceso al panel privado"
          />
          <small>
            Escanea con tu celular e inicia sesión con la cuenta propietaria.
            Para retirar el acceso, archiva la implementación en Apps Script.
          </small>
        </>
      )}
    </section>
  )
}
