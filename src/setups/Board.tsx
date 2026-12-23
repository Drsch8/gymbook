import { useState } from 'react'
import { ExerciseCard } from '../components/ExerciseCard'
import { RestTimer } from '../components/RestTimer'
import { SetTimer } from '../components/SetTimer'
import { Chrome } from './Chrome'
import { MUSCLES, PREVIOUS, REST_SECONDS, clock, setLabel, useDemoSession, useNow } from './demo'

/**
 * Board: the session at a glance. Key figures on top, one tile per exercise
 * with its progress; open a tile to log sets with the app's own exercise card.
 */
export default function Board() {
  const d = useDemoSession()
  const now = useNow()
  const [open, setOpen] = useState<number | null>(0)
  const elapsed = Math.floor((now - d.startedAt) / 1000)
  // Roughly 2½ minutes per set including rest.
  const eta = Math.round((d.total - d.done) * 2.5)
  const muscles = new Map<string, number>()
  d.items.forEach((e) => e.sets.forEach((x) => { if (x.completed) (MUSCLES[e.exerciseId] ?? []).forEach((m) => muscles.set(m, (muscles.get(m) ?? 0) + 1)) }))
  const mMax = Math.max(1, ...muscles.values())

  const kpi = (label: string, value: string, sub?: string) => (
    <div className="rounded-panel border border-line bg-surface px-4 py-3">
      <div className="text-[11px] uppercase tracking-[0.14em] text-faint">{label}</div>
      <div className="font-mono tabular-nums text-2xl font-bold mt-1">{value}</div>
      {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
    </div>
  )

  return (
    <div className="min-h-dvh bg-bg text-ink font-body">
      <Chrome onReset={() => { d.reset(); setOpen(0) }} />
      <div className="max-w-[1180px] mx-auto px-4 md:px-6 pt-12 pb-10">
        <h1 className="font-display text-[26px] font-semibold">Push</h1>
        <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3">
          {kpi('Time', clock(elapsed), `about ${eta} min to go`)}
          {kpi('Sets', `${d.done}/${d.total}`, `${Math.round((d.done / d.total) * 100)} % done`)}
          {kpi('Volume', `${d.volume.toLocaleString('en')} kg`, `${d.reps} reps`)}
          <div className="rounded-panel border border-line bg-surface px-4 py-3">
            <div className="text-[11px] uppercase tracking-[0.14em] text-faint">Muscles worked</div>
            <div className="mt-2 flex flex-col gap-1">
              {[...muscles.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m, c]) => (
                <div key={m} className="flex items-center gap-2 text-xs"><span className="w-16 text-muted">{m}</span><span className="h-1.5 rounded-full bg-brand" style={{ width: `${(c / mMax) * 60}%` }} /></div>
              ))}
              {muscles.size === 0 && <span className="text-xs text-muted">Nothing yet</span>}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_380px] items-start">
          <div className="grid sm:grid-cols-2 gap-3">
            {d.items.map((e, i) => {
              const c = e.sets.filter((x) => x.completed).length
              const best = e.sets.filter((x) => x.completed).sort((a, b) => (b.weight ?? 0) * (b.reps ?? 0) - (a.weight ?? 0) * (a.reps ?? 0))[0]
              return (
                <button key={e.id} onClick={() => { setOpen(i); if (window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: 'smooth' }) }} className={`text-left rounded-panel border bg-surface p-4 transition ${open === i ? 'border-brand shadow-[0_0_0_1px_var(--c-brand)]' : 'border-line hover:border-faint'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{e.exerciseName}</div>
                      <div className="text-xs text-faint">{MUSCLES[e.exerciseId]?.join(', ')}</div>
                    </div>
                    <span className={`text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full ${c === e.sets.length ? 'bg-done text-white' : 'bg-elevated text-muted border border-line'}`}>{c}/{e.sets.length}</span>
                  </div>
                  <div className="mt-3 flex gap-1">{e.sets.map((x) => <span key={x.id} className={`h-1.5 flex-1 rounded-full ${x.completed ? 'bg-done' : 'bg-line'}`} />)}</div>
                  <div className="mt-2 flex justify-between text-xs text-muted">
                    <span>Best today {best ? setLabel(e, best) : '—'}</span><span>Last {setLabel(e, PREVIOUS[e.exerciseId])}</span>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-3 order-first lg:order-none lg:sticky lg:top-12">
            {d.timing ? (
              <SetTimer seconds={d.items[d.timing.ex].sets[d.timing.set].duration ?? 30} label={`${d.items[d.timing.ex].exerciseName} · set ${d.timing.set + 1}`}
                onDone={() => { const t = d.timing!; d.setTiming(null); d.toggle(t.ex, t.set) }} onStop={() => d.setTiming(null)} />
            ) : (
              <RestTimer key={d.lastCompleted} defaultSeconds={REST_SECONDS} lastCompleted={d.lastCompleted} />
            )}
            {open != null && (
              <ExerciseCard
                item={d.items[open]}
                weightUnit="kg"
                previousSets={d.items[open].sets.map((x) => ({ ...x, ...PREVIOUS[d.items[open].exerciseId], completed: true }))}
                collapsed={false}
                onToggle={() => setOpen(null)}
                onChange={(next) => d.replace(open, next)}
                onRemove={() => setOpen(null)}
                onSetCompleted={d.markRest}
                onStartSetTimer={(j) => d.setTiming({ ex: open, set: j })}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
