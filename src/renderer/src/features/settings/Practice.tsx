import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PROMPT_AFTER_HOURS_MAX, PROMPT_AFTER_HOURS_MIN } from '@shared/constants'
import type { Settings } from '@shared/types'
import { DurationField, Field } from '@renderer/ui'
import { useDispatch, useDoc } from '@renderer/data'
import { parseWhole } from './model'

type DayStart = Settings['dayStartHour']

function WholeField({
  label,
  hint,
  error,
  testId,
  value,
  min,
  max,
  onValid
}: {
  label: string
  hint?: string
  error: string
  testId: string
  value: number
  min: number
  max: number
  onValid: (n: number) => void
}): React.JSX.Element {
  const [text, setText] = useState(String(value))
  const [seeded, setSeeded] = useState(value)
  if (seeded !== value) {
    setSeeded(value)
    setText(String(value))
  }
  const parsed = parseWhole(text, min, max)
  const bad = text.trim() !== '' && parsed === null
  const commit = (): void => {
    if (parsed !== null && parsed !== value) onValid(parsed)
  }
  return (
    <div onBlur={commit}>
      <Field
        label={label}
        testId={testId}
        value={text}
        onChange={setText}
        onCommit={commit}
        {...(hint ? { hint } : {})}
        {...(bad ? { error } : {})}
      />
    </div>
  )
}

export function PracticeSection(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const { settings } = useDoc()
  const dispatch = useDispatch()
  const [target, setTarget] = useState<number | null>(settings.dailyTargetMin)
  const [seededTarget, setSeededTarget] = useState(settings.dailyTargetMin)
  if (seededTarget !== settings.dailyTargetMin) {
    setSeededTarget(settings.dailyTargetMin)
    setTarget(settings.dailyTargetMin)
  }
  const save = (cmd: {
    dayStartHour?: DayStart
    dailyTargetMin?: number
    promptAfterHours?: number
  }): void => void dispatch({ t: 'settings.update', ...cmd }, { noUndo: true })
  return (
    <section
      aria-labelledby="settings-practice-h"
      data-testid="settings-practice"
      className="space-y-4"
    >
      <h3 id="settings-practice-h" className="text-lg font-semibold">
        {t('settings.practice.heading')}
      </h3>
      <div className="grid gap-4 md:grid-cols-2">
        <WholeField
          label={t('settings.practice.dayStart')}
          hint={t('settings.practice.dayStartHint')}
          error={t('settings.practice.dayStartInvalid')}
          testId="settings-day-start"
          value={settings.dayStartHour}
          min={0}
          max={6}
          onValid={(n) => save({ dayStartHour: n as DayStart })}
        />
        <div
          onBlur={() => {
            if (target !== null && target !== settings.dailyTargetMin) {
              save({ dailyTargetMin: target })
            }
          }}
        >
          <DurationField
            label={t('settings.practice.dailyTarget')}
            testId="settings-daily-target"
            value={target}
            minMin={1}
            maxMin={1440}
            onChange={setTarget}
            onCommit={(m) => save({ dailyTargetMin: m })}
          />
        </div>
        <WholeField
          label={t('settings.practice.promptHours')}
          error={t('settings.practice.promptHoursInvalid')}
          testId="settings-prompt-hours"
          value={settings.promptAfterHours}
          min={PROMPT_AFTER_HOURS_MIN}
          max={PROMPT_AFTER_HOURS_MAX}
          onValid={(n) => save({ promptAfterHours: n })}
        />
      </div>
    </section>
  )
}
