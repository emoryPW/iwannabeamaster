// Number and duration formatting for the mastery screens (PLAN 9): Intl through @shared/i18n/format.
import { useTranslation } from 'react-i18next'
import {
  formatDuration,
  formatHours,
  formatNumber,
  formatPercent,
  type DurationUnits
} from '@shared/i18n/format'
import type { Lang } from '@shared/types'

export interface Fmt {
  lang: Lang
  units: DurationUnits
  /** "1 h 30 min" from minutes. */
  minutes: (min: number) => string
  /** "12.5 h" from seconds. */
  hours: (sec: number, digits?: number) => string
  number: (n: number) => string
  percent: (fraction: number) => string
}

export function useFmt(): Fmt {
  const { t, i18n } = useTranslation('common')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units: DurationUnits = { h: t('unit.hours'), min: t('unit.minutes') }
  return {
    lang,
    units,
    minutes: (min) => formatDuration(lang, min, units),
    hours: (sec, digits = 1) => formatHours(lang, sec / 60, units, digits),
    number: (n) => formatNumber(lang, n),
    percent: (f) => formatPercent(lang, f)
  }
}

/** Clock text of a plan block start, minutes after midnight. */
export function clockText(startMin: number): string {
  const h = Math.floor(startMin / 60) % 24
  const m = startMin % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
