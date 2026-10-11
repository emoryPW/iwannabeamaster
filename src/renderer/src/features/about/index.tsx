// About (PLAN 8.1, scr/about): title window with a camp picture, version, logs, honest link; Credits window.
import { useTranslation } from 'react-i18next'
import { getAppVersion } from '@shared/buildInfo'
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { buildHash } from '@renderer/app/router'
import { useCore } from '@renderer/data'
import { Button } from '@renderer/ui'
import { Icon, MasteryPortrait, Panel, StreakEmblem } from '@renderer/skins/parts'
import { CREDITS } from './credits'

const NO_LABELS = { days: '', best: null, flame: '' }

function CampPicture(): React.JSX.Element {
  return (
    <div data-testid="about-camp" data-slot="about-camp" className="pq-ab-camp" aria-hidden="true">
      <MasteryPortrait hero={null} preview cosmetics={DEFAULT_COSMETICS} size="hero" />
      <Icon name="item.tent" />
      <StreakEmblem days={1} best={1} flameLevel={1} size="scene" labels={NO_LABELS} />
    </div>
  )
}

export default function AboutPage(): React.JSX.Element {
  const { t } = useTranslation('about')
  const core = useCore()
  return (
    <section data-testid="page-about" data-slot="about-page" className="pq-ab-page">
      <Panel level={2} title={t('about.title')} className="pq-ab-head">
        <div className="pq-ab-head-body">
          <CampPicture />
          <div className="pq-ab-head-text">
            <p className="pq-ab-tagline">{t('about.tagline')}</p>
            <p data-testid="about-version" className="pq-ab-version">
              {t('about.version', { version: getAppVersion() })}
            </p>
            <div className="pq-ab-actions">
              <Button
                data-testid="about-logs"
                onClick={() => void core.transport.invoke('system:openPath', { target: 'logs' })}
              >
                {t('about.logs')}
              </Button>
              <a className="pq-ab-link" data-testid="about-honest" href={buildHash('honest')}>
                {t('about.honest')}
              </a>
            </div>
          </div>
        </div>
      </Panel>
      <Panel level={3} title={t('about.creditsHeading')} className="pq-ab-credits-win">
        <p className="pq-read pq-ab-intro">{t('about.creditsIntro')}</p>
        <p data-testid="about-art-credit" className="pq-read pq-ab-intro">
          {t('about.artCredit')}
        </p>
        <ul data-testid="about-credits" className="pq-ab-credits">
          {CREDITS.map((c) => (
            <li key={c.name} data-role={c.role} className="pq-ab-row">
              <span className="pq-ab-chip">{t(`about.role.${c.role}`)}</span>
              <span className="pq-ab-name">{c.name}</span>
              <span className="pq-ab-license">{t('about.license', { license: c.license })}</span>
              {c.note ? <span className="pq-read pq-ab-note">{c.note}</span> : null}
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  )
}
