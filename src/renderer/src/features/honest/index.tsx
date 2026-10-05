// The Honest Page (PLAN 8.1): the myth, how credit works (from RULES), in-game-only marks, privacy, Steam hours.
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { RULES, type Rules } from '@shared/constants'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import { useDispatch, useDoc, useReadonly } from '@renderer/data'
import { creditLines, inGameCounts } from './credit'

const MARK = 'seen:honest'

function Section({
  id,
  heading,
  children
}: {
  id: string
  heading: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section aria-labelledby={`honest-${id}-h`} data-testid={`honest-${id}`} className="space-y-2">
      <h3 id={`honest-${id}-h`} className="text-lg font-semibold">
        {heading}
      </h3>
      {children}
    </section>
  )
}

export function HonestBody({ rules = RULES }: { rules?: Rules }): React.JSX.Element {
  const { t, i18n } = useTranslation('honest')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const cap = formatDuration(lang, rules.dayCapSec / 60, units)
  const { total, count } = inGameCounts(rules)
  return (
    <div data-testid="page-honest" className="max-w-prose space-y-8">
      <header className="space-y-2">
        <h2 className="text-xl font-semibold">{t('honest.title')}</h2>
        <p className="text-ink-soft">{t('honest.intro')}</p>
      </header>
      <Section id="myth" heading={t('honest.myth.heading')}>
        <p>{t('honest.myth.p1')}</p>
        <p>{t('honest.myth.p2')}</p>
        <p>{t('honest.myth.p3')}</p>
      </Section>
      <Section id="credit" heading={t('honest.credit.heading')}>
        <p>{t('honest.credit.intro')}</p>
        <ul className="list-disc space-y-1 pl-5">
          {creditLines(rules, cap).map((l) => (
            <li key={l.id} data-testid={`honest-credit-${l.id}`}>
              {t(l.key, l.params)}
            </li>
          ))}
        </ul>
      </Section>
      <Section id="in-game" heading={t('honest.inGame.heading')}>
        <p>{t('honest.inGame.p1', { cap: rules.steamAchievementCap, total, count })}</p>
        <p>{t('honest.inGame.p2', { days: rules.steamStreakMaxDays })}</p>
        <p>{t('honest.inGame.p3')}</p>
      </Section>
      <Section id="privacy" heading={t('honest.privacy.heading')}>
        <p>{t('honest.privacy.p1')}</p>
        <p>{t('honest.privacy.p2')}</p>
      </Section>
      <Section id="steam-hours" heading={t('honest.steamHours.heading')}>
        <p>{t('honest.steamHours.p1')}</p>
      </Section>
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
