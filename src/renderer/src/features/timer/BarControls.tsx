// Presentational pieces of the timer bar (scr/shell 2.3): start button, mode face and length panel,
// elapsed block, transport buttons. No dispatches here; TimerBar passes handlers.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TimerView } from '@shared/contract'
import { Button, DurationField, ProgressBar, Select } from '@renderer/ui'
import { Icon } from '@renderer/skins'
import { modalOpen } from '@renderer/app/keyGuards'
import { clock, COUNTDOWN_PRESETS } from './format'

export interface StartButtonProps {
  idle: boolean
  disabled: boolean
  onStart: () => void
}

export function StartButton({ idle, disabled, onStart }: StartButtonProps): React.JSX.Element {
  const { t } = useTranslation('timer')
  return (
    <Button
      variant={idle ? 'primary' : 'secondary'}
      data-testid="timer-start"
      className="pq-bar-start"
      disabled={disabled}
      onClick={onStart}
    >
      <Icon name="glyph.hourglass" size={20} />
      <span className="pq-bar-start-text">
        <span className="pq-bar-start-main">{idle ? t('bar.start') : t('bar.switch')}</span>
        {idle ? (
          <span className="pq-bar-start-sub" aria-hidden="true">
            {t('bar.startSub')}
          </span>
        ) : null}
      </span>
      <Icon name="ui.play" size={8} />
    </Button>
  )
}

export interface ModeControlProps {
  mode: string
  onMode: (mode: string) => void
  custom: number | null
  onCustom: (minutes: number | null) => void
}

/** The native select (kept for mouse, keyboard and tests) under a pixel face, plus the custom length panel. */
export function ModeControl({
  mode,
  onMode,
  custom,
  onCustom
}: ModeControlProps): React.JSX.Element {
  const { t } = useTranslation('timer')
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const showPanel = open && mode === 'custom'
  const downCustom = useRef(false)

  useEffect(() => {
    const sel = wrapRef.current?.querySelector('select')
    sel?.setAttribute('aria-controls', 'bar-custom-panel')
    sel?.setAttribute('aria-expanded', String(showPanel))
  }, [showPanel])

  useEffect(() => {
    if (!showPanel) return
    panelRef.current?.querySelector<HTMLInputElement>('[data-testid="duration-input"]')?.focus()
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented || modalOpen()) return
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
      wrapRef.current?.querySelector<HTMLSelectElement>('select')?.focus()
    }
    const onDown = (e: MouseEvent): void => {
      if (e.target instanceof Node && !wrapRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [showPanel])

  const options = [
    { value: 'sw', label: t('bar.modeStopwatch') },
    ...COUNTDOWN_PRESETS.map((m) => ({
      value: String(m),
      label: t('bar.modeMinutes', { count: m })
    })),
    { value: 'custom', label: t('bar.modeCustom') }
  ]
  const face =
    mode === 'sw'
      ? t('bar.modeStopwatch')
      : mode === 'custom'
        ? custom
          ? t('bar.modeMinutesShort', { count: custom })
          : t('bar.modeCustomShort')
        : t('bar.modeMinutesShort', { count: Number(mode) })

  return (
    <div
      ref={wrapRef}
      className="pq-mode"
      data-testid="bar-mode-face-wrap"
      onMouseDown={(e) => {
        downCustom.current = mode === 'custom' && e.target instanceof HTMLSelectElement
      }}
      onClick={(e) => {
        if (downCustom.current && e.target instanceof HTMLSelectElement) setOpen(true)
        downCustom.current = false
      }}
      onKeyDown={(e) => {
        if (
          mode === 'custom' &&
          e.target instanceof HTMLSelectElement &&
          e.key === 'Enter' &&
          !open
        ) {
          e.preventDefault()
          setOpen(true)
        }
      }}
      onBlur={(e) => {
        if (
          open &&
          !(e.relatedTarget instanceof Node && wrapRef.current?.contains(e.relatedTarget))
        )
          setOpen(false)
      }}
    >
      <Select
        label={t('bar.mode')}
        value={mode}
        options={options}
        onChange={(v) => {
          onMode(v)
          setOpen(v === 'custom')
        }}
        testId="timer-mode"
      />
      <span className="pq-mode-face" data-testid="bar-mode-face" aria-hidden="true">
        <Icon name={mode === 'sw' ? 'mode.stopwatch' : 'mode.hourglass'} size={12} />
        <span>{face}</span>
      </span>
      {showPanel ? (
        <div
          ref={panelRef}
          className="pq-pop pq-custom"
          id="bar-custom-panel"
          role="group"
          aria-label={t('bar.custom')}
          data-testid="bar-custom"
        >
          <DurationField
            label={t('bar.custom')}
            value={custom}
            onChange={onCustom}
            maxMin={720}
            testId="timer-custom"
          />
        </div>
      ) : null}
    </div>
  )
}

export interface ElapsedBlockProps {
  children?: React.ReactNode
  timer: TimerView
  countdown: boolean
  over: boolean
  shown: number
  live: number
  status: string
}

export function ElapsedBlock({
  timer,
  countdown,
  over,
  shown,
  live,
  status,
  children
}: ElapsedBlockProps): React.JSX.Element {
  const { t } = useTranslation('timer')
  const long = countdown
    ? over
      ? t('bar.over', { time: clock(shown) })
      : t('bar.remaining')
    : t('bar.elapsed')
  const full = status ? `${long} · ${status}` : long
  const short =
    timer.kind === 'paused'
      ? t('bar.pausedShort')
      : countdown
        ? over
          ? t('bar.overShort')
          : t('bar.remainingShort')
        : t('bar.elapsedShort')
  return (
    <div className="pq-elapsed" role="group" aria-label={full} title={full}>
      <span className="pq-elapsed-label" aria-hidden="true">
        {short}
      </span>
      <span
        data-testid="timer-elapsed"
        data-state={timer.kind}
        data-seconds={timer.kind === 'running' ? live : 0}
        className="pq-elapsed-clock pq-figs tabular-nums"
      >
        {clock(shown)}
      </span>
      {children}
    </div>
  )
}

export interface TransportProps {
  timer: TimerView
  onPause: () => void
  onResume: () => void
  onStop: () => void
}

/** Resume takes the Pause slot while paused; `timer-pause` stays in the DOM, hidden. */
export function Transport({ timer, onPause, onResume, onStop }: TransportProps): React.JSX.Element {
  const { t } = useTranslation('timer')
  const paused = timer.kind === 'paused'
  return (
    <>
      {paused ? (
        <Button
          variant="primary"
          data-testid="timer-resume"
          className="pq-bar-slot"
          aria-label={t('bar.resume')}
          title={t('bar.resume')}
          onClick={onResume}
        >
          <Icon name="ui.play" size={14} />
          <span>{t('bar.resume')}</span>
        </Button>
      ) : null}
      <Button
        data-testid="timer-pause"
        className="pq-bar-slot"
        aria-label={t('bar.pause')}
        title={t('bar.pause')}
        hidden={paused}
        disabled={timer.kind !== 'running'}
        onClick={onPause}
      >
        <Icon name="ui.pause" size={14} />
        <span>{t('bar.pause')}</span>
      </Button>
      <Button
        data-testid="timer-stop"
        className="pq-bar-slot"
        aria-label={t('bar.stop')}
        title={t('bar.stop')}
        disabled={timer.kind === 'idle'}
        onClick={onStop}
      >
        <Icon name="ui.stop" size={14} />
        <span>{t('bar.stop')}</span>
      </Button>
    </>
  )
}

export function CountdownStrip({ value, max }: { value: number; max: number }): React.JSX.Element {
  const { t } = useTranslation('timer')
  return (
    <div className="pq-bar-strip" data-testid="bar-strip">
      <ProgressBar value={value} max={max} label={t('bar.countdownProgress')} variant="strip" />
    </div>
  )
}

export interface PracticeOptionsProps {
  children: React.ReactNode
}

/** Compact/Tight practice options button and upward panel holding node, mode and goal chips. */
export function PracticeOptions({ children }: PracticeOptionsProps): React.JSX.Element {
  const { t } = useTranslation(['timer', 'hud'])
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented || modalOpen()) return
      if (
        panelRef.current?.querySelector(
          '[data-testid="bar-custom"], [role="combobox"][aria-expanded="true"], [role="listbox"]'
        )
      ) {
        return
      }
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
      document.querySelector<HTMLButtonElement>('[data-testid="bar-options"]')?.focus()
    }
    const onDown = (e: MouseEvent): void => {
      if (!(e.target instanceof Node)) return
      const btn = document.querySelector('[data-testid="bar-options"]')
      if (panelRef.current?.contains(e.target) || btn?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open])

  const label = t('hud:options.open')
  return (
    <>
      <Button
        data-testid="bar-options"
        className="pq-bar-slot pq-bar-options"
        aria-label={label}
        aria-expanded={open}
        aria-controls="bar-options-panel"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="ui.chevronU" size={14} />
        <span aria-hidden="true">{t('timer:bar.optionsShort')}</span>
      </Button>
      {open ? (
        <div
          ref={panelRef}
          id="bar-options-panel"
          data-testid="bar-options-panel"
          role="group"
          aria-label={label}
          className="pq-pop pq-options-panel"
        >
          {children}
        </div>
      ) : null}
    </>
  )
}
