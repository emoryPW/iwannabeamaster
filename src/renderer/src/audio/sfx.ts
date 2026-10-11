// The cue set (PLAN 8.3): each cue is a recipe of voices plus the length cap it is tested against.
import {
  bell,
  bowl,
  chime,
  drum,
  newTrack,
  normalize,
  pentatonic,
  pluck,
  whoosh,
  wood,
  type Track
} from './voices'

export type CueName =
  | 'start'
  | 'stop'
  | 'benchmark'
  | 'achievement'
  | 'rankUp'
  | 'dailyTarget'
  | 'prompt'
  | 'error'
  | 'tick'

export interface Cue {
  name: CueName
  /** Hard cap on the rendered length in seconds. */
  maxSec: number
  /** Render to mono samples at `rate`, peak at most -1 dBFS. */
  render(rate: number): Float32Array
}

function cue(name: CueName, maxSec: number, build: (t: Track) => void): Cue {
  return {
    name,
    maxSec,
    render(rate) {
      const track = newTrack(rate, maxSec)
      build(track)
      const fade = Math.min(track.data.length, Math.floor(rate * 0.05))
      for (let i = 0; i < fade; i++) {
        const j = track.data.length - fade + i
        track.data[j] = (track.data[j] ?? 0) * (0.5 + 0.5 * Math.cos((Math.PI * (i + 1)) / fade))
      }
      return normalize(track)
    }
  }
}

export function createSfx(): Record<CueName, Cue> {
  return {
    start: cue('start', 2.5, (t) => bowl(t, 0, pentatonic(0), 0.6, 0.8)),
    stop: cue('stop', 2.5, (t) => {
      bowl(t, 0, pentatonic(3), 0.5, 0.7)
      bowl(t, 0.25, pentatonic(0), 0.6, 0.9)
    }),
    benchmark: cue('benchmark', 1.8, (t) => {
      pluck(t, 0, pentatonic(5))
      pluck(t, 0.14, pentatonic(7))
    }),
    achievement: cue('achievement', 3, (t) => {
      ;[5, 7, 8, 10].forEach((s, i) => bell(t, i * 0.12, pentatonic(s), 0.5, 0.6))
    }),
    rankUp: cue('rankUp', 4, (t) => {
      drum(t, 0)
      ;[3, 5, 7, 8, 10].forEach((s, i) => bell(t, 0.3 + i * 0.16, pentatonic(s), 0.45, 0.7))
      bowl(t, 1.1, pentatonic(0), 0.5, 1.0)
    }),
    dailyTarget: cue('dailyTarget', 2.5, (t) => {
      ;[5, 6, 7, 8, 9].forEach((s, i) => chime(t, i * 0.09, pentatonic(s), 0.4, 0.5))
      whoosh(t, 0, 0.4, 0.15)
    }),
    prompt: cue('prompt', 0.8, (t) => {
      wood(t, 0, 880)
      wood(t, 0.18, 1175)
    }),
    error: cue('error', 1, (t) => {
      wood(t, 0, 330, 0.7)
      pluck(t, 0.1, pentatonic(-3), 0.5)
    }),
    // One soft pip of the Results XP bar.
    tick: cue('tick', 0.2, (t) => wood(t, 0, 1568, 0.4))
  }
}
