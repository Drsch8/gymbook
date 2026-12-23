import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ExerciseSet, SessionExercise } from '../types'

/**
 * Demo workout for the alternative setups. Lives only in memory: nothing is
 * written to the local database or the cloud.
 */

let n = 0
const id = () => `demo${++n}`
const s = (reps: number | undefined, weight: number | undefined, completed = false, duration?: number): ExerciseSet =>
  ({ id: id(), reps, weight, duration, completed })

export function demoExercises(): SessionExercise[] {
  return [
    { id: id(), exerciseId: 'bench_press', exerciseName: 'Bench Press', trackingType: 'reps_weight',
      sets: [s(8, 60, true), s(8, 60, true), s(8, 62.5), s(6, 62.5)] },
    { id: id(), exerciseId: 'overhead_press', exerciseName: 'Overhead Press', trackingType: 'reps_weight',
      sets: [s(8, 40), s(8, 40), s(8, 40)] },
    { id: id(), exerciseId: 'incline_bench_press', exerciseName: 'Incline Bench Press', trackingType: 'reps_weight',
      sets: [s(10, 45), s(10, 45), s(10, 45)] },
    { id: id(), exerciseId: 'lateral_raise', exerciseName: 'Lateral Raise', trackingType: 'reps_weight',
      sets: [s(12, 8), s(12, 8), s(12, 8)] },
    { id: id(), exerciseId: 'plank', exerciseName: 'Plank', trackingType: 'time',
      sets: [s(undefined, undefined, false, 45), s(undefined, undefined, false, 45)] },
    { id: id(), exerciseId: 'push_up', exerciseName: 'Push-up', trackingType: 'reps_only',
      sets: [s(15, undefined), s(15, undefined)] },
  ]
}

/** What the same workout looked like last time, per exercise id. */
export const PREVIOUS: Record<string, { reps?: number; weight?: number; duration?: number }> = {
  bench_press: { reps: 8, weight: 57.5 },
  overhead_press: { reps: 8, weight: 37.5 },
  incline_bench_press: { reps: 10, weight: 42.5 },
  lateral_raise: { reps: 12, weight: 7 },
  plank: { duration: 40 },
  push_up: { reps: 14 },
}

export const MUSCLES: Record<string, string[]> = {
  bench_press: ['Chest', 'Triceps', 'Shoulders'], overhead_press: ['Shoulders', 'Triceps'], incline_bench_press: ['Chest', 'Shoulders'],
  lateral_raise: ['Shoulders'], plank: ['Abs'], push_up: ['Chest', 'Triceps'],
}

export const REST_SECONDS = 90

export function setLabel(ex: SessionExercise, set: ExerciseSet | { reps?: number; weight?: number; duration?: number } | undefined): string {
  if (!set) return '—'
  if (ex.trackingType === 'time') return set.duration != null ? `${set.duration} s` : '—'
  if (ex.trackingType === 'reps_only') return set.reps != null ? `${set.reps} reps` : '—'
  return `${set.reps ?? '–'} × ${set.weight ?? '–'} kg`
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}

export const clock = (sec: number) => {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`
}

export function useDemoSession() {
  const [items, setItems] = useState<SessionExercise[]>(demoExercises)
  const [lastCompleted, setLastCompleted] = useState(0)
  /** A time-tracked set whose countdown is running. */
  const [timing, setTiming] = useState<{ ex: number; set: number } | null>(null)
  const startedAt = useRef(Date.now() - 23 * 60 * 1000 - 14 * 1000)

  const update = useCallback((ex: number, set: number, patch: Partial<ExerciseSet>) => {
    setItems((cur) => cur.map((e, i) => (i !== ex ? e : { ...e, sets: e.sets.map((x, j) => (j === set ? { ...x, ...patch } : x)) })))
  }, [])

  const replace = useCallback((ex: number, next: SessionExercise) => setItems((cur) => cur.map((e, i) => (i === ex ? next : e))), [])

  const toggle = useCallback((ex: number, set: number) => {
    setItems((cur) => {
      const was = cur[ex].sets[set].completed
      if (!was) setLastCompleted(Date.now())
      return cur.map((e, i) => (i !== ex ? e : { ...e, sets: e.sets.map((x, j) => (j === set ? { ...x, completed: !was } : x)) }))
    })
  }, [])

  const addSet = useCallback((ex: number) => {
    setItems((cur) => cur.map((e, i) => {
      if (i !== ex) return e
      const last = e.sets[e.sets.length - 1]
      return { ...e, sets: [...e.sets, { id: id(), reps: last?.reps, weight: last?.weight, duration: last?.duration, completed: false }] }
    }))
  }, [])

  const markRest = useCallback(() => setLastCompleted(Date.now()), [])

  const reset = useCallback(() => { setItems(demoExercises()); setLastCompleted(0); setTiming(null) }, [])

  const stats = useMemo(() => {
    let done = 0, total = 0, volume = 0, reps = 0
    for (const e of items) for (const x of e.sets) {
      total++
      if (!x.completed) continue
      done++
      reps += x.reps ?? 0
      if (e.trackingType === 'reps_weight') volume += (x.reps ?? 0) * (x.weight ?? 0)
    }
    // Next open set, in order.
    let ex = -1, set = -1
    outer: for (let i = 0; i < items.length; i++) for (let j = 0; j < items[i].sets.length; j++) if (!items[i].sets[j].completed) { ex = i; set = j; break outer }
    return { done, total, volume: Math.round(volume), reps, next: ex >= 0 ? { ex, set } : null }
  }, [items])

  return { items, update, replace, toggle, addSet, reset, markRest, lastCompleted, timing, setTiming, startedAt: startedAt.current, ...stats }
}
export type DemoSession = ReturnType<typeof useDemoSession>
