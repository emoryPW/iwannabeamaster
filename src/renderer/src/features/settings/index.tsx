// Settings page (PLAN 8.1): General, Practice, Data and Steam.
import { useTranslation } from 'react-i18next'
import { buildHash } from '@renderer/app/router'
import { DataSection } from './Data'
import { GeneralSection } from './General'
import { PracticeSection } from './Practice'
import { SteamSection } from './Steam'

export default function SettingsPage(): React.JSX.Element {
  const { t } = useTranslation('settings')
  return (
    <section data-testid="page-settings" className="space-y-10">
      <h2 className="text-xl font-semibold">{t('settings.title')}</h2>
      <GeneralSection />
      <PracticeSection />
      <DataSection />
      <SteamSection />
      <section
        aria-labelledby="settings-about-h"
        data-testid="settings-about"
        className="space-y-2"
      >
        <h3 id="settings-about-h" className="text-lg font-semibold">
          {t('settings.about.heading')}
        </h3>
        <ul className="space-y-1 text-sm">
          <li>
            <a className="underline" data-testid="link-about" href={buildHash('about')}>
              {t('settings.about.aboutLink')}
            </a>
          </li>
          <li>
            <a className="underline" data-testid="link-honest" href={buildHash('honest')}>
              {t('settings.about.honestLink')}
            </a>
          </li>
        </ul>
      </section>
    </section>
  )
}
