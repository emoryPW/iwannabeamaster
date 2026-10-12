// "Explore a pace": five travel cards, one per paces of 1, 2, 3, 4 and 6 hours a day (scr/stats 1.1).
import { useTranslation } from 'react-i18next'
import type { IconName } from '@shared/iconNames'
import { formatNumber } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { Icon } from '@renderer/skins/parts'

const MODES = ['walk', 'horse', 'ship', 'train', 'airship'] as const
const ICONS: Record<(typeof MODES)[number], IconName> = {
  walk: 'travel.walk',
  horse: 'travel.horse',
  ship: 'travel.ship',
  train: 'travel.train',
  airship: 'travel.airship'
}

export function WhatIfs({
  items,
  etaOf
}: {
  items: StatsView['road']['whatIfs']
  etaOf: (days: number) => string
}): React.JSX.Element {
  const { t, i18n } = useTranslation('stats')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  return (
    <div data-slot="stats-whatifs" className="pq-st-whatifs">
      <h4 className="pq-st-whatif-head">
        {t('road.whatIf')} <span className="pq-st-chip">{t('road.explore')}</span>
      </h4>
      <ul data-testid="what-ifs" className="pq-st-cards">
        {items.map((w, i) => {
          const mode = MODES[Math.min(i, MODES.length - 1)] ?? 'walk'
          return (
            <li key={w.hoursPerDay} className="pq-st-card">
              <Icon name={ICONS[mode]} size={20} />
              <span className="pq-st-card-mode">{t(`road.mode.${mode}`)}</span>
              <span className="pq-st-card-text pq-figs">
                {t('road.whatIfRow', {
                  hours: formatNumber(lang, w.hoursPerDay),
                  // Non-breaking spaces keep "about 26.6 years" together (zh would orphan the unit).
                  eta: etaOf(w.etaDays).replace(/ /g, '\u00a0')
                })}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
