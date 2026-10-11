// Settings page (PLAN 8.1): General, Practice, Data and Steam, with a section navigator.
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { buildHash } from '@renderer/app/router'
import { Icon } from '@renderer/skins'
import { Panel } from '@renderer/skins/parts'
import { DataSection } from './Data'
import { GeneralSection } from './General'
import { Nav } from './Nav'
import { PracticeSection } from './Practice'
import { SteamSection } from './Steam'

export default function SettingsPage(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const root = useRef<HTMLElement>(null)
  return (
    <section ref={root} data-testid="page-settings" data-slot="settings-page" className="pq-set">
      <Panel level={2} title={t('settings.title')} className="pq-set-head">
        {null}
      </Panel>
      <Nav root={root} />
      <div className="pq-set-body">
        <GeneralSection />
        <PracticeSection />
        <DataSection />
        <SteamSection />
        <Panel
          level={3}
          title={t('settings.about.heading')}
          testId="settings-about"
          win="settings-about"
        >
          <ul className="pq-set-links">
            <li>
              <a data-testid="link-about" href={buildHash('about')}>
                <Icon name="item.book" size={16} />
                {t('settings.about.aboutLink')}
              </a>
            </li>
            <li>
              <a data-testid="link-honest" href={buildHash('honest')}>
                <Icon name="item.book" size={16} />
                {t('settings.about.honestLink')}
              </a>
            </li>
          </ul>
        </Panel>
      </div>
    </section>
  )
}
