// AudioEngine (PLAN 8.3): plays pre-rendered cues through a WebAudio context. The context is injected so tests run
// on a fake; mute, volume and mute-when-hidden are applied before anything touches the context.
import { createSfx, type Cue, type CueName } from './sfx'

export interface AudioBufferLike {
  getChannelData(channel: number): Float32Array
}
export interface GainNodeLike {
  gain: { value: number }
  connect(dest: unknown): unknown
}
export interface SourceNodeLike {
  buffer: AudioBufferLike | null
  connect(dest: unknown): unknown
  start(when?: number): void
}
export interface AudioContextLike {
  state: string
  sampleRate: number
  destination: unknown
  createBuffer(channels: number, length: number, rate: number): AudioBufferLike
  createBufferSource(): SourceNodeLike
  createGain(): GainNodeLike
  resume(): Promise<void>
  close?(): Promise<void>
}

export interface AudioEngineOptions {
  createContext: () => AudioContextLike
  /** Defaults to document.hidden when a document exists. */
  isHidden?: () => boolean
  cues?: Record<CueName, Cue>
}

export class AudioEngine {
  private ctx: AudioContextLike | null = null
  private master: GainNodeLike | null = null
  private readonly buffers = new Map<CueName, AudioBufferLike>()
  private readonly cues: Record<CueName, Cue>
  private muted = false
  private volume = 0.8
  private muteWhenHidden = true
  private hidden: () => boolean

  constructor(private readonly opts: AudioEngineOptions) {
    this.cues = opts.cues ?? createSfx()
    this.hidden = opts.isHidden ?? (() => typeof document !== 'undefined' && document.hidden)
  }

  setMuted(muted: boolean): void {
    this.muted = muted
  }
  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0))
    if (this.master) this.master.gain.value = this.volume
  }
  setMuteWhenHidden(on: boolean): void {
    this.muteWhenHidden = on
  }
  isAudible(): boolean {
    return !this.muted && this.volume > 0 && !(this.muteWhenHidden && this.hidden())
  }

  /** Plays a cue; returns false when muted, hidden, silent or the context is unavailable. */
  play(name: CueName): boolean {
    if (!this.isAudible()) return false
    const ctx = this.context()
    if (!ctx || !this.master) return false
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
    const src = ctx.createBufferSource()
    src.buffer = this.buffer(ctx, name)
    src.connect(this.master)
    src.start(0)
    return true
  }

  /** Call from the first user gesture: browsers keep the context suspended until then. */
  unlock(): void {
    const ctx = this.context()
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  }

  dispose(): void {
    void this.ctx?.close?.()
    this.ctx = null
    this.master = null
    this.buffers.clear()
  }

  private context(): AudioContextLike | null {
    if (this.ctx) return this.ctx
    try {
      const ctx = this.opts.createContext()
      const master = ctx.createGain()
      master.gain.value = this.volume
      master.connect(ctx.destination)
      this.ctx = ctx
      this.master = master
    } catch {
      return null
    }
    return this.ctx
  }

  private buffer(ctx: AudioContextLike, name: CueName): AudioBufferLike {
    let buf = this.buffers.get(name)
    if (!buf) {
      const samples = this.cues[name].render(ctx.sampleRate)
      buf = ctx.createBuffer(1, samples.length, ctx.sampleRate)
      buf.getChannelData(0).set(samples)
      this.buffers.set(name, buf)
    }
    return buf
  }
}

type AudioCtor = new () => AudioContextLike

/** The real context, or null outside a browser. */
export function browserContext(): AudioContextLike {
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor }
  const Ctor = w.AudioContext ?? w.webkitAudioContext
  if (!Ctor) throw new Error('No WebAudio')
  return new Ctor()
}
