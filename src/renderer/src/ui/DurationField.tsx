import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration, formatMinutes } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import { FIELD_CLASS } from './Field'
import { isComposing } from './ime'
import { minutesToText, parseDuration, type DurationUnit } from './parseDuration'

export interface DurationFieldProps {
  label: string
  /** Minutes, or null while the text is empty or invalid. */
  value: number | null
  onChange: (minutes: number | null) => void
  /** Runs on Enter with a valid, in-range value; never while an IME is composing. */
  onCommit?: (minutes: number) => void
  /** The unit select starts on hours when the parent goal's target is at least 600 min. */
  parentTargetMin?: number
  minMin?: number
  maxMin?: number
  testId?: string
}

/** A bare number of this many minutes or more, typed in minutes mode, gets the "did you mean hours" hint. */
export const BIG_MINUTES_HINT = 500

export function DurationField({
  label,
  value,
  onChange,
  onCommit,
  parentTargetMin,
  minMin = 1,
  maxMin,
  testId
}: DurationFieldProps): React.JSX.Element {
  const { t, i18n } = useTranslation('common')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const id = useId()
  const [unit, setUnit] = useState<DurationUnit>((parentTargetMin ?? 0) >= 600 ? 'h' : 'min')
  const [text, setText] = useState(() => minutesToText(value, unit))
  const [lastEmitted, setLastEmitted] = useState<number | null>(value)
  const bigParent = (parentTargetMin ?? 0) >= 600

  // Re-derive the default unit when the parent target crosses 600 min, and resync
  // the text when the value changes from outside (adjusting state during render).
  const [seenBig, setSeenBig] = useState(bigParent)
  const [seenValue, setSeenValue] = useState(value)
  const bigChanged = seenBig !== bigParent
  const nextUnit: DurationUnit = bigChanged ? (bigParent ? 'h' : 'min') : unit
  const outsideChange = seenValue !== value && value !== lastEmitted
  if (bigChanged) {
    setSeenBig(bigParent)
    setUnit(nextUnit)
  }
  if (seenValue !== value) {
    setSeenValue(value)
    if (outsideChange) {
      setLastEmitted(value)
      setText(minutesToText(value, nextUnit))
    }
  }
  if (bigChanged && !outsideChange) {
    const m = parseDuration(text, unit)?.minutes ?? null
    if (m !== null) setText(minutesToText(m, nextUnit))
  }

  const units = { h: t('unit.hours'), min: t('unit.minutes') }
  const parsed = parseDuration(text, unit)
  const minutes = parsed?.minutes ?? null
  const inRange = (m: number): boolean =>
    Number.isFinite(m) && m >= minMin && (maxMin === undefined || m <= maxMin)
  const outOfRange = minutes !== null && !inRange(minutes)
  const invalid = text.trim() !== '' && (parsed === null || outOfRange)
  const bigBare =
    parsed !== null && !parsed.explicitUnit && unit === 'min' && parsed.minutes >= BIG_MINUTES_HINT
  const valid = minutes !== null && !outOfRange

  const echoText = (m: number): string => {
    const short = formatMinutes(lang, m, units)
    const full = formatDuration(lang, m, units)
    return short === full
      ? t('duration.echoShort', { minutes: short })
      : t('duration.echo', { minutes: short, full })
  }

  const update = (nextText: string, nextUnit: DurationUnit): void => {
    setText(nextText)
    const m = parseDuration(nextText, nextUnit)?.minutes ?? null
    const out = m !== null && inRange(m) ? m : null
    setLastEmitted(out)
    onChange(out)
  }
  const error = invalid
    ? outOfRange
      ? t('duration.range', { min: minMin, max: maxMin ?? '∞' })
      : t('duration.invalid')
    : undefined

  return (
    <div className="flex flex-col gap-1" data-testid={testId}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          data-testid="duration-input"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={`${id}-echo`}
          className={FIELD_CLASS}
          onChange={(e) => update(e.target.value, unit)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !isComposing(e) && valid) onCommit?.(minutes)
          }}
        />
        <select
          data-testid="duration-unit"
          aria-label={t('duration.unit')}
          value={unit}
          className="rounded-lg border border-line-strong bg-paper px-2"
          onChange={(e) => {
            const next: DurationUnit = e.target.value === 'h' ? 'h' : 'min'
            setUnit(next)
            update(text, next)
          }}
        >
          <option value="h">{units.h}</option>
          <option value="min">{units.min}</option>
        </select>
      </div>
      <p
        id={`${id}-echo`}
        data-testid="duration-echo"
        className="text-sm text-ink-soft"
        aria-live="polite"
      >
        {minutes !== null && !invalid ? echoText(minutes) : ' '}
      </p>
      {bigBare && minutes !== null ? (
        <p data-testid="duration-hint" className="text-sm text-ink">
          {t('duration.hintBigMinutes', { full: formatDuration(lang, minutes, units) })}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
