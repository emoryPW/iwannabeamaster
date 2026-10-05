// Workspace header (PLAN 8.1): bonsai, title, rank, hours, ETA and chain.
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { MASTERY_HOURS } from '@shared/constants'
import type { MasteryView, TreeView } from '@shared/views'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { Bonsai, RankSigil } from '@renderer/visuals'
import { useFmt } from './format'

export function MasteryHeader({
  view,
  tree
}: {
  view: MasteryView
  tree: TreeView
}): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const fmt = useFmt()
  const branches = useMemo(
    () => tree.rows.filter((r) => r.depth === 1).map((r) => Math.min(1, r.pct)),
    [tree]
  )
  const blossoms = useMemo(
    () => tree.rows.reduce((n, r) => n + r.benchmarks.filter((b) => b.reached).length, 0),
    [tree]
  )
  return (
    <header className="flex flex-wrap items-center gap-6 rounded-xl border border-line bg-paper-raised p-4">
      <Bonsai
        seed={view.id}
        hours={view.rolledSec / 3600}
        branches={branches}
        blossoms={blossoms}
        size={140}
        label={t('header.bonsai', { title: view.title })}
      />
      <div className="flex min-w-64 flex-1 flex-col gap-2">
        <h2 className="text-2xl font-semibold" data-testid="mastery-title">
          {view.title}
        </h2>
        <p className="flex items-center gap-2 text-ink-soft">
          <RankSigil rank={view.rank.index} size={28} />
          <span data-testid="mastery-rank">{view.rank.name[fmt.lang]}</span>
        </p>
        <p data-testid="mastery-hours">
          {t('header.hours', {
            done: fmt.hours(view.rolledSec),
            target: fmt.number(MASTERY_HOURS)
          })}
        </p>
        <ProgressBar
          value={view.rolledSec}
          max={view.targetSec}
          label={t('header.progress')}
          height={10}
        />
        <p className="text-sm text-ink-soft">
          {view.masterEtaDays === null
            ? t('header.etaUnknown')
            : t('header.eta', { count: view.masterEtaDays })}
          {' · '}
          {t('header.chain', { count: view.header.chain })}
        </p>
        {view.archived ? <p className="text-sm text-ink-soft">{t('header.archived')}</p> : null}
        {view.why ? <p className="text-sm italic">{view.why}</p> : null}
      </div>
    </header>
  )
}
