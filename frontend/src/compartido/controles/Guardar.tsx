import { ArrowRight } from 'lucide-react'
export function Guardar({ label, busy }: { label: string; busy: boolean }) {
  return (
    <button className="primary" disabled={busy}>
      {busy ? 'Procesando…' : label}
      <ArrowRight size={18} />
    </button>
  )
}
