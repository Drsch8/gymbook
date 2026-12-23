import { useState } from 'react'
import { RestTimer } from '../components/RestTimer'
import { SetTimer } from '../components/SetTimer'
import { Chrome, Stepper } from './Chrome'
import { MUSCLES, PREVIOUS, REST_SECONDS, clock, setLabel, useDemoSession, useNow } from './demo'

/**
 * Logbook: the whole workout as one table, like a paper training log.
 * Every set is a cell; tap to edit, tick to log. Rest sits at the bottom.
 */
export default function Logbook() {
  const d = useDemoSession()
  const now = useNow()
  const [edit, setEdit] = useState<{ ex: number; set: number } | null>(null)
  const maxSets = Math.max(...d.items.map((e) => e.sets.length))
  const cell = (i: number, j: number) => {
    const ex = d.items[i]
    const x = ex.sets[j]
    const open = edit?.ex === i && edit.set === j
    return (
      <div className={`inline-flex items-center rounded-card border overflow-hidden ${x.completed ? 'border-done bg-done/10' : open ? 'border-ink' : 'border-line bg-surface'}`}>
        <button onClick={() => setEdit(open ? null : { ex: i, set: j })} className="px-2.5 py-1.5 font-mono text-xs tabular-nums whitespace-nowrap">
          {setLabel(ex, x).replace(' reps', '')}
        </button>
        <button onClick={() => (ex.trackingType === 'time' && !x.completed ? d.setTiming({ ex: i, set: j }) : d.toggle(i, j))}
          className={`w-7 self-stretch grid place-items-center border-l ${x.completed ? 'border-done bg-done text-white' : 'border-line text-faint hover:text-ink'}`}
          aria-label={x.completed ? 'Undo set' : 'Log set'}>
          {ex.trackingType === 'time' && !x.completed ? '▶' : '✓'}
        </button>
      </div>
    )
  }
  const e = edit ? d.items[edit.ex] : null
  const s = edit && e ? e.sets[edit.set] : null

  return (
    <div className="min-h-dvh bg-bg text-ink font-body pb-28">
      <Chrome onReset={() => { d.reset(); setEdit(null) }} />
      <div className="max-w-[980px] mx-auto px-4 md:px-6 pt-12">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-faint">Training log · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
            <h1 className="font-display text-2xl font-semibold mt-0.5">Push</h1>
          </div>
          <dl className="flex gap-6 text-sm">
            <div><dt className="text-faint text-xs">Time</dt><dd className="font-mono tabular-nums font-semibold">{clock(Math.floor((now - d.startedAt) / 1000))}</dd></div>
            <div><dt className="text-faint text-xs">Sets</dt><dd className="font-mono tabular-nums font-semibold">{d.done}/{d.total}</dd></div>
            <div><dt className="text-faint text-xs">Volume</dt><dd className="font-mono tabular-nums font-semibold">{d.volume.toLocaleString('en')} kg</dd></div>
          </dl>
        </header>

        <ul className="md:hidden">
          {d.items.map((ex, i) => (
            <li key={ex.id} className="border-b border-line py-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{ex.exerciseName}</span>
                <span className="text-xs text-faint font-mono tabular-nums">last {setLabel(ex, PREVIOUS[ex.exerciseId])}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                {ex.sets.map((x, j) => <span key={x.id}>{cell(i, j)}</span>)}
                <button onClick={() => d.addSet(i)} className="text-xs text-faint px-2 py-1">+ set</button>
              </div>
            </li>
          ))}
        </ul>

        <div className="hidden md:block">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-[0.12em] text-faint">
                <th className="text-left font-medium py-2 pr-3">Exercise</th>
                <th className="text-left font-medium py-2 pr-3">Last time</th>
                {Array.from({ length: maxSets }, (_, j) => <th key={j} className="text-center font-medium py-2 px-1">Set {j + 1}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {d.items.map((ex, i) => (
                <tr key={ex.id} className="border-t border-line align-middle">
                  <td className="py-3 pr-3">
                    <div className="font-semibold">{ex.exerciseName}</div>
                    <div className="text-xs text-faint">{MUSCLES[ex.exerciseId]?.join(', ')}</div>
                  </td>
                  <td className="py-3 pr-3 text-muted font-mono text-xs tabular-nums">{setLabel(ex, PREVIOUS[ex.exerciseId])}</td>
                  {Array.from({ length: maxSets }, (_, j) => {
                    if (!ex.sets[j]) return <td key={j} />
                    return <td key={j} className="px-1 py-2 text-center">{cell(i, j)}</td>
                  })}
                  <td className="pl-1"><button onClick={() => d.addSet(i)} className="text-xs text-faint hover:text-ink px-2 py-1" aria-label="Add set">+ set</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {edit && e && s && (
          <div className="mt-4 rounded-panel border border-ink bg-surface p-4 flex flex-wrap items-center gap-6">
            <div className="text-sm"><div className="font-semibold">{e.exerciseName}</div><div className="text-faint text-xs">Set {edit.set + 1} · last time {setLabel(e, PREVIOUS[e.exerciseId])}</div></div>
            {e.trackingType !== 'time' && <Stepper value={s.reps} step={1} unit="reps" onChange={(v) => d.update(edit.ex, edit.set, { reps: v })} />}
            {e.trackingType === 'reps_weight' && <Stepper value={s.weight} step={2.5} unit="kg" onChange={(v) => d.update(edit.ex, edit.set, { weight: v })} />}
            {e.trackingType === 'time' && <Stepper value={s.duration} step={5} unit="seconds" onChange={(v) => d.update(edit.ex, edit.set, { duration: v })} />}
            <button onClick={() => setEdit(null)} className="ml-auto text-sm font-semibold px-4 py-2 rounded-card bg-ink text-bg">Done</button>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-bg/90 backdrop-blur border-t border-line">
        <div className="max-w-[980px] mx-auto px-4 md:px-6 py-3 grid gap-2">
          {d.timing && (
            <SetTimer key={`${d.timing.ex}-${d.timing.set}`} seconds={d.items[d.timing.ex].sets[d.timing.set].duration ?? 30} label={`${d.items[d.timing.ex].exerciseName} · set ${d.timing.set + 1}`}
              onDone={() => { const t = d.timing!; d.setTiming(null); d.toggle(t.ex, t.set) }} onStop={() => d.setTiming(null)} />
          )}
          {!d.timing && <RestTimer key={d.lastCompleted} defaultSeconds={REST_SECONDS} lastCompleted={d.lastCompleted} />}
        </div>
      </div>
    </div>
  )
}
