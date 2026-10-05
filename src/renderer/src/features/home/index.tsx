// Home (PLAN 8.1): chain, daily ring, Today's plan, Continue, mastery cards, next achievements.
import { useEffect, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { homeView } from '@core/views'
import { navigate, parseHash } from '@renderer/app/router'
import { useDerived, useDispatch, usePrefs, useReadonly } from '@renderer/data'
import { Button } from '@renderer/ui'
import { continueTarget } from './continueNode'
import { ChainPanel, ContinueCard, DailyRing, MasteryCards, NextAchievements } from './Sections'
import { TodayPlan } from './TodayPlan'

function FirstRun({ nodeId }: { nodeId: string }): React.JSX.Element {
  const { t } = useTranslation('home')
  const dispatch = useDispatch()
  const readonly = useReadonly()
  return (
    <section
      data-testid="first-run"
      className="flex flex-col items-start gap-2 rounded-xl border border-line bg-paper-raised p-5"
    >
      <h3 className="text-lg font-semibold">{t('home.first.title')}</h3>
      <p className="text-ink-soft">{t('home.first.body')}</p>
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
    </section>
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

export default function HomePage(): React.JSX.Element {
  const { t } = useTranslation('home')
  const first = useFirstNode()
  const [prefs] = usePrefs()
  const lastNodeId = prefs.lastNodeId
  const { view, target, firstRunDone } = useDerived(
    'home',
    ({ state, ctx }) => {
      const v = homeView(state, ctx, { lastNodeId })
      return { view: v, target: continueTarget(state, v), firstRunDone: state.marks.firstRunDone }
    },
    { deps: [lastNodeId] }
  )
  const redirect = view.empty && !firstRunDone
  useEffect(() => {
    if (redirect) navigate('onboarding', { replace: true })
  }, [redirect])
  if (redirect) return <section data-testid="page-home" />
  return (
    <section data-testid="page-home" className="mx-auto flex max-w-5xl flex-col gap-5">
      <h2 className="text-xl font-semibold">{t('home.heading')}</h2>
      {first ? <FirstRun nodeId={first} /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <ChainPanel header={view.header} />
        <DailyRing day={view.day} />
      </div>
      <TodayPlan />
      <ContinueCard target={target} secondary={Boolean(first)} />
      <MasteryCards items={view.masteries} />
      <NextAchievements items={view.nextAchievements} />
    </section>
  )
}
