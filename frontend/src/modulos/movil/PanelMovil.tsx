import { ConfigurarPanel, type Ajustes } from './ConfigurarPanel'
import { useEffect, useState } from 'react'
import { ExternalLink, RefreshCw, Smartphone } from 'lucide-react'
import { api } from '../../compartido/api'
import { fechaChile } from '../../compartido/comercio'

type Estado = {
  panel: Ajustes['opciones'] | null
  enlace: string
  disponible: boolean
  vinculado: boolean
  activo: boolean
  minutos: number
  ultima: string | null
  documento: string | null
  trabajo: string
  error: string
  jornadas: number
}
type Accion =
  'panel' | 'activar' | 'pausar' | 'enviar' | 'desvincular' | 'vincular'

export function PanelMovil({ proveedores }: { proveedores: boolean }) {
  const [estado, ver] = useState<Estado>()
  const [minutos, elegir] = useState(60)
  const [error, fallo] = useState('')
  const [ocupado, esperar] = useState(false)
  const [revision, releer] = useState(0)
  useEffect(() => {
    if (ocupado) return
    let inicial = !estado
    let actual = true
    let timer: number
    async function cargar() {
      try {
        const s = await api<Estado>('movil')
        if (!actual) return
        ver(s)
        if (inicial) {
          elegir(s.minutos)
          inicial = false
        }
        timer = window.setTimeout(cargar, s.trabajo ? 1500 : 30000)
      } catch (e) {
        if (actual) fallo((e as Error).message)
      }
    }
    void cargar()
    return () => {
      actual = false
      window.clearTimeout(timer)
    }
  }, [ocupado, revision])
  async function ejecutar(accion: Accion, extra?: Ajustes) {
    if (
      accion === 'desvincular' &&
      !confirm(
        '¿Quitar el acceso de este perfil? La hoja se conservará en Google Drive.',
      )
    )
      return
    if (
      (accion === 'activar' || accion === 'enviar') &&
      !estado?.documento &&
      !confirm(
        'Se creará una hoja de Google con todas las jornadas de este negocio, ganancias y nombres de los productos destacados. ¿Enviar ahora?',
      )
    )
      return
    esperar(true)
    fallo('')
    try {
      ver(
        await api<Estado>(
          extra ? 'movil/panel' : 'movil',
          extra ?? { accion, minutos },
        ),
      )
    } catch (e) {
      fallo((e as Error).message)
    } finally {
      esperar(false)
    }
  }
  const s = estado
  return (
    <details className="mt-4">
      <summary>
        <Smartphone className="inline mr-2" size={18} />
        Panel móvil · Google Sheets
      </summary>
      <p className="my-3">
        Consulta las ventas por jornada, la ganancia estimada y los tres
        productos destacados por unidades, kilos e ingresos. El historial se
        envía a una hoja nueva en la cuenta que elijas.
      </p>
      {error && (
        <p role="alert">
          {error}{' '}
          <button
            onClick={() => {
              fallo('')
              releer((n) => n + 1)
            }}
          >
            Actualizar
          </button>
        </p>
      )}
      {s && (
        <fieldset disabled={ocupado || !!s.trabajo} className="grid gap-3">
          <div className="row flex-wrap">
            <b role="status">
              {s.trabajo === 'vincular'
                ? 'Completa la autorización en el navegador…'
                : s.trabajo
                  ? 'Sincronizando…'
                  : s.activo
                    ? 'Sincronización activa'
                    : s.vinculado
                      ? 'Cuenta vinculada · Automática pausada'
                      : 'Sin vincular'}
            </b>
            {s.documento && (
              <a
                className="underline"
                href={
                  'https://docs.google.com/spreadsheets/d/' +
                  s.documento +
                  '/edit'
                }
                target="_blank"
                rel="noreferrer"
              >
                Abrir en Google Sheets{' '}
                <ExternalLink className="inline" size={15} />
              </a>
            )}
          </div>
          {!s.disponible && (
            <p role="alert">
              Falta instalar el cliente de Google en este equipo. Consulta el
              README de Markety.
            </p>
          )}
          {s.error && (
            <p role="alert">
              {s.error}
              {s.activo ? ' Se reintentará en dos minutos.' : ''}
            </p>
          )}
          {s.vinculado && (
            <>
              <small>
                Última sincronización ·{' '}
                {s.ultima ? fechaChile(s.ultima) : 'Sin envíos'} · {s.jornadas}{' '}
                fechas sincronizadas
              </small>
              <label>
                Frecuencia de sincronización
                <select
                  className="block mt-2 p-2 rounded-lg bg-[var(--bg)]"
                  value={minutos}
                  onChange={(e) => elegir(Number(e.target.value))}
                >
                  {[15, 30, 60, 120].map((n) => (
                    <option key={n} value={n}>
                      Cada {n} minutos
                    </option>
                  ))}
                </select>
              </label>
              <small>
                Mientras esté activa, se enviarán también los cierres y se
                recuperarán cambios pendientes al iniciar Markety o volver
                internet. La caja funciona sin conexión.
              </small>
              <div className="flex flex-wrap gap-2">
                {(!s.activo || s.minutos !== minutos) && (
                  <button
                    className="primary"
                    onClick={() => ejecutar('activar')}
                  >
                    {s.activo ? 'Guardar frecuencia' : 'Activar sincronización'}
                  </button>
                )}
                {s.activo && (
                  <button onClick={() => ejecutar('pausar')}>
                    Pausar sincronización
                  </button>
                )}
                <button
                  className="flex items-center gap-2"
                  onClick={() => ejecutar('enviar')}
                >
                  <RefreshCw size={16} />
                  Sincronizar ahora
                </button>
              </div>
            </>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              className={s.vinculado ? '' : 'primary'}
              disabled={!s.disponible}
              onClick={() => ejecutar('vincular')}
            >
              {s.vinculado ? 'Reautorizar Google' : 'Vincular cuenta de Google'}
            </button>
            {(s.vinculado || s.error) && (
              <button onClick={() => ejecutar('desvincular')}>
                Desvincular este perfil
              </button>
            )}
          </div>
          <small>
            Solo los administradores pueden configurar el envío. Desvincular
            quita la autorización local y conserva la hoja en Drive.
          </small>
          {s.vinculado && s.documento && (
            <ConfigurarPanel
              key={s.documento}
              documento={s.documento}
              proveedores={proveedores}
              panel={s.panel}
              url={s.enlace}
              guardar={(v) => ejecutar('panel', v)}
            />
          )}
        </fieldset>
      )}
    </details>
  )
}
