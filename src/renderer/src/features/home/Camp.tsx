// Home, Camp window (scr/home 1.1): the pixel camp scene fed by `homeSceneView`; words are pre-translated labels.
import { useTranslation } from 'react-i18next'
import { campfireLogs } from '@core/views/questLists'
import { RULES } from '@shared/constants'
import { formatHoursCeil } from '@shared/i18n/format'
import type { HomeSceneView } from '@shared/questViews'
import { navigate } from '@renderer/app/router'
import { HomeScene, Panel, type HomeSceneLabels } from '@renderer/skins'
import { useUnits } from './useUnits'

function useLabels(scene: HomeSceneView): HomeSceneLabels {
  const { t } = useTranslation('home')
  const { lang, units } = useUnits()
  const { hero, streak, tokens } = scene
  const logs = campfireLogs(streak.days, streak.best)
  const lit = logs.lit + logs.half
  const fire =
    streak.days === 0 && streak.best === 0
      ? t('home.camp.fireNone')
      : streak.days >= streak.best
        ? t('home.camp.fireBest', { count: lit })
        : t('home.camp.fire', { count: lit, more: streak.best - streak.days, best: streak.best })
  const next = hero.nextRankName
  return {
    title: t('home.camp.title'),
    day: streak.days > 0 ? t('home.camp.day', { count: streak.days }) : t('home.chain.none'),
    fire,
    perLog: logs.perLog > 1 ? t('home.camp.perLog', { count: logs.perLog }) : null,
    signNext: next ? t('home.camp.signNext', { rank: next[lang] }) : t('home.masteries.top'),
    signLeft: next
      ? t('home.camp.signLeft', { time: formatHoursCeil(lang, hero.remainingToRankSec, units) })
      : '',
    invitation: scene.atRisk
      ? t('home.atRisk', { minutes: Math.round(RULES.practiceDaySec / 60) })
      : scene.practicedToday
        ? t('home.chain.secured')
        : null,
    hero: t('home.masteries.open', { title: hero.title }),
    flame: t('home.chain.flame', { count: streak.days }),
    tokens: tokens ? t('home.tokens.summary', { count: tokens.count, cap: tokens.cap }) : undefined
  }
}

function CampScene({ scene }: { scene: HomeSceneView }): React.JSX.Element {
  const labels = useLabels(scene)
  return (
    <HomeScene
      view={scene}
      labels={labels}
      invitationTestId={scene.atRisk ? 'at-risk-hint' : undefined}
      onOpenMastery={(id) => navigate(`mastery/${id}`)}
    />
  )
}

/** The Camp window; without a live mastery it shows the road invitation instead of the scene. */
export function Camp({ scene }: { scene: HomeSceneView | null }): React.JSX.Element {
  const { t } = useTranslation('home')
  return (
    <Panel testId="home-chain" ariaLabel={t('home.chain.label')} className="pq-home-camp">
      {scene ? <CampScene scene={scene} /> : <p className="text-ink-soft">{t('home.road.none')}</p>}
    </Panel>
  )
}
