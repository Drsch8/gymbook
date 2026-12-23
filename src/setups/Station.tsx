import { useMemo, useState } from 'react'
import { MethodTimer } from '../components/MethodTimer'
import { FOG_PROGRAMS, TRAINING_METHODS, flattenFogProgram } from '../data/fogPrograms'
import { Chrome } from './Chrome'
import { clock, useNow } from './demo'

/**
 * Station: a class session as a row of stations. The method timer runs the
 * clock for the current station; log reps per round and move on.
 */
const METHOD = 'Interval Sets'
const ROUNDS = 3

function pickSession() {
  for (const p of FOG_PROGRAMS) {
    const s = flattenFogProgram(p).find((x) => x.method === METHOD && x.focus === 'Push')
    if (s) return { program: p.name, ...s }
  }
  return null
}

export default function Station() {
  const session = useMemo(pickSession, [])
  const now = useNow()
  const [startedAt] = useState(() => Date.now() - 4 * 60 * 1000)
  const stations = session?.exercises ?? []
  const [cur, setCur] = useState(0)
  const [reps, setReps] = useState<(number | null)[][]>(() => stations.map(() => Array(ROUNDS).fill(null)))
  const [timerKey, setTimerKey] = useState(0)
  const [showInfo, setShowInfo] = useState(false)
  const method = TRAINING_METHODS.find((m) => m.shortName === METHOD)
  const reset = () => { setCur(0); setReps(stations.map(() => Array(ROUNDS).fill(null))); setTimerKey((k) => k + 1) }
  const go = (i: number) => { setCur(i); setTimerKey((k) => k + 1) }
  const done = (i: number) => reps[i].every((r) => r != null)

  if (!session) return null
  return (
    <div className="min-h-dvh bg-bg text-ink font-body">
      <Chrome onReset={reset} />
      <div className="max-w-[1040px] mx-auto px-4 md:px-6 pt-12 pb-8">
        <header className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-klass font-semibold">{session.program} · week {session.week}, day {session.day}</div>
            <h1 className="font-display text-[26px] font-semibold leading-tight">{session.focus} · {METHOD}</h1>
          </div>
          <div className="text-sm text-muted"><span className="font-mono tabular-nums">{clock(Math.floor((now - startedAt) / 1000))}</span> · station {cur + 1} of {stations.length}</div>
        </header>

        {/* Station rail */}
        <ol className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-2">
          {stations.map((name, i) => (
            <li key={name}>
              <button onClick={() => go(i)} className={`w-full text-left rounded-card border px-3 py-2.5 h-full transition ${i === cur ? 'border-klass bg-surface shadow-[0_0_0_1px_var(--c-class)]' : done(i) ? 'border-line bg-surface' : 'border-line'}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold tabular-nums ${i === cur ? 'text-klass' : 'text-faint'}`}>{i + 1}</span>
                  {done(i) && <span className="text-done text-xs">✓</span>}
                </div>
                <div className={`text-[13px] leading-snug mt-0.5 line-clamp-2 ${i === cur ? 'font-semibold' : 'text-muted'}`}>{name}</div>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-5 grid gap-4 md:grid-cols-[1fr_340px]">
          <section className="rounded-panel border border-line bg-surface p-4 md:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">{stations[cur]}</h2>
              <button onClick={() => setShowInfo((s) => !s)} className="text-xs text-muted underline underline-offset-2">How it works</button>
            </div>
            {showInfo && method && <p className="text-sm text-muted mt-2 whitespace-pre-line">{method.description}</p>}
            <div className="mt-4"><MethodTimer key={timerKey} method={METHOD} /></div>
          </section>

          <aside className="rounded-panel border border-line bg-surface p-4 md:p-5 flex flex-col gap-4">
            <h3 className="text-[11px] uppercase tracking-[0.16em] text-faint">Reps per round</h3>
            {Array.from({ length: ROUNDS }, (_, r) => (
              <div key={r} className="flex items-center gap-3">
                <span className="text-sm text-muted w-16">Round {r + 1}</span>
                <div className="flex gap-1.5 flex-wrap">
                  {[6, 8, 10, 12, 15].map((v) => (
                    <button key={v} onClick={() => setReps((cur2) => cur2.map((row, i) => (i !== cur ? row : row.map((x, k) => (k === r ? (x === v ? null : v) : x)))))}
                      className={`w-9 h-9 rounded-full text-sm tabular-nums border ${reps[cur][r] === v ? 'bg-klass border-klass text-white' : 'border-line text-muted'}`}>{v}</button>
                  ))}
                </div>
              </div>
            ))}
            <div className="text-xs text-faint">Total this station: <b className="text-ink tabular-nums">{reps[cur].reduce<number>((a, b) => a + (b ?? 0), 0)}</b> reps</div>
            <button onClick={() => go(Math.min(stations.length - 1, cur + 1))} disabled={cur === stations.length - 1}
              className="mt-auto h-12 rounded-panel bg-klass text-white font-semibold disabled:opacity-30">Next station</button>
          </aside>
        </div>
      </div>
    </div>
  )
}
