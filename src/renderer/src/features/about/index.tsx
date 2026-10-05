// About (PLAN 8.1): version, logs, Credits.
import { useTranslation } from 'react-i18next'
import { getAppVersion } from '@shared/buildInfo'
import { buildHash } from '@renderer/app/router'
import { useCore } from '@renderer/data'
import { Button } from '@renderer/ui'
import { CREDITS } from './credits'

export default function AboutPage(): React.JSX.Element {
  const { t } = useTranslation('about')
  const core = useCore()
  return (
    <section data-testid="page-about" className="max-w-prose space-y-6">
      <header className="space-y-1">
        <h2 className="text-xl font-semibold">{t('about.title')}</h2>
        <p className="text-ink-soft">{t('about.tagline')}</p>
        <p data-testid="about-version">{t('about.version', { version: getAppVersion() })}</p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          data-testid="about-logs"
          onClick={() => void core.transport.invoke('system:openPath', { target: 'logs' })}
        >
          {t('about.logs')}
        </Button>
        <a className="underline" href={buildHash('honest')}>
          {t('about.honest')}
        </a>
      </div>
      <section aria-labelledby="about-credits-h" className="space-y-2">
        <h3 id="about-credits-h" className="text-lg font-semibold">
          {t('about.creditsHeading')}
        </h3>
        <p className="text-sm text-ink-soft">{t('about.creditsIntro')}</p>
        <ul data-testid="about-credits" className="space-y-1 text-sm">
          {CREDITS.map((c) => (
            <li key={c.name}>
              <span className="font-medium">{c.name}</span>
              {' · '}
              {t(`about.role.${c.role}`)}
              {' · '}
              {t('about.license', { license: c.license })}
            </li>
          ))}
        </ul>
      </section>
    </section>
  )
}
