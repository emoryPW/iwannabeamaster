// Synth voices (PLAN 8.3): pure sample generators, so a cue renders the same in the app and in a test.
// D major pentatonic: D E F# A B.
import { createRng } from '../feel/rng'

export const PENTATONIC = [0, 2, 4, 7, 9] as const // semitones above D
const D4 = 293.66

/** Frequency of the n-th pentatonic step above D4 (n = 0 is D4, 5 is D5). */
export function pentatonic(step: number): number {
  const octave = Math.floor(step / 5)
  const degree = ((step % 5) + 5) % 5
  const semis = octave * 12 + (PENTATONIC[degree] ?? 0)
  return D4 * 2 ** (semis / 12)
}

export interface Track {
  rate: number
  data: Float32Array
}

export function newTrack(rate: number, seconds: number): Track {
  return { rate, data: new Float32Array(Math.max(1, Math.ceil(seconds * rate))) }
}

/** Exponential decay envelope with a short linear attack so nothing clicks. */
function env(t: number, attack: number, decay: number): number {
  return Math.min(1, t / attack) * Math.exp(-t / decay)
}

function mixIn(
  track: Track,
  at: number,
  len: number,
  f: (t: number) => number,
  gain: number
): void {
  const start = Math.floor(at * track.rate)
  const n = Math.min(Math.ceil(len * track.rate), track.data.length - start)
  for (let i = 0; i < n; i++) {
    const idx = start + i
    track.data[idx] = (track.data[idx] ?? 0) + gain * f(i / track.rate)
  }
}

/** Singing bowl: inharmonic additive partials with slow decay. */
export function bowl(track: Track, at: number, freq: number, gain = 0.5, decay = 0.9): void {
  const partials: [number, number][] = [
    [1, 1],
    [2.71, 0.45],
    [5.2, 0.2]
  ]
  mixIn(
    track,
    at,
    decay * 5,
    (t) => {
      let s = 0
      for (const [m, a] of partials)
        s += a * Math.sin(2 * Math.PI * freq * m * t) * env(t, 0.01, decay / m)
      return s
    },
    gain / 1.65
  )
}

/** Bell: two-operator FM. */
export function bell(track: Track, at: number, freq: number, gain = 0.5, decay = 0.5): void {
  mixIn(
    track,
    at,
    decay * 6,
    (t) => {
      const mod = Math.sin(2 * Math.PI * freq * 3.5 * t) * 2.2 * Math.exp(-t / (decay * 0.5))
      return Math.sin(2 * Math.PI * freq * t + mod) * env(t, 0.003, decay)
    },
    gain
  )
}

/** Karplus-Strong plucked string. */
export function pluck(track: Track, at: number, freq: number, gain = 0.6, seed = 7): void {
  const rng = createRng(seed + Math.round(freq))
  const period = Math.max(2, Math.round(track.rate / freq))
  const line = Float32Array.from({ length: period }, () => rng() * 2 - 1)
  const total = Math.min(
    track.data.length - Math.floor(at * track.rate),
    Math.floor(track.rate * 1.2)
  )
  const start = Math.floor(at * track.rate)
  for (let i = 0; i < total; i++) {
    const k = i % period
    const next = (k + 1) % period
    const v = line[k] ?? 0
    line[k] = 0.5 * (v + (line[next] ?? 0)) * 0.996
    const fade = Math.min(1, i / (track.rate * 0.002))
    track.data[start + i] = (track.data[start + i] ?? 0) + gain * v * fade
  }
}

/** Woodblock click: a short damped sine pair. */
export function wood(track: Track, at: number, freq = 880, gain = 0.6): void {
  mixIn(
    track,
    at,
    0.12,
    (t) =>
      (Math.sin(2 * Math.PI * freq * t) + 0.5 * Math.sin(2 * Math.PI * freq * 2.3 * t)) *
      env(t, 0.001, 0.02),
    gain / 1.5
  )
}

/** Drum: a falling low sine plus a noise thump. */
export function drum(track: Track, at: number, gain = 0.8, seed = 3): void {
  const rng = createRng(seed)
  let phase = 0
  mixIn(
    track,
    at,
    0.9,
    (t) => {
      phase += (2 * Math.PI * (55 + 70 * Math.exp(-t / 0.08))) / track.rate
      return Math.sin(phase) * env(t, 0.002, 0.28) + (rng() * 2 - 1) * 0.15 * Math.exp(-t / 0.03)
    },
    gain / 1.1
  )
}

/** Wind chime: a triangle wave with a single delayed echo. */
export function chime(track: Track, at: number, freq: number, gain = 0.4, decay = 0.6): void {
  const tri = (t: number): number => (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * freq * t))
  for (const [delay, g] of [
    [0, 1],
    [0.18, 0.35]
  ] as const) {
    mixIn(track, at + delay, decay * 4, (t) => tri(t) * env(t, 0.004, decay), gain * g)
  }
}

/** Whoosh: low-passed noise swelling and fading. */
export function whoosh(track: Track, at: number, len = 0.5, gain = 0.4, seed = 11): void {
  const rng = createRng(seed)
  let lp = 0
  mixIn(
    track,
    at,
    len,
    (t) => {
      const x = t / len
      const cutoff = 0.02 + 0.2 * Math.sin(Math.PI * x)
      lp += cutoff * (rng() * 2 - 1 - lp)
      return lp * Math.sin(Math.PI * x) ** 2 * 4
    },
    gain
  )
}

/** Scale to a peak of `peak` (default -1 dBFS) so no cue clips after the master gain. */
export function normalize(track: Track, peak = 0.89): Float32Array {
  let max = 0
  for (const v of track.data) max = Math.max(max, Math.abs(v))
  if (max === 0) return track.data
  const k = peak / max
  for (let i = 0; i < track.data.length; i++) track.data[i] = (track.data[i] ?? 0) * k
  return track.data
}
