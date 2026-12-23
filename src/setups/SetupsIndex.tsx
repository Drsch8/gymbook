import { Link } from 'react-router-dom'
import { GYM_SETUPS } from './catalog'

/** Five alternative live-workout screens. All run a demo workout in memory; nothing is saved. */
export default function SetupsIndex() {
  return (
    <div className="min-h-dvh bg-bg text-ink font-body">
      <header className="border-b border-line px-5 md:px-10 py-4 flex items-center justify-between">
        <span className="font-display text-xl font-semibold">Gymbook</span>
        <Link to="/" className="text-sm text-muted hover:text-ink">← App</Link>
      </header>
      <main className="max-w-[1080px] mx-auto px-5 md:px-10 py-10">
        <div className="text-[11px] uppercase tracking-[0.16em] text-faint">Setups</div>
        <h1 className="font-display text-4xl md:text-5xl font-semibold mt-1">Five ways to log a workout</h1>
        <p className="text-muted mt-3 max-w-[620px] leading-relaxed">
          The same workout and the same live timers (rest, timed sets and class methods) arranged five ways.
          Each opens a demo push day already under way. Nothing is saved.
        </p>
        <ul className="grid md:grid-cols-2 gap-4 mt-8">
          {GYM_SETUPS.map((s, i) => (
            <li key={s.id} className="rounded-panel border border-line bg-surface overflow-hidden flex flex-col">
              <div className="px-5 py-6" style={{ background: s.bg, color: s.fg }}>
                <div className="text-[11px] uppercase tracking-[0.18em] opacity-60">Setup {i + 1}</div>
                <h2 className="font-display text-3xl font-semibold mt-1">{s.name}</h2>
                <p className="text-sm opacity-75 mt-1">{s.tagline}</p>
              </div>
              <div className="p-5 flex flex-col gap-3 flex-1">
                <p className="text-muted leading-relaxed text-[15px]">{s.idea}</p>
                <p className="text-sm"><span className="text-faint">Best for:</span> {s.good}</p>
                <Link to={`/setups/${s.id}`} className="mt-auto self-start rounded-card bg-brand text-brand-ink font-semibold px-5 py-2.5 text-sm">Open</Link>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
