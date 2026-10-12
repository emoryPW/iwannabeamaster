// Home (scr/home): Camp, Today's plan and Overworld windows above the fold, then Continue, masteries, Next up.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { homeView } from '@core/views'
import { heroView, homeSceneView } from '@core/views/quest'
import type { HeroView } from '@shared/questViews'
import { navigate, parseHash } from '@renderer/app/router'
import { useDerived, useDispatch, usePrefs, useReadonly, useTimerView } from '@renderer/data'
import { Panel } from '@renderer/skins'
import { Button } from '@renderer/ui'
import { useWide } from '@renderer/ui/useWide'
import { Camp } from './Camp'
import { continueTarget } from './continueNode'
import { Continue, Masteries, NextUp } from './Lower'
import { Overworld } from './Overworld'
import { PlanWindow } from './PlanWindow'

function FirstRun({ nodeId }: { nodeId: string }): React.JSX.Element {
  const { t } = useTranslation('home')
  const dispatch = useDispatch()
  const readonly = useReadonly()
  return (
    <Panel testId="first-run" title={t('home.first.title')} className="pq-home-first">
      <div className="pq-home-first-row">
        <p className="pq-text">{t('home.first.body')}</p>
        <Button
          variant="primary"
          data-testid="first-start"
          disabled={readonly}
          onClick={() => {
            void dispatch(
              { t: 'timer.start', nodeId, mode: 'countdown', targetSec: 900 },
              { noUndo: true }
            ).then((r) => {
              if (r.ok) navigate('home', { replace: true })
            })
          }}
        >
          {t('home.first.start')}
        </Button>
      </div>
    </Panel>
  )
}

const subscribeHash = (cb: () => void): (() => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

/** The `first` query of the hash (the node a first run was planted on); works without a router Provider. */
function useFirstNode(): string | undefined {
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => ''
  )
  return parseHash(hash).query.first
}

/** Content width, in art px, from which the lower row sits side by side (scr/home 1.3 Wide: stage 800, content 678). */
const WIDE_ART_PX = 640

export default function HomePage(): React.JSX.Element {
  const { t } = useTranslation('home')
  const first = useFirstNode()
  const pageRef = useRef<HTMLElement | null>(null)
  const wide = useWide(pageRef, WIDE_ART_PX)
  const [prefs] = usePrefs()
  const lastNodeId = prefs.lastNodeId
  const timer = useTimerView()
  const timerNodeId = timer.kind === 'idle' ? null : timer.nodeId
  const { view, scene, heroes, target, firstRunDone, today } = useDerived(
    'home',
    ({ state, ctx, today: day }) => {
      const v = homeView(state, ctx, { lastNodeId })
      const heroes: Record<string, HeroView | null> = {}
      for (const m of v.masteries) heroes[m.id] = heroView(state, ctx, m.id)
      return {
        view: v,
        scene: homeSceneView(state, ctx, { lastNodeId, timerNodeId }),
        heroes,
        target: continueTarget(state, v),
        firstRunDone: state.marks.firstRunDone,
        today: day
      }
    },
    { deps: [lastNodeId, timerNodeId] }
  )
  const redirect = view.empty && !firstRunDone
  useEffect(() => {
    if (redirect) navigate('onboarding', { replace: true })
  }, [redirect])
  if (redirect) return <section data-testid="page-home" />
  return (
    <section
      ref={pageRef}
      data-testid="page-home"
      className="pq-home"
      data-wide={wide ? '' : undefined}
    >
      <h2 className="sr-only">{t('home.heading')}</h2>
      {first ? <FirstRun nodeId={first} /> : null}
      <div data-slot="home-upper" className="pq-home-upper">
        <div data-slot="home-camp">
          <Camp scene={scene} />
        </div>
        <div data-slot="home-plan">
          <PlanWindow day={view.day} />
        </div>
        <div data-slot="home-overworld">
          <Overworld scene={scene} today={today} />
        </div>
      </div>
      <div data-slot="home-continue">
        <Continue target={target} secondary={Boolean(first)} empty={view.empty} />
      </div>
      <div data-slot="home-lower" className="pq-home-lower">
        <Masteries items={view.masteries} heroes={heroes} />
        <NextUp items={view.nextAchievements} />
      </div>
    </section>
  )
}
