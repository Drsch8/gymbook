import { useState } from 'react'
import { RestTimer } from '../components/RestTimer'
import { SetTimer } from '../components/SetTimer'
import { Chrome, Stepper } from './Chrome'
import { PREVIOUS, REST_SECONDS, clock, setLabel, useDemoSession, useNow } from './demo'

/**
 * Coach: the app tells you what's next in one sentence. Confirm it, adjust it
 * or skip it; what you did collects below as a running log.
 */
export default function Coach() {
  const d = useDemoSession()
  const now = useNow()
  const [adjust, setAdjust] = useState(false)
  const nx = d.next
  const ex = nx ? d.items[nx.ex] : null
  const set = nx && ex ? ex.sets[nx.set] : null
  const prev = ex ? PREVIOUS[ex.exerciseId] : undefined
  const log = d.items.flatMap((e, i) => e.sets.map((x, j) => ({ e, x, i, j }))).filter((r) => r.x.completed)
  const better = ex && set && prev && ex.trackingType === 'reps_weight' && (set.weight ?? 0) > (prev.weight ?? 0)

  const confirm = () => {
    if (!nx || !ex) return
    setAdjust(false)
    if (ex.trackingType === 'time') d.setTiming(nx)
    else d.toggle(nx.ex, nx.set)
  }
  const skip = () => { if (nx) { d.update(nx.ex, nx.set, { completed: true, reps: 0 }); setAdjust(false) } }

  return (
    <div className="min-h-dvh text-fmink font-body" style={{ background: 'var(--c-focus-bg)' }}>
      <Chrome onReset={() => { d.reset(); setAdjust(false) }} dark />
      <div className="max-w-[620px] mx-auto px-5 pt-14 pb-10 flex flex-col gap-6">
        <div className="flex items-center justify-between text-sm text-fmdim">
          <span>Push · <span className="font-mono tabular-nums">{clock(Math.floor((now - d.startedAt) / 1000))}</span></span>
          <span className="tabular-nums">{d.done}/{d.total} sets</span>
        </div>

        {d.timing ? (
          <SetTimer seconds={d.items[d.timing.ex].sets[d.timing.set].duration ?? 30} label={`${d.items[d.timing.ex].exerciseName} · hold`}
            onDone={() => { const t = d.timing!; d.setTiming(null); d.toggle(t.ex, t.set) }} onStop={() => d.setTiming(null)} />
        ) : ex && set && nx ? (
          <section className="rounded-panel border border-fmline p-6">
            <div className="text-[11px] uppercase tracking-[0.18em] text-fmdim">{ex.exerciseName} · set {nx.set + 1} of {ex.sets.length}</div>
            <p className="font-display text-[30px] leading-tight font-semibold mt-3">
              {ex.trackingType === 'time' ? <>Hold for <span className="text-rest">{set.duration} seconds</span>.</>
                : ex.trackingType === 'reps_only' ? <>Do <span className="text-rest">{set.reps} reps</span>.</>
                : <>Do <span className="text-rest">{set.reps} reps</span> at <span className="text-rest">{set.weight} kg</span>.</>}
            </p>
            <p className="text-sm text-fmdim mt-2">Last time {setLabel(ex, prev)}{better ? ' — that’s a step up.' : '.'}</p>
            {adjust && (
              <div className="mt-5 flex flex-wrap gap-6 [&_button]:!bg-transparent [&_button]:!border-fmline [&_button]:!text-fmink">
                {ex.trackingType !== 'time' && <Stepper value={set.reps} step={1} unit="reps" onChange={(v) => d.update(nx.ex, nx.set, { reps: v })} />}
                {ex.trackingType === 'reps_weight' && <Stepper value={set.weight} step={2.5} unit="kg" onChange={(v) => d.update(nx.ex, nx.set, { weight: v })} />}
                {ex.trackingType === 'time' && <Stepper value={set.duration} step={5} unit="s" onChange={(v) => d.update(nx.ex, nx.set, { duration: v })} />}
              </div>
            )}
            <div className="mt-6 grid grid-cols-[1fr_auto_auto] gap-2">
              <button onClick={confirm} className="h-14 rounded-panel font-display text-lg font-semibold text-fmbg" style={{ background: 'var(--c-focus-ink)' }}>
                {ex.trackingType === 'time' ? 'Start' : adjust ? 'Log it' : 'Done'}
              </button>
              <button onClick={() => setAdjust((a) => !a)} className="h-14 px-4 rounded-panel border border-fmline text-sm">{adjust ? 'Close' : 'Adjust'}</button>
              <button onClick={skip} className="h-14 px-4 rounded-panel border border-fmline text-sm text-fmdim">Skip</button>
            </div>
          </section>
        ) : (
          <section className="rounded-panel border border-fmline p-6">
            <p className="font-display text-[30px] font-semibold">That’s the workout.</p>
            <p className="text-fmdim mt-1">{d.done} sets, {d.volume.toLocaleString('en')} kg in {clock(Math.floor((now - d.startedAt) / 1000))}.</p>
          </section>
        )}

        {d.lastCompleted > 0 && nx && !d.timing && (
          <RestTimer key={d.lastCompleted} defaultSeconds={REST_SECONDS} lastCompleted={d.lastCompleted} />
        )}

        <section>
          <h2 className="text-[11px] uppercase tracking-[0.18em] text-fmdim mb-2">So far</h2>
          <ol className="flex flex-col">
            {log.slice().reverse().map(({ e, x, i, j }) => (
              <li key={x.id} className="flex items-baseline justify-between py-2 border-t border-fmline text-sm">
                <span>{e.exerciseName} <span className="text-fmdim">· set {j + 1}</span></span>
                <span className="font-mono tabular-nums">{x.reps === 0 && e.trackingType !== 'time' ? 'skipped' : setLabel(e, x)}
                  <button onClick={() => d.toggle(i, j)} className="ml-3 text-xs text-fmdim hover:text-fmink">undo</button></span>
              </li>
            ))}
            {log.length === 0 && <li className="text-sm text-fmdim py-2 border-t border-fmline">Nothing logged yet.</li>}
          </ol>
        </section>
      </div>
    </div>
  )
}
