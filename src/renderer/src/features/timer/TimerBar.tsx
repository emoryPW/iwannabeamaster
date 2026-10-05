// The timer bar (PLAN 2.3, 8.1): node picker, mode, Start / Pause / Stop, countdown progress and the dialogs.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TimerView } from '@shared/contract'
import type { Id } from '@shared/types'
import { AudioEngine, browserContext } from '@renderer/audio'
import { useCore, useDerived, useDispatch, usePrefs, useTimerView } from '@renderer/data'
import { Button, ProgressBar, Select, useAnnounce, useToast } from '@renderer/ui'
import { DurationField } from '@renderer/ui'
import { clock, COUNTDOWN_PRESETS } from './format'
import { NodePicker, usePickerItems } from './NodePicker'
import { GoalReached, NoticeDialog, StillPracticing, useNodeTitle } from './Prompts'

let shared: AudioEngine | null = null
const defaultAudio = (): AudioEngine =>
  (shared ??= new AudioEngine({ createContext: browserContext }))

export interface TimerBarProps {
  /** Test seam: the audio engine (default: one shared WebAudio engine). */
  audio?: AudioEngine
}

type Active = Extract<TimerView, { kind: 'running' | 'paused' }>
const isActive = (v: TimerView): v is Active => v.kind !== 'idle'

/** True when the focused element uses Space itself (typing, activating a control). */
function takesSpace(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return (
    /^(input|textarea|select|button|a|summary)$/i.test(target.tagName) ||
    /^(button|link|tab|checkbox|switch|menuitem|option|combobox|textbox|treeitem|row)$/.test(
      target.getAttribute('role') ?? ''
    )
  )
}

/**
 * Main pushes a view only on a side effect (about every 15 s while running), so count forward locally:
 * the elapsed seconds of the open segment = the pushed value + whole seconds since the view arrived.
 */
function useLiveElapsed(timer: TimerView): number {
  const { ctx } = useCore()
  const [seen, setSeen] = useState<{ view: TimerView; at: number }>({
    view: timer,
    at: ctx.now()
  })
  if (seen.view !== timer) setSeen({ view: timer, at: ctx.now() })
  const [, bump] = useState(0)
  const running = timer.kind === 'running'
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => bump((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [running])
  if (timer.kind !== 'running') return 0
  return (
    timer.elapsedSec +
    Math.max(0, Math.floor((ctx.now() - (seen.view === timer ? seen.at : ctx.now())) / 1000))
  )
}

export function TimerBar({ audio }: TimerBarProps): React.JSX.Element {
  const { t } = useTranslation('timer')
  const dispatch = useDispatch()
  const toast = useToast()
  const announce = useAnnounce()
  const title = useNodeTitle()
  const timer = useTimerView()
  const [prefs, updatePrefs] = usePrefs()
  const items = usePickerItems()
  const engine = useMemo(() => audio ?? defaultAudio(), [audio])
  useEffect(() => {
    engine.setMuted(!prefs.sound || prefs.quiet)
    engine.setVolume(prefs.volume)
  }, [engine, prefs.sound, prefs.quiet, prefs.volume])

  const [pick, setPicked] = useState<{ id: Id; runId: Id | null } | null>(null)
  const [mode, setMode] = useState('sw')
  const [custom, setCustom] = useState<number | null>(25)
  const [goalDismissed, setGoalDismissed] = useState<Id | null>(null)
  const active = isActive(timer) ? timer : null
  const live = useLiveElapsed(timer)
  const runId = active?.runId ?? null
  // Time already committed (pause, resume) under this run: the open segment's view does not include it.
  const committed = useDerived(
    'timer-run-committed',
    ({ state }) => {
      let sum = 0
      if (runId !== null)
        for (const x of state.sessions.values())
          if (x.runId === runId && x.deletedAt === null) sum += x.durationSec
      return sum
    },
    { deps: [runId] }
  )
  // A pick belongs to the run state it was made in: any run start or end (seen here) drops it.
  const [seenRun, setSeenRun] = useState<Id | null>(runId)
  if (seenRun !== runId) {
    setSeenRun(runId)
    setPicked(null)
  }

  const known = (id: Id | null | undefined): id is Id => !!id && items.some((i) => i.id === id)
  const picked = pick && pick.runId === runId && seenRun === runId ? pick.id : null
  const nodeId = known(picked)
    ? picked
    : known(active?.nodeId)
      ? active.nodeId
      : known(prefs.lastNodeId)
        ? prefs.lastNodeId
        : (items[0]?.id ?? null)

  const targetSec =
    mode === 'sw' ? undefined : mode === 'custom' ? (custom ?? 0) * 60 : Number(mode) * 60
  const canStart = nodeId !== null && (mode !== 'custom' || (custom ?? 0) > 0)
  const sameNode = timer.kind === 'running' && timer.nodeId === nodeId

  const start = async (): Promise<void> => {
    if (!nodeId) return
    engine.unlock()
    const before = timer
    const reply = await dispatch(
      {
        t: 'timer.start',
        nodeId,
        mode: targetSec === undefined ? 'stopwatch' : 'countdown',
        ...(targetSec === undefined ? {} : { targetSec })
      },
      { noUndo: true }
    )
    if (!reply.ok) return
    if (prefs.lastNodeId !== nodeId) void updatePrefs({ lastNodeId: nodeId })
    engine.play('start')
    announce(t('announce.started'))
    const saved = reply.value.applied?.summary
    if (before.kind === 'running' && saved) {
      toast.show({
        tone: 'success',
        message:
          saved.addedSec < 60
            ? t('toast.switchedSec', {
                seconds: saved.addedSec,
                from: title(saved.nodeId),
                to: title(nodeId)
              })
            : t('toast.switched', {
                minutes: Math.round(saved.addedSec / 60),
                from: title(saved.nodeId),
                to: title(nodeId)
              })
      })
    } else if (before.kind === 'running') {
      toast.show({ tone: 'info', message: t('toast.switchedShort', { to: title(nodeId) }) })
    }
  }
  const pause = async (): Promise<void> => {
    const r = await dispatch({ t: 'timer.pause' }, { noUndo: true })
    if (r.ok) announce(t('announce.paused'))
  }
  const resume = (): Promise<unknown> => dispatch({ t: 'timer.resume' }, { noUndo: true })
  const stop = async (): Promise<void> => {
    const r = await dispatch({ t: 'timer.stop' }, { noUndo: true })
    if (r.ok) {
      engine.play('stop')
      announce(t('announce.stopped'))
    }
  }

  // Space toggles the timer (PLAN 8.1) unless a field, button, link or dialog has the keyboard.
  const toggleRef = useRef<() => void>(() => undefined)
  useEffect(() => {
    toggleRef.current = () => {
      if (timer.kind === 'running') void pause()
      else if (timer.kind === 'paused') void resume()
      else if (canStart) void start()
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== ' ' || e.defaultPrevented || e.repeat || e.isComposing) return
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      if (takesSpace(e.target)) return
      if (document.querySelector('[aria-modal="true"]')) return
      e.preventDefault()
      toggleRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Elapsed time is spoken at most once a minute, and only while running.
  const lastMinute = useRef<{ runId: Id | null; minute: number }>({ runId: null, minute: 0 })
  const elapsed = timer.kind === 'idle' ? 0 : committed + live
  useEffect(() => {
    if (runId === null) {
      lastMinute.current = { runId: null, minute: 0 }
      return
    }
    if (timer.kind !== 'running') return
    if (lastMinute.current.runId !== runId) lastMinute.current = { runId, minute: 0 }
    const minute = Math.floor(elapsed / 60)
    if (minute > 0 && minute !== lastMinute.current.minute) {
      lastMinute.current.minute = minute
      announce(t('announce.elapsed', { count: minute }))
    }
  }, [timer.kind, runId, elapsed, announce, t])

  const promptOpen = timer.kind === 'running' && timer.promptDue
  const goalOpen =
    timer.kind === 'running' &&
    timer.targetSec !== null &&
    live >= timer.targetSec &&
    goalDismissed !== timer.runId &&
    !promptOpen
  const cue = promptOpen ? 'prompt' : goalOpen ? 'stop' : null
  useEffect(() => {
    if (cue) engine.play(cue)
  }, [cue, engine])

  const countdown = active?.mode === 'countdown' && active.targetSec !== null
  const total = countdown && timer.kind === 'running' ? timer.targetSec : null
  const shown =
    timer.kind === 'running'
      ? total !== null
        ? Math.abs(total - live)
        : committed + live
      : timer.kind === 'paused' && timer.targetSec !== null
        ? timer.targetSec
        : timer.kind === 'paused'
          ? committed
          : 0
  const whole = Math.max((total ?? 0) + committed, 1)
  const progress = total !== null ? Math.min(committed + live, whole) : 0
  const over = total !== null && timer.kind === 'running' && live > total
  const status =
    timer.kind === 'paused'
      ? t(
          timer.pausedReason === 'sleep'
            ? 'bar.pausedSleep'
            : timer.pausedReason === 'gap'
              ? 'bar.pausedGap'
              : 'bar.paused'
        )
      : timer.kind === 'running'
        ? t('bar.running')
        : ''

  const modeOptions = [
    { value: 'sw', label: t('bar.modeStopwatch') },
    ...COUNTDOWN_PRESETS.map((m) => ({
      value: String(m),
      label: t('bar.modeMinutes', { count: m })
    })),
    { value: 'custom', label: t('bar.modeCustom') }
  ]

  return (
    <div
      role="group"
      aria-label={t('bar.label')}
      data-testid="timer-bar"
      className="flex min-w-0 flex-1 flex-wrap items-end gap-3"
    >
      <NodePicker items={items} value={nodeId} onChange={(id) => setPicked({ id, runId })} />
      <Select
        label={t('bar.mode')}
        value={mode}
        options={modeOptions}
        onChange={setMode}
        testId="timer-mode"
      />
      {mode === 'custom' ? (
        <div style={{ width: 150 }}>
          <DurationField
            label={t('bar.custom')}
            value={custom}
            onChange={setCustom}
            maxMin={720}
            testId="timer-custom"
          />
        </div>
      ) : null}
      <div className="flex flex-col gap-1">
        <span className="text-sm text-ink-soft">
          {countdown
            ? over
              ? t('bar.over', { time: clock(shown) })
              : t('bar.remaining')
            : t('bar.elapsed')}
          {status ? ` · ${status}` : ''}
        </span>
        <span
          data-testid="timer-elapsed"
          data-seconds={timer.kind === 'running' ? live : 0}
          className="text-xl font-semibold tabular-nums"
        >
          {clock(shown)}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {timer.kind === 'paused' ? (
          <Button variant="primary" data-testid="timer-resume" onClick={() => void resume()}>
            {t('bar.resume')}
          </Button>
        ) : null}
        <Button
          variant={timer.kind === 'idle' ? 'primary' : 'secondary'}
          data-testid="timer-start"
          disabled={!canStart || sameNode}
          onClick={() => void start()}
        >
          {timer.kind === 'idle' ? t('bar.start') : t('bar.switch')}
        </Button>
        <Button
          data-testid="timer-pause"
          disabled={timer.kind !== 'running'}
          onClick={() => void pause()}
        >
          {t('bar.pause')}
        </Button>
        <Button
          data-testid="timer-stop"
          disabled={timer.kind === 'idle'}
          onClick={() => void stop()}
        >
          {t('bar.stop')}
        </Button>
      </div>
      {countdown && timer.kind === 'running' && total !== null ? (
        <div className="w-full">
          <ProgressBar value={progress} max={whole} label={t('bar.countdownProgress')} />
        </div>
      ) : null}
      {promptOpen ? (
        <StillPracticing
          timer={timer}
          onAnswer={(action, at) =>
            void dispatch(
              { t: 'timer.answerPrompt', action, ...(at === undefined ? {} : { at }) },
              { noUndo: true }
            )
          }
        />
      ) : null}
      {goalOpen ? (
        <GoalReached
          timer={timer}
          onKeep={() => setGoalDismissed(timer.runId)}
          onStop={() => {
            setGoalDismissed(timer.runId)
            void stop()
          }}
        />
      ) : null}
      {promptOpen || goalOpen ? null : (
        <NoticeDialog
          timer={timer}
          onResume={() => void resume()}
          onShown={() => engine.play('prompt')}
        />
      )}
    </div>
  )
}
