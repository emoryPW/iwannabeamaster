import { useTranslation } from 'react-i18next'
import type { DurationUnits } from '@shared/i18n'
import type { Lang } from '@shared/types'

/** The UI language and the unit words for `formatDuration`/`formatHours`. */
export function useUnits(): { lang: Lang; units: DurationUnits } {
  const { t, i18n } = useTranslation('common')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  return { lang, units: { h: t('unit.hours'), min: t('unit.minutes') } }
}
