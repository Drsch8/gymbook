import { Link } from 'react-router-dom'

/** Small floating links shared by all setups. */
export function Chrome({ onReset, dark = false }: { onReset: () => void; dark?: boolean }) {
  const cls = dark ? 'bg-white/10 text-white/80 hover:bg-white/20' : 'bg-black/5 text-black/60 hover:bg-black/10'
  return (
    <div className="fixed top-2 right-2 z-40 flex gap-1.5 text-[11px] font-medium font-body">
      <button onClick={onReset} className={`px-2.5 py-1 rounded-full ${cls}`}>Reset demo</button>
      <Link to="/setups" className={`px-2.5 py-1 rounded-full ${cls}`}>← Setups</Link>
    </div>
  )
}

/** −/+ stepper used where a wheel would be too small. */
export function Stepper({ value, onChange, step, unit, min = 0, big = false }: { value: number | undefined; onChange: (v: number) => void; step: number; unit?: string; min?: number; big?: boolean }) {
  const v = value ?? 0
  const btn = `rounded-full border border-line bg-elevated text-ink grid place-items-center ${big ? 'w-12 h-12 text-2xl' : 'w-9 h-9 text-lg'} active:scale-95 transition`
  return (
    <div className="flex items-center gap-3">
      <button className={btn} onClick={() => onChange(Math.max(min, +(v - step).toFixed(2)))} aria-label="Less">−</button>
      <div className="text-center min-w-[84px]">
        <div className={`font-mono tabular-nums font-bold leading-none ${big ? 'text-5xl' : 'text-2xl'}`}>{v}</div>
        {unit && <div className="text-[11px] uppercase tracking-[0.14em] text-faint mt-1">{unit}</div>}
      </div>
      <button className={btn} onClick={() => onChange(+(v + step).toFixed(2))} aria-label="More">+</button>
    </div>
  )
}
