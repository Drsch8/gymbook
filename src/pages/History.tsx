import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { getSessions, getPlannedWorkouts, savePlannedWorkout, deletePlannedWorkout, deleteSession } from '../db'
import { nanoid } from '../utils/nanoid'
import { JournalHeader, JournalEmpty } from '../components/JournalHeader'
import { FOG_PROGRAMS, flattenFogProgram } from '../data/fogPrograms'
import type { Session, TrackingType, PlannedWorkout } from '../types'

// ── Helpers ───────────────────────────────────────────────────────────────────

function toYMD(date: Date) { return date.toISOString().slice(0, 10) }

function formatDuration(session: Session) {
  if (!session.finishedAt) return null
  const mins = Math.round((new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime()) / 60000)
  if (mins < 60) return `${mins} min`
  return `${Math.floor(mins / 60)}h ${mins % 60}m`
}

// Program name + session count, resolved once (the programs are static).
const PROGRAM_INFO: Record<string, { name: string; total: number }> = Object.fromEntries(
  FOG_PROGRAMS.map(p => [p.id, { name: p.name, total: flattenFogProgram(p).length }])
)

// Which class program a session belongs to, or undefined for free training.
// Sessions logged before `fogProgramId` was stored fall back to the
// `fog_<programId>_` exercise ids that class sessions generate.
function classProgramId(session: Session): string | undefined {
  if (session.fogProgramId) return session.fogProgramId
  for (const ex of session.exercises) {
    const match = /^fog_([a-z0-9]+)_/.exec(ex.exerciseId)
    if (match) return match[1]
  }
  return undefined
}

function sessionVolume(session: Session) {
  return session.exercises.reduce((t, ex) =>
    t + ex.sets.filter(s => s.completed).reduce((u, s) => u + (s.reps ?? 0) * (s.weight ?? 0), 0), 0)
}

// ── Segmented control ─────────────────────────────────────────────────────────

type View = 'calendar' | 'feed' | 'records'

function SegmentedControl({ value, onChange }: { value: View; onChange: (v: View) => void }) {
  const opts: { label: string; value: View }[] = [
    { label: 'Calendar', value: 'calendar' },
    { label: 'Feed',     value: 'feed' },
    { label: 'Records',  value: 'records' },
  ]
  return (
    <div className="history-tabs flex bg-elevated rounded-card p-1 gap-1">
      {opts.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            value === o.value ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ── Calendar view ─────────────────────────────────────────────────────────────

const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
function pad2(n: number) { return String(n).padStart(2, '0') }

function getCalendarDays(year: number, month: number): (number | null)[] {
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  return [...Array<null>(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]
}

const PLAN_CHIPS = ['Legs', 'Upper', 'Push', 'Pull', 'Core', 'Cardio', 'Full Body']

function CalendarView({ sessions, navigate: navigateTo }: { sessions: Session[]; navigate: (id: string) => void }) {
  const today = toYMD(new Date())
  const navigate = useNavigate()
  const [viewDate, setViewDate] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() } })
  const [selected, setSelected] = useState<string | null>(today)
  const planned = useLiveQuery(() => getPlannedWorkouts(), []) ?? []
  const [planTitle, setPlanTitle] = useState('')
  const [planning, setPlanning] = useState(false)

  const sessionsByDate = useMemo(() => {
    const m: Record<string, Session[]> = {}
    sessions.forEach(s => { if (!m[s.date]) m[s.date] = []; m[s.date].push(s) })
    return m
  }, [sessions])

  const plannedByDate = useMemo(() => {
    const m: Record<string, PlannedWorkout> = {}
    planned.forEach(p => { m[p.date] = p })
    return m
  }, [planned])

  const { year, month } = viewDate
  const days = getCalendarDays(year, month)
  const monthLabel = new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const selectedSessions = selected ? (sessionsByDate[selected] ?? []) : []
  const selectedPlan = selected ? plannedByDate[selected] : null

  function handleDayClick(dateStr: string) {
    if (selected === dateStr) {
      setSelected(null)
      setPlanning(false)
    } else {
      setSelected(dateStr)
      setPlanning(false)
      setPlanTitle('')
    }
  }

  async function savePlan() {
    if (!selected) return
    const plan: PlannedWorkout = { id: nanoid(), date: selected, title: planTitle.trim() || undefined }
    await savePlannedWorkout(plan)
    setPlanning(false)
    setPlanTitle('')
  }

  async function removePlan(id: string) {
    await deletePlannedWorkout(id)
  }

  return (
    <div className="calendar-layout">
      <div className="calendar-month bg-surface border border-line rounded-panel overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-line">
          <button onClick={() => setViewDate(v => { const d = new Date(v.year, v.month - 1, 1); return { year: d.getFullYear(), month: d.getMonth() } })}
            className="w-8 h-8 flex items-center justify-center text-faint hover:text-ink hover:bg-elevated rounded-card transition-colors text-lg">‹</button>
          <span className="text-sm font-semibold text-ink">{monthLabel}</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => { const d = new Date(); setViewDate({ year: d.getFullYear(), month: d.getMonth() }); setSelected(today) }}
              className="w-8 h-8 flex items-center justify-center text-faint hover:text-ink hover:bg-elevated rounded-card transition-colors"
              aria-label="Heute"
              title="Heute"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>
            <button onClick={() => setViewDate(v => { const d = new Date(v.year, v.month + 1, 1); return { year: d.getFullYear(), month: d.getMonth() } })}
              className="w-8 h-8 flex items-center justify-center text-faint hover:text-ink hover:bg-elevated rounded-card transition-colors text-lg">›</button>
          </div>
        </div>
        <div className="px-3 pb-3 pt-2">
          <div className="grid grid-cols-7 mb-1">
            {DOW.map(d => <div key={d} className="text-center text-[10px] font-medium text-faint py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {days.map((day, i) => {
              if (day === null) return <div key={`e-${i}`} />
              const dateStr = `${year}-${pad2(month + 1)}-${pad2(day)}`
              const hasSession = !!sessionsByDate[dateStr]
              const hasPlan = !!plannedByDate[dateStr]
              const isToday = dateStr === today
              const isSelected = dateStr === selected
              const isPast = dateStr < today
              const isMissed = hasPlan && isPast && !hasSession
              return (
                <button key={dateStr} onClick={() => handleDayClick(dateStr)}
                  className={[
                    'relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors text-sm',
                    isSelected ? 'bg-brand text-brand-ink font-semibold' : '',
                    !isSelected && hasSession ? 'text-ink hover:bg-elevated font-medium' : '',
                    !isSelected && !hasSession && hasPlan ? 'text-muted hover:bg-elevated font-medium' : '',
                    !isSelected && !hasSession && !hasPlan && isPast ? 'text-faint opacity-60' : '',
                    !isSelected && !hasSession && !hasPlan && !isPast && !isToday ? 'text-faint hover:bg-elevated' : '',
                    isToday && !isSelected ? 'ring-1 ring-brand' : '',
                  ].join(' ')}
                >
                  {day}
                  {hasSession && (
                    <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${isSelected ? 'bg-brand-ink' : 'bg-brand'}`} />
                  )}
                  {!hasSession && hasPlan && (
                    <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full border ${
                      isSelected ? 'border-brand-ink' : isMissed ? 'border-faint' : 'border-muted'
                    }`} />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 px-4 pb-3 pt-0">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-brand inline-block" />
            <span className="text-[10px] text-faint">Logged</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full border border-muted inline-block" />
            <span className="text-[10px] text-faint">Planned</span>
          </div>
        </div>
      </div>

      {selected && (
        <div className="calendar-agenda space-y-3">
          <p className="text-xs font-bold font-body text-faint uppercase tracking-wider">
            {new Date(selected + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>

          {selectedSessions.map(s => (
            <SwipeableSessionCard key={s.id} session={s} onOpen={() => navigateTo(s.id)} onDelete={() => deleteSession(s.id)} />
          ))}

          {selectedSessions.length === 0 && !selectedPlan && !planning && (
            <button
              onClick={() => setPlanning(true)}
              className="w-full py-3 rounded-2xl border border-dashed border-line text-faint text-sm hover:border-faint hover:text-muted bg-surface transition-colors"
            >
              + Plan a workout
            </button>
          )}

          {planning && (
            <div className="bg-surface border border-line rounded-panel px-4 py-3 space-y-3">
              <p className="text-xs font-bold font-body text-faint uppercase tracking-wider">Plan workout</p>
              <input
                type="text"
                value={planTitle}
                onChange={e => setPlanTitle(e.target.value)}
                placeholder="Title (optional)"
                style={{ fontSize: '16px' }}
                className="w-full bg-bg border border-line rounded-card px-3 py-2 text-sm text-ink placeholder-faint focus:outline-none focus:border-brand"
              />
              <div className="flex flex-wrap gap-1.5">
                {PLAN_CHIPS.map(chip => (
                  <button key={chip} onClick={() => setPlanTitle(prev => prev === chip ? '' : chip)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      planTitle === chip ? 'bg-ink text-bg' : 'bg-elevated text-muted hover:bg-line'
                    }`}>
                    {chip}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={savePlan}
                  className="flex-1 py-2 rounded-card bg-brand text-brand-ink text-sm font-semibold transition-colors">
                  Save plan
                </button>
                <button onClick={() => { setPlanning(false); setPlanTitle('') }}
                  className="px-4 py-2 rounded-xl border border-line text-muted text-sm hover:bg-elevated transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {selectedPlan && selectedSessions.length === 0 && (
            <div className="bg-surface border border-line rounded-panel px-4 py-3">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {selectedPlan.title ?? 'Planned workout'}
                  </p>
                  <p className="text-xs text-faint mt-0.5">{selected! < today ? 'Missed' : 'Scheduled'}</p>
                </div>
                <button onClick={() => removePlan(selectedPlan.id)}
                  className="text-xs text-faint hover:text-danger transition-colors">
                  Remove
                </button>
              </div>
              <button
                onClick={() => navigate('/session/new', { state: { name: selectedPlan.title } })}
                className="w-full py-2.5 rounded-card bg-brand text-brand-ink text-sm font-semibold transition-colors"
              >
                {selected! < today ? 'Log this workout' : 'Start this workout'}
              </button>
            </div>
          )}

          {selectedPlan && selectedSessions.length > 0 && (
            <div className="flex items-center justify-between px-1">
              <span className="text-xs text-faint">
                Plan: {selectedPlan.title ?? 'Workout'} ✓
              </span>
              <button onClick={() => removePlan(selectedPlan.id)}
                className="text-xs text-faint hover:text-danger transition-colors">
                Remove plan
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Feed view ─────────────────────────────────────────────────────────────────

function FeedView({ sessions, navigate }: { sessions: Session[]; navigate: (id: string) => void }) {
  const grouped = useMemo(() => {
    const map: Record<string, Session[]> = {}
    for (const s of sessions) {
      const key = s.date.slice(0, 7)
      if (!map[key]) map[key] = []
      map[key].push(s)
    }
    return map
  }, [sessions])

  const months = Object.keys(grouped).sort().reverse()

  return (
    <div className="space-y-6">
      {months.map(key => {
        const [y, m] = key.split('-').map(Number)
        const label = new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
        return (
          <div key={key}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold font-body text-faint uppercase tracking-widest">{label}</span>
              <span className="text-xs text-faint">{grouped[key].length} session{grouped[key].length !== 1 ? 's' : ''}</span>
            </div>
            <div className="space-y-2">
              {grouped[key].map(s => <SessionCard key={s.id} session={s} onClick={() => navigate(s.id)} />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Shared session card ───────────────────────────────────────────────────────

const SWIPE_REVEAL = 80

function SwipeableSessionCard({ session, onOpen, onDelete }: { session: Session; onOpen: () => void; onDelete: () => void }) {
  const slideRef = useRef<HTMLDivElement>(null)
  const swipeXRef = useRef(0)
  const setSlideX = (x: number, animated: boolean) => {
    swipeXRef.current = x
    const el = slideRef.current
    if (!el) return
    el.style.transition = animated ? 'transform 0.22s ease' : 'none'
    el.style.transform  = `translateX(${x}px)`
  }

  useEffect(() => {
    const el = slideRef.current
    if (!el) return
    const s = { startX: 0, startY: 0, dir: null as 'h' | 'v' | null, baseX: 0 }

    const onStart = (e: TouchEvent) => {
      s.startX = e.touches[0].clientX
      s.startY = e.touches[0].clientY
      s.dir    = null
      s.baseX  = swipeXRef.current
    }
    const onMove = (e: TouchEvent) => {
      const dx = e.touches[0].clientX - s.startX
      const dy = e.touches[0].clientY - s.startY
      if (!s.dir) {
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5)
          s.dir = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'
        return
      }
      if (s.dir === 'v') return
      e.preventDefault()
      setSlideX(Math.max(-SWIPE_REVEAL, Math.min(0, s.baseX + dx)), false)
    }
    const onEnd = () => {
      if (s.dir === 'h')
        setSlideX(swipeXRef.current < -SWIPE_REVEAL / 2 ? -SWIPE_REVEAL : 0, true)
    }

    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove',  onMove,  { passive: false })
    el.addEventListener('touchend',   onEnd,   { passive: true })
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove',  onMove)
      el.removeEventListener('touchend',   onEnd)
    }
  }, [])

  return (
    <div className="overflow-hidden rounded-2xl">
      <div
        ref={slideRef}
        className="flex"
        style={{ width: `calc(100% + ${SWIPE_REVEAL}px)`, touchAction: 'pan-y' }}
      >
        <div className="flex-1 min-w-0">
          <SessionCard session={session} onClick={onOpen} />
        </div>
        <button
          className="flex-shrink-0 flex items-center justify-center bg-danger text-white text-xs font-semibold"
          style={{ width: SWIPE_REVEAL }}
          onClick={() => { setSlideX(0, true); onDelete() }}
          aria-label="Delete session"
        >
          Delete
        </button>
      </div>
    </div>
  )
}

function SessionCard({ session, onClick }: { session: Session; onClick: () => void }) {
  const vol = sessionVolume(session)
  const dur = formatDuration(session)
  const sets = session.exercises.reduce((n, e) => n + e.sets.filter(s => s.completed).length, 0)
  const dateLabel = new Date(session.date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  const programId = classProgramId(session)
  const isClass = !!programId
  const info = programId ? PROGRAM_INFO[programId] : undefined
  const classDetail = [info?.name, session.method].filter(Boolean).join(' · ')
  // Which session of the program this was (1-based). Absent on sessions logged
  // before the index was recorded.
  const position = info && session.fogSessionIndex !== undefined
    ? `${session.fogSessionIndex + 1} / ${info.total}`
    : undefined

  return (
    <button onClick={onClick}
      className="w-full bg-surface border border-line rounded-panel px-4 py-3 text-left hover:border-faint transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-ink text-sm truncate">
            {session.name ? `${dateLabel}, ${session.name}` : dateLabel}
          </p>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
              isClass ? 'bg-klass text-white' : 'bg-elevated text-muted'
            }`}>
              {isClass ? 'Class' : 'Training'}
            </span>
            {isClass && classDetail && (
              <span className="text-[11px] text-muted truncate">{classDetail}</span>
            )}
            {isClass && position && (
              <span className="text-[11px] font-mono text-faint">{position}</span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-faint flex-wrap">
            <span>{session.exercises.length} exercise{session.exercises.length !== 1 ? 's' : ''}</span>
            <span>{sets} set{sets !== 1 ? 's' : ''}</span>
            {dur && <span>{dur}</span>}
            {vol > 0 && <span>{(vol / 1000).toFixed(1)}t vol.</span>}
          </div>
        </div>
        <svg className="w-4 h-4 text-faint shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
      {session.exercises.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {session.exercises.map(ex => (
            <span key={ex.id} className="text-xs bg-elevated text-muted px-2 py-0.5 rounded-full">
              {ex.exerciseName}
            </span>
          ))}
        </div>
      )}
    </button>
  )
}

// ── Records view ──────────────────────────────────────────────────────────────

interface PR {
  exerciseId: string
  exerciseName: string
  trackingType: TrackingType
  maxWeight?: number   // kg
  maxReps?: number
  maxDuration?: number // s
  achievedAt: string
}

function computeRecords(sessions: Session[]): PR[] {
  const map: Record<string, PR> = {}
  // Process oldest first so achievedAt reflects the date the PR was set
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date))
  for (const session of sorted) {
    for (const ex of session.exercises) {
      if (!map[ex.exerciseId]) {
        map[ex.exerciseId] = { exerciseId: ex.exerciseId, exerciseName: ex.exerciseName, trackingType: ex.trackingType, achievedAt: session.date }
      }
      const pr = map[ex.exerciseId]
      for (const set of ex.sets.filter(s => s.completed)) {
        if (set.weight != null && (pr.maxWeight == null || set.weight > pr.maxWeight)) {
          pr.maxWeight = set.weight
          pr.achievedAt = session.date
        }
        if (set.reps != null && (pr.maxReps == null || set.reps > pr.maxReps)) {
          pr.maxReps = set.reps
        }
        if (set.duration != null && (pr.maxDuration == null || set.duration > pr.maxDuration)) {
          pr.maxDuration = set.duration
        }
      }
    }
  }
  return Object.values(map).sort((a, b) => a.exerciseName.localeCompare(b.exerciseName))
}

function RecordsView({ sessions }: { sessions: Session[] }) {
  const records = useMemo(() => computeRecords(sessions), [sessions])
  const [filter, setFilter] = useState('')

  const filtered = records.filter(r => r.exerciseName.toLowerCase().includes(filter.toLowerCase()))

  return (
    <div className="space-y-3">
      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-faint pointer-events-none"
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
        </svg>
        <input type="text" value={filter} onChange={e => setFilter(e.target.value)}
          placeholder="Filter exercises…" style={{ fontSize: '16px' }}
          className="w-full bg-surface border border-line rounded-card pl-9 pr-4 py-2.5 text-sm text-ink placeholder-faint focus:outline-none focus:border-brand transition-colors" />
      </div>

      {filtered.length === 0
        ? <p className="text-center text-faint text-sm py-8">No records yet.</p>
        : (
          <div className="space-y-2">
            {filtered.map(pr => (
              <div key={pr.exerciseId} className="bg-surface border border-line rounded-panel px-4 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-ink text-sm truncate">{pr.exerciseName}</p>
                  <p className="text-xs text-faint mt-0.5">
                    {new Date(pr.achievedAt + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {pr.trackingType === 'reps_weight' && pr.maxWeight != null && (
                    <p className="font-semibold text-ink text-sm font-mono">{pr.maxWeight} kg</p>
                  )}
                  {pr.maxReps != null && (
                    <p className="text-xs text-muted font-mono">{pr.maxReps} reps</p>
                  )}
                  {pr.trackingType === 'time' && pr.maxDuration != null && (
                    <p className="font-semibold text-ink text-sm font-mono">{pr.maxDuration}s</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function History() {
  const navigate = useNavigate()
  const sessions = useLiveQuery(() => getSessions(500), [])
  const [view, setView] = useState<View>('calendar')

  if (!sessions) {
    return <div className="flex items-center justify-center h-64 text-faint text-sm">Loading…</div>
  }

  return (
    <div className="history-page px-[18px] pt-safe space-y-4">
      <JournalHeader eyebrow="MAKE ROOM FOR YOURSELF" title="Your calendar" description="A little planning. A steady rhythm. See where you’ve been and what’s next." action={<button className="journal-header-action" onClick={() => navigate('/recent')}>Training journal ↗</button>} />

      <SegmentedControl value={view} onChange={setView} />

      {view === 'calendar' && <CalendarView sessions={sessions} navigate={id => navigate(`/session/${id}`)} />}
      {view === 'feed'     && (sessions.length === 0
        ? <JournalEmpty title="A fresh page" description="Your completed sessions will build a story here." action={<button onClick={() => navigate('/classes')}>Explore classes ↗</button>} />
        : <FeedView sessions={sessions} navigate={id => navigate(`/session/${id}`)} />)}
      {view === 'records'  && (sessions.length === 0
        ? <JournalEmpty title="Your next personal best is ahead" description="Log your training to keep track of your strongest sets." />
        : <RecordsView sessions={sessions} />)}
    </div>
  )
}
