import { useState } from 'react'
import { RestTimer } from '../components/RestTimer'
import { SetTimer } from '../components/SetTimer'
import { Chrome, Stepper } from './Chrome'
import { PREVIOUS, REST_SECONDS, clock, setLabel, useDemoSession, useNow } from './demo'

/**
 * Focus: one set on screen. The exercise, the set you're on, what you did last
 * time and one big button. Rest and timed sets take over the same space.
 */
export default function Focus() {
  const d = useDemoSession()
  const now = useNow()
  const [view, setView] = useState<{ ex: number; set: number } | null>(null)
  const at = view ?? d.next ?? { ex: d.items.length - 1, set: d.items[d.items.length - 1].sets.length - 1 }
  const ex = d.items[at.ex]
  const set = ex.sets[at.set]
  const prev = PREVIOUS[ex.exerciseId]
  const allDone = !d.next
  const go = (dir: number) => {
    const i = Math.min(d.items.length - 1, Math.max(0, at.ex + dir))
    const firstOpen = d.items[i].sets.findIndex((x) => !x.completed)
    setView({ ex: i, set: firstOpen >= 0 ? firstOpen : 0 })
  }
  const done = () => {
    if (ex.trackingType === 'time' && !set.completed) { d.setTiming({ ex: at.ex, set: at.set }); return }
    d.toggle(at.ex, at.set)
    setView(null)
  }

  return (
    <div className="min-h-dvh bg-bg text-ink font-body flex flex-col">
      <Chrome onReset={() => { d.reset(); setView(null) }} />
      <header className="px-5 pt-12 pb-3 max-w-[560px] w-full mx-auto">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-mono tabular-nums text-muted">{clock(Math.floor((now - d.startedAt) / 1000))}</span>
          <span className="text-muted">{d.done} of {d.total} sets</span>
        </div>
        <div className="mt-2 flex gap-1">
          {d.items.map((e, i) => (
            <button key={e.id} onClick={() => go(i - at.ex)} className="flex-1 h-1.5 rounded-full overflow-hidden bg-line" aria-label={e.exerciseName}>
              <span className="block h-full bg-brand" style={{ width: `${(e.sets.filter((x) => x.completed).length / e.sets.length) * 100}%`, opacity: i === at.ex ? 1 : 0.55 }} />
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 flex flex-col px-5 max-w-[560px] w-full mx-auto">
        <div className="flex items-center justify-between mt-4">
          <button onClick={() => go(-1)} disabled={at.ex === 0} className="w-10 h-10 rounded-full text-muted disabled:opacity-20" aria-label="Previous exercise">‹</button>
          <div className="text-center">
            <div className="text-[11px] uppercase tracking-[0.16em] text-faint">Exercise {at.ex + 1} of {d.items.length}</div>
            <h1 className="font-display text-[28px] font-semibold leading-tight mt-0.5">{ex.exerciseName}</h1>
          </div>
          <button onClick={() => go(1)} disabled={at.ex === d.items.length - 1} className="w-10 h-10 rounded-full text-muted disabled:opacity-20" aria-label="Next exercise">›</button>
        </div>

        <div className="flex justify-center gap-1.5 mt-3">
          {ex.sets.map((x, j) => (
            <button key={x.id} onClick={() => setView({ ex: at.ex, set: j })}
              className={`h-7 min-w-7 px-2 rounded-full text-xs font-semibold tabular-nums border ${j === at.set ? 'border-ink text-ink' : x.completed ? 'bg-done border-done text-white' : 'border-line text-faint'}`}>
              {x.completed && j !== at.set ? '✓' : j + 1}
            </button>
          ))}
        </div>

        <section className="mt-8 rounded-panel bg-surface border border-line px-5 py-7 flex flex-col items-center gap-6">
          {allDone ? (
            <div className="text-center py-6">
              <div className="font-display text-2xl font-semibold">Workout complete</div>
              <div className="text-muted mt-1">{d.total} sets · {d.volume.toLocaleString('en')} kg moved</div>
            </div>
          ) : d.timing ? (
            <div className="w-full">
              <SetTimer seconds={d.items[d.timing.ex].sets[d.timing.set].duration ?? 30} label={`${d.items[d.timing.ex].exerciseName} · set ${d.timing.set + 1}`}
                onDone={() => { const t = d.timing!; d.setTiming(null); d.toggle(t.ex, t.set) }} onStop={() => d.setTiming(null)} />
            </div>
          ) : (
            <>
              <div className="text-sm text-muted">Set {at.set + 1} of {ex.sets.length}{set.completed ? ' · done' : ''}</div>
              <div className="flex flex-wrap justify-center gap-8">
                {ex.trackingType !== 'time' && <Stepper big value={set.reps} step={1} unit="reps" onChange={(v) => d.update(at.ex, at.set, { reps: v })} />}
                {ex.trackingType === 'reps_weight' && <Stepper big value={set.weight} step={2.5} unit="kg" onChange={(v) => d.update(at.ex, at.set, { weight: v })} />}
                {ex.trackingType === 'time' && <Stepper big value={set.duration} step={5} unit="seconds" onChange={(v) => d.update(at.ex, at.set, { duration: v })} />}
              </div>
              <div className="text-xs text-faint">Last time: {setLabel(ex, prev)}</div>
            </>
          )}
        </section>

        {d.lastCompleted > 0 && !allDone && (
          <div className="mt-4"><RestTimer key={d.lastCompleted} defaultSeconds={REST_SECONDS} lastCompleted={d.lastCompleted} /></div>
        )}

        {d.next && (
          <div className="mt-6 text-sm text-muted">
            <span className="text-faint">Up next · </span>
            {d.items.slice(at.ex + 1, at.ex + 3).map((e) => `${e.exerciseName} (${e.sets.length}×)`).join(' · ') || 'Last exercise'}
          </div>
        )}
      </main>

      {!allDone && !d.timing && (
        <div className="sticky bottom-0 px-5 pb-6 pt-3 bg-gradient-to-t from-bg via-bg max-w-[560px] w-full mx-auto">
          <button onClick={done} className={`w-full h-16 rounded-panel text-lg font-semibold font-display ${set.completed ? 'bg-surface border border-line text-muted' : 'bg-brand text-brand-ink'}`}>
            {set.completed ? 'Undo this set' : ex.trackingType === 'time' ? `Start ${set.duration ?? 30} s` : 'Set done'}
          </button>
        </div>
      )}
    </div>
  )
}
