import { useEffect, useRef, useState } from 'react'

type Props = { imagen: HTMLImageElement; cerrar: (logo?: string) => void }

export function RecorteLogo({ imagen, cerrar }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [zoom, ampliar] = useState(1)
  const [centro, mover] = useState({
    x: imagen.naturalWidth / 2,
    y: imagen.naturalHeight / 2,
  })
  const lado = Math.min(imagen.naturalWidth, imagen.naturalHeight) / zoom
  const limitar = (n: number, total: number) =>
    Math.max(lado / 2, Math.min(total - lado / 2, n))
  const x = limitar(centro.x, imagen.naturalWidth)
  const y = limitar(centro.y, imagen.naturalHeight)
  function desplazar(dx: number, dy: number) {
    mover({
      x: limitar(x + dx, imagen.naturalWidth),
      y: limitar(y + dy, imagen.naturalHeight),
    })
  }
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.clearRect(0, 0, 512, 512)
    ctx.drawImage(
      imagen,
      x - lado / 2,
      y - lado / 2,
      lado,
      lado,
      0,
      0,
      512,
      512,
    )
  }, [imagen, x, y, lado])
  function aplicar() {
    const salida = document.createElement('canvas')
    for (const size of [512, 384, 320, 256, 192]) {
      salida.width = salida.height = size
      salida.getContext('2d')!.drawImage(canvas.current!, 0, 0, size, size)
      const png = salida.toDataURL('image/png')
      if (png.length < 280000) {
        cerrar(png)
        return
      }
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="titulo-recorte"
      onCancel={() => cerrar()}
      className="m-auto w-full max-w-md rounded-xl max-h-[95vh] overflow-auto"
    >
      <section className="grid gap-3">
        <h2 id="titulo-recorte">Ajustar logo</h2>
        <small>
          Arrastra la imagen o usa las flechas del teclado para centrarla.
        </small>
        <canvas
          ref={canvas}
          width={512}
          height={512}
          tabIndex={0}
          aria-label="Recorte cuadrado del logo"
          className="mx-auto rounded-lg border cursor-grab active:cursor-grabbing focus:outline-2"
          style={{
            width: 'min(100%, 42vh, 320px)',
            touchAction: 'none',
            backgroundColor: '#e2e8f0',
          }}
          onPointerDown={(e) => {
            e.currentTarget.focus()
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              const factor = lado / e.currentTarget.clientWidth
              desplazar(-e.movementX * factor, -e.movementY * factor)
            }
          }}
          onKeyDown={(e) => {
            const paso = lado / 40
            if (e.key.startsWith('Arrow')) e.preventDefault()
            if (e.key === 'ArrowLeft') desplazar(paso, 0)
            if (e.key === 'ArrowRight') desplazar(-paso, 0)
            if (e.key === 'ArrowUp') desplazar(0, paso)
            if (e.key === 'ArrowDown') desplazar(0, -paso)
          }}
        />
        <label>
          Zoom · {Math.round(zoom * 100)} %
          <input
            type="range"
            min={1}
            max={5}
            step={0.05}
            value={zoom}
            onChange={(e) => {
              mover({ x, y })
              ampliar(Number(e.target.value))
            }}
          />
        </label>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={() => cerrar()}>
            Cancelar
          </button>
          <button type="button" className="primary" onClick={aplicar}>
            Aplicar recorte
          </button>
        </div>
      </section>
    </dialog>
  )
}
