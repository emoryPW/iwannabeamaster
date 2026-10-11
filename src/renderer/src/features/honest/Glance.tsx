// The sticky "At a glance" window: the two credit chips and six jump buttons (scr/honest 1.1, 4).
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Chip } from '@renderer/ui'
import { Panel } from '@renderer/skins'

export const SECTION_IDS = ['myth', 'credit', 'level', 'in-game', 'privacy', 'steam-hours'] as const
export type SectionId = (typeof SECTION_IDS)[number]

const NAV_KEY: Record<SectionId, string> = {
  myth: 'honest.myth.heading',
  credit: 'honest.credit.heading',
  level: 'honest.level.heading',
  'in-game': 'honest.inGame.heading',
  privacy: 'honest.privacy.heading',
  'steam-hours': 'honest.steamHours.heading'
}

/** Scroll the section to the top of the page and focus its heading; instant, never smooth. */
function jump(id: SectionId): void {
  const section = document.querySelector(`[data-testid="honest-${id}"]`)
  const heading = document.getElementById(`honest-${id}-h`)
  section?.scrollIntoView({ block: 'start' })
  heading?.focus({ preventScroll: true })
}

/** The section nearest the top of the viewport; a no-op where IntersectionObserver is missing (jsdom). */
function useSectionInView(): SectionId | null {
  const [active, setActive] = useState<SectionId | null>(null)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const seen = new Set<SectionId>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.testid?.replace('honest-', '') as SectionId
          if (e.isIntersecting) seen.add(id)
          else seen.delete(id)
        }
        setActive(SECTION_IDS.find((id) => seen.has(id)) ?? null)
      },
      { rootMargin: '0px 0px -60% 0px' }
    )
    for (const id of SECTION_IDS) {
      const el = document.querySelector(`[data-testid="honest-${id}"]`)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [])
  return active
}

export function Glance(): React.JSX.Element {
  const { t } = useTranslation(['honest', 'log'])
  const active = useSectionInView()
  return (
    <Panel
      testId="honest-glance"
      win="honest-glance"
      level="none"
      title={t('honest.glance.title')}
      className="pq-honest-glance"
    >
      <ul className="pq-honest-legend">
        <li>
          <Chip tone="lime" shape="check">
            {t('log:badge.counts')}
          </Chip>
          <p className="pq-read">{t('honest.glance.counts')}</p>
        </li>
        <li>
          <Chip tone="silver" shape="dash">
            {t('log:badge.progress')}
          </Chip>
          <p className="pq-read">{t('honest.glance.progress')}</p>
        </li>
      </ul>
      <nav data-testid="honest-nav" aria-label={t('honest.nav.label')} className="pq-honest-nav">
        <p className="pq-honest-nav-h" aria-hidden="true">
          {t('honest.nav.label')}
        </p>
        {SECTION_IDS.map((id) => (
          <Button
            key={id}
            size="sm"
            variant="ghost"
            data-testid={`honest-nav-${id}`}
            aria-current={active === id ? 'location' : undefined}
            data-active={active === id ? 'true' : undefined}
            onClick={() => jump(id)}
          >
            {t(NAV_KEY[id])}
          </Button>
        ))}
      </nav>
    </Panel>
  )
}
