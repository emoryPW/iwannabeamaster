// Section navigator: buttons (the router owns the hash) that scroll to a section and focus its h3.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '@renderer/skins'
import { Panel } from '@renderer/skins/parts'
import { SECTIONS, type SectionId } from './model'

const sectionOf = (root: HTMLElement | null, id: SectionId): HTMLElement | null =>
  root?.querySelector<HTMLElement>(`[data-testid="settings-${id}"]`) ?? null

export function Nav({ root }: { root: React.RefObject<HTMLElement | null> }): React.JSX.Element {
  const { t } = useTranslation('settings')
  const [current, setCurrent] = useState<SectionId>('general')

  // Highlight the section in view; a no-op where IntersectionObserver does not exist (jsdom).
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const seen = new Map<SectionId, number>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.section as SectionId
          if (e.isIntersecting) seen.set(id, e.boundingClientRect.top)
          else seen.delete(id)
        }
        const first = SECTIONS.find((id) => seen.has(id))
        if (first) setCurrent(first)
      },
      { rootMargin: '0px 0px -60% 0px' }
    )
    for (const id of SECTIONS) {
      const el = sectionOf(root.current, id)
      if (el) {
        el.dataset.section = id
        io.observe(el)
      }
    }
    return () => io.disconnect()
  }, [root])

  const go = (id: SectionId): void => {
    const el = sectionOf(root.current, id)
    if (!el) return
    setCurrent(id)
    el.scrollIntoView?.({ block: 'start' })
    const h = el.querySelector<HTMLElement>('h3')
    if (h) {
      h.tabIndex = -1
      h.focus({ preventScroll: true })
    }
  }

  return (
    <Panel
      level="none"
      as="div"
      title={t('settings.nav.title')}
      className="pq-set-nav"
      win="settings-nav"
    >
      <nav aria-label={t('settings.nav.label')}>
        <ul>
          {SECTIONS.map((id) => (
            <li key={id}>
              <button
                type="button"
                data-testid={`settings-nav-${id}`}
                aria-current={current === id ? 'true' : undefined}
                onClick={() => go(id)}
              >
                {current === id ? <Icon name="ui.hand" size={8} /> : null}
                {t(`settings.${id}.heading`)}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </Panel>
  )
}
