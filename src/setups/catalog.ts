export interface GymSetup { id: string; name: string; tagline: string; idea: string; good: string; bg: string; fg: string }

export const GYM_SETUPS: GymSetup[] = [
  { id: 'focus', name: 'Focus', tagline: 'One set on screen', idea: 'The exercise, the set you’re on, what you did last time and one big button. Rest and timed sets take over the same space.', good: 'Phone on the bench, nothing else to look at', bg: '#1F5F8B', fg: '#FFFFFF' },
  { id: 'logbook', name: 'Logbook', tagline: 'The paper training log', idea: 'The whole workout as one table. Every set is a cell: tap to edit, tick to log. The rest timer sits along the bottom.', good: 'Seeing the full plan, tablets and desktop', bg: '#F5F7F9', fg: '#22313F' },
  { id: 'coach', name: 'Coach', tagline: 'What’s next, in one sentence', idea: '“Do 8 reps at 62.5 kg.” Confirm it, adjust it or skip it; what you did collects below as a running log.', good: 'Following a plan without thinking', bg: '#1A2230', fg: '#E3E9F0' },
  { id: 'station', name: 'Station', tagline: 'A class as a row of stations', idea: 'The class session’s exercises as stations. The method timer runs the clock for the current one; log reps per round and move on.', good: 'Bodyweight classes and interval methods', bg: '#5B4BB0', fg: '#FFFFFF' },
  { id: 'board', name: 'Board', tagline: 'The session at a glance', idea: 'Time, sets, volume and muscles worked on top, a tile per exercise with its progress. Open a tile to log with the familiar exercise card.', good: 'Supersets and jumping between exercises', bg: '#E8EEF3', fg: '#22313F' },
]
