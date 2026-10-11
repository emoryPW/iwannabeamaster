// The timer's dialogs: still practicing, goal reached, and the notices slept / recovered / missing time.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TimerView } from '@shared/contract'
import type { AppNotice } from '@shared/contract'
import type { EpochMs, Id } from '@shared/types'
import { useCore, useDoc, useNotices } from '@renderer/data'
import { emitIntent } from '@renderer/data/intents'
import { Button, Dialog, Field } from '@renderer/ui'
import { clock, words } from './format'

type Running = Extract<TimerView, { kind: 'running' | 'paused' }>

/** Local clock time "HH:MM" -> the latest such instant not after `now` (the moment the player stopped). */
export function instantOf(hhmm: string, now: EpochMs, tzOffsetMin: number): EpochMs | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm)
  if (!m?.[1] || !m[2]) return null
  const minutes = Number(m[1]) * 60 + Number(m[2])
  if (minutes >= 1440 || Number(m[2]) > 59) return null
  const DAY = 86_400_000
  const local = now + tzOffsetMin * 60_000
  let at = local - (((local % DAY) + DAY) % DAY) + minutes * 60_000 - tzOffsetMin * 60_000
  if (at > now) at -= DAY
  return at
}

export function useNodeTitle(): (id: Id | undefined) => string {
  const doc = useDoc()
  const { t } = useTranslation('timer')
  return (id) => (id ? doc.nodes.get(id)?.title : undefined) ?? t('node.unknown')
}

export interface StillPracticingProps {
  timer: Running
  onAnswer: (action: 'keep' | 'stop' | 'stopAt', at?: EpochMs) => void
}

/** "Still practicing?": Keep, Stop now, Stop at HH:MM. Esc and the close button keep the timer running. */
export function StillPracticing({ timer, onAnswer }: StillPracticingProps): React.JSX.Element {
  const { t } = useTranslation('timer')
  const core = useCore()
  const title = useNodeTitle()
  const [time, setTime] = useState('')
  const at = time ? instantOf(time, core.ctx.now(), core.ctx.tzOffsetMin(core.ctx.now())) : null
  return (
    <Dialog
      open
      testId="timer-prompt"
      title={t('prompt.title')}
      onClose={() => onAnswer('keep')}
      footer={
        <>
          <Button
            variant="primary"
            data-autofocus
            data-testid="prompt-keep"
            onClick={() => onAnswer('keep')}
          >
            {t('prompt.keep')}
          </Button>
          <Button data-testid="prompt-stop-now" onClick={() => onAnswer('stop')}>
            {t('prompt.stopNow')}
          </Button>
          <Button
            data-testid="prompt-stop-at"
            disabled={at === null || at < timer.startedAt}
            onClick={() => at !== null && onAnswer('stopAt', at)}
          >
            {time ? `${t('prompt.stopAt')} ${time}` : t('prompt.stopAt')}
          </Button>
        </>
      }
    >
      <p className="mb-3">
        {t('prompt.body', { time: clock(timer.elapsedSec), node: title(timer.nodeId) })}
      </p>
      <Field
        type="time"
        label={t('prompt.stopAtLabel')}
        value={time}
        onChange={setTime}
        testId="prompt-time"
      />
    </Dialog>
  )
}

export interface GoalReachedProps {
  timer: Running
  onKeep: () => void
  onStop: () => void
}

export function GoalReached({ timer, onKeep, onStop }: GoalReachedProps): React.JSX.Element {
  const { t } = useTranslation('timer')
  const title = useNodeTitle()
  return (
    <Dialog
      open
      testId="timer-goal"
      size="sm"
      title={t('goal.title')}
      onClose={onKeep}
      footer={
        <>
          <Button variant="primary" data-autofocus data-testid="goal-keep" onClick={onKeep}>
            {t('goal.keep')}
          </Button>
          <Button data-testid="goal-stop" onClick={onStop}>
            {t('goal.stop')}
          </Button>
        </>
      }
    >
      <p>{t('goal.body', { time: words(t, timer.targetSec ?? 0), node: title(timer.nodeId) })}</p>
    </Dialog>
  )
}

const KINDS: readonly AppNotice['kind'][] = ['slept', 'recovered', 'missingTime']

/** Shows the oldest slept / recovered / missing-time notice and dismisses it on any answer. */
export function NoticeDialog({
  timer,
  onResume,
  onShown
}: {
  timer: TimerView
  onResume: () => void
  onShown: () => void
}): React.JSX.Element | null {
  const { t } = useTranslation('timer')
  const { notices, dismiss } = useNotices()
  const title = useNodeTitle()
  const n = notices.find((x) => KINDS.includes(x.kind))
  const shown = useRef<string | null>(null)
  useEffect(() => {
    if (n && shown.current !== n.id) {
      shown.current = n.id
      onShown()
    }
  })
  if (!n) return null
  const nodeId = typeof n.params.nodeId === 'string' ? n.params.nodeId : undefined
  const time = words(t, Number(n.params.sec ?? 0))
  const close = (): void => dismiss(n.id)
  if (n.kind === 'slept') {
    const canResume = timer.kind === 'paused' && timer.pausedReason === 'sleep'
    return (
      <Dialog
        open
        testId="timer-slept"
        title={t('slept.title')}
        onClose={close}
        footer={
          <>
            {canResume ? (
              <Button
                variant="primary"
                data-autofocus
                data-testid="slept-resume"
                onClick={() => {
                  onResume()
                  close()
                }}
              >
                {t('slept.resume')}
              </Button>
            ) : null}
            <Button data-testid="slept-ok" onClick={close}>
              {t('slept.ok')}
            </Button>
          </>
        }
      >
        <p>{t('slept.body')}</p>
      </Dialog>
    )
  }
  if (n.kind === 'recovered') {
    return (
      <Dialog
        open
        testId="timer-recovered"
        title={t('recovered.title')}
        onClose={close}
        footer={
          <Button variant="primary" data-autofocus data-testid="recovered-ok" onClick={close}>
            {t('recovered.ok')}
          </Button>
        }
      >
        <p>{t('recovered.body', { time, node: title(nodeId) })}</p>
      </Dialog>
    )
  }
  return (
    <Dialog
      open
      testId="timer-missing"
      title={t('missing.title')}
      onClose={close}
      footer={
        <>
          <Button
            variant="primary"
            data-autofocus
            data-testid="missing-add"
            onClick={() => {
              close()
              emitIntent('manualEntry', nodeId ? { nodeId } : {})
            }}
          >
            {t('missing.add')}
          </Button>
          <Button data-testid="missing-dismiss" onClick={close}>
            {t('missing.dismiss')}
          </Button>
        </>
      }
    >
      <p>{t('missing.body', { time })}</p>
    </Dialog>
  )
}
