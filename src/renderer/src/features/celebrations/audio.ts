// The celebration cues play through one lazily created engine; tests swap in a fake.
import { AudioEngine, browserContext, type CueName } from '@renderer/audio'

let engine: AudioEngine | null = null

export function setCelebrationAudio(next: AudioEngine | null): void {
  engine = next
}

function get(): AudioEngine {
  engine ??= new AudioEngine({ createContext: browserContext })
  return engine
}

/** Plays `cue` when sound is on; never throws. */
export function playCue(cue: CueName, sound: boolean, volume: number): boolean {
  try {
    const audio = get()
    audio.setMuted(!sound)
    audio.setVolume(volume)
    return audio.play(cue)
  } catch {
    return false
  }
}
