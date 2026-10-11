// Fallback HomeScene: the camp numbers as a description list (SK 4.3).
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { HomeSceneProps } from '../types'

function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
}

function HomeScene({ view, labels, invitationTestId }: HomeSceneProps): React.JSX.Element {
  const { t } = useTranslation('stats')
  const lang = useLang()
  const units = { h: t('unit.h'), min: t('unit.min') }
  const { hero, day, streak } = view
  return (
    <section data-testid="home-camp" aria-label={labels.title}>
      <h3>{labels.title}</h3>
      <dl>
        <div>
          <dt>{labels.hero}</dt>
          <dd data-testid="home-camp-hero">
            {hero.title}, {hero.rankName[lang]},{' '}
            {t('level.long', { ns: 'common', level: hero.level.level })}
          </dd>
        </div>
        <div>
          <dt>{labels.day}</dt>
          <dd>
            {formatDuration(lang, day.sec / 60, units)} /{' '}
            {formatDuration(lang, day.targetSec / 60, units)}
          </dd>
        </div>
        <div>
          <dt data-testid="camp-fire" title={labels.flame}>
            {labels.fire}
          </dt>
          <dd>
            {streak.days} / {streak.best}
            {labels.perLog ? `, ${labels.perLog}` : ''}
            {labels.invitation ? (
              <>
                . <span data-testid={invitationTestId}>{labels.invitation}</span>
              </>
            ) : null}
          </dd>
        </div>
        {labels.tokens ? (
          <div>
            <dt aria-hidden="true">{labels.tokens}</dt>
            <dd data-testid="camp-tokens">{labels.tokens}</dd>
          </div>
        ) : null}
        <div>
          <dt data-testid="camp-sign">{labels.signNext}</dt>
          <dd>{labels.signLeft}</dd>
        </div>
      </dl>
    </section>
  )
}

export const part = { name: 'HomeScene', component: HomeScene }
