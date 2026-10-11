// The Honest Page (PLAN 8.1): the myth, how credit works (from RULES), in-game-only marks, privacy, Steam hours.
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { RULES, type Rules } from '@shared/constants'
import { formatDuration, formatNumber } from '@shared/i18n/format'
import type { IconName } from '@shared/iconNames'
import { RANKS } from '@shared/ranks'
import type { Lang } from '@shared/types'
import { useDispatch, useDoc, useReadonly } from '@renderer/data'
import { Icon, Panel } from '@renderer/skins'
import { creditLines, inGameCounts } from './credit'
import { Glance } from './Glance'

const MARK = 'seen:honest'

const CREDIT_ICON: Record<string, IconName> = {
  timer: 'log.timer',
  manual: 'log.manual',
  cap: 'glyph.sun',
  'practice-day': 'glyph.sun',
  rest: 'item.tent',
  'progress-only': 'state.planned',
  plan: 'item.book'
}

function Section({
  id,
  heading,
  children
}: {
  id: string
  heading: string
  children: React.ReactNode
}): React.JSX.Element {
  const hid = `honest-${id}-h`
  return (
    <Panel
      testId={`honest-${id}`}
      win="honest-section"
      level="none"
      labelledBy={hid}
      title={
        <h3 id={hid} tabIndex={-1} className="pq-honest-h">
          {heading}
        </h3>
      }
    >
      <div className="pq-honest-text">{children}</div>
    </Panel>
  )
}

export function HonestBody({ rules = RULES }: { rules?: Rules }): React.JSX.Element {
  const { t, i18n } = useTranslation('honest')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const cap = formatDuration(lang, rules.dayCapSec / 60, units)
  const { total, count } = inGameCounts(rules)
  const marks = new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(
    RANKS.slice(1).map((r) => formatNumber(lang, r.minHours))
  )
  return (
    <div data-testid="page-honest" data-slot="honest-page" className="pq-honest" data-read>
      <Panel win="honest-head" level={2} title={t('honest.title')} className="pq-honest-head">
        <p className="pq-read">{t('honest.intro')}</p>
      </Panel>
      <Glance />
      <div className="pq-honest-sections">
        <Section id="myth" heading={t('honest.myth.heading')}>
          <p className="pq-read">{t('honest.myth.p1')}</p>
          <p className="pq-read">{t('honest.myth.p2')}</p>
          <p className="pq-read">{t('honest.myth.p3')}</p>
        </Section>
        <Section id="credit" heading={t('honest.credit.heading')}>
          <p className="pq-read">{t('honest.credit.intro')}</p>
          <ul className="pq-honest-credits">
            {creditLines(rules, cap).map((l) => (
              <li key={l.id} data-testid={`honest-credit-${l.id}`} className="pq-read">
                <Icon name={CREDIT_ICON[l.id] ?? 'state.planned'} size={12} />
                {t(l.key, l.params)}
              </li>
            ))}
          </ul>
        </Section>
        <Section id="level" heading={t('honest.level.heading')}>
          <p className="pq-read">{t('honest.level.p1')}</p>
          <p className="pq-read">{t('honest.level.p2', { marks })}</p>
          <p className="pq-read">{t('honest.level.p3')}</p>
        </Section>
        <Section id="in-game" heading={t('honest.inGame.heading')}>
          <p className="pq-read">
            {t('honest.inGame.p1', { cap: rules.steamAchievementCap, total, count })}
          </p>
          <p className="pq-read">{t('honest.inGame.p2', { days: rules.steamStreakMaxDays })}</p>
          <p className="pq-read">{t('honest.inGame.p3')}</p>
        </Section>
        <Section id="privacy" heading={t('honest.privacy.heading')}>
          <p className="pq-read">{t('honest.privacy.p1')}</p>
          <p className="pq-read">{t('honest.privacy.p2')}</p>
        </Section>
        <Section id="steam-hours" heading={t('honest.steamHours.heading')}>
          <p className="pq-read">{t('honest.steamHours.p1')}</p>
        </Section>
      </div>
    </div>
  )
}

export default function HonestPage(): React.JSX.Element {
  const seen = useDoc().marks[MARK] !== undefined
  const readonly = useReadonly()
  const dispatch = useDispatch()
  const asked = useRef(false)
  useEffect(() => {
    if (seen || readonly || asked.current) return
    asked.current = true
    void dispatch({ t: 'meta.mark', key: MARK }, { noUndo: true, silent: true })
  }, [seen, readonly, dispatch])
  return <HonestBody />
}
