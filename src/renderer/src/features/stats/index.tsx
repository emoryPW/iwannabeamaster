// Stats page (PLAN 2.7, 8.1): 371-day heatmap, 28-day bars, averages and the Road to 10,000.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { statsView } from '@core/views'
import { liveRoots } from '@core/views/common'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import { useDerived, useDoc } from '@renderer/data'
import { ProgressBar, Select } from '@renderer/ui'
import { Bars } from './Bars'
import { Heatmap } from './Heatmap'
import { Road } from './Road'

function Card({
  title,
  children,
  testId
}: {
  title: string
  children: React.ReactNode
  testId?: string
}): React.JSX.Element {
  return (
    <section
      data-testid={testId}
      className="flex flex-col gap-3 rounded-xl border border-line bg-paper-raised p-4"
    >
      <h3 className="text-lg font-medium">{title}</h3>
      {children}
    </section>
  )
}

export default function StatsPage(): React.JSX.Element {
  const { t, i18n } = useTranslation('stats')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = { h: t('unit.h'), min: t('unit.min') }
  const doc = useDoc()
  const [scope, setScope] = useState('')
  const view = useDerived(
    'stats',
    ({ state, ctx }) => statsView(state, ctx, scope ? { masteryId: scope } : {}),
    { deps: [scope] }
  )
  const roots = liveRoots(doc).filter((n) => n.archivedAt === null)
  const dur = (sec: number): string => formatDuration(lang, sec / 60, units)
  const stat = (label: string, sec: number, id: string): React.JSX.Element => (
    <div className="rounded-lg bg-paper-sunken px-3 py-2" data-testid={id}>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="font-medium">{dur(sec)}</dd>
    </div>
  )
  return (
    <section data-testid="page-stats" className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-semibold">{t('title')}</h2>
        {roots.length > 1 ? (
          <Select
            label={t('scope.label')}
            value={scope}
            onChange={setScope}
            testId="stats-scope"
            options={[
              { value: '', label: t('scope.auto') },
              ...roots.map((r) => ({ value: r.id, label: r.title }))
            ]}
          />
        ) : null}
      </header>
      <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {stat(t('totals.today'), view.totals.todaySec, 'total-today')}
        {stat(t('totals.week'), view.totals.weekSec, 'total-week')}
        {stat(t('totals.month'), view.totals.monthSec, 'total-month')}
        {stat(t('totals.all'), view.totals.allSec, 'total-all')}
      </dl>
      <dl className="grid grid-cols-2 gap-2">
        {stat(t('averages.d7'), view.averages.avg7Sec, 'avg-7')}
        {stat(t('averages.d30'), view.averages.avg30Sec, 'avg-30')}
      </dl>
      <Card
        title={
          view.masteryId !== null
            ? t('road.for', { title: doc.nodes.get(view.masteryId)?.title ?? '' })
            : t('road.title')
        }
        testId="stats-road-card"
      >
        <Road road={view.road} today={view.today} />
      </Card>
      <Card title={t('heatmap.title')}>
        <Heatmap cells={view.heatmap} />
      </Card>
      <Card title={t('bars.title')}>
        <Bars bars={view.bars} />
      </Card>
      {view.breakdown.length > 0 ? (
        <Card title={t('breakdown.title')}>
          <ul className="flex flex-col gap-2">
            {view.breakdown.map((b) => (
              <li key={b.nodeId} className="flex flex-col gap-1">
                <span className="text-sm">
                  {b.title} · {dur(b.rolledSec)}
                </span>
                <ProgressBar
                  value={b.pct}
                  max={1}
                  label={t('breakdown.progress', { title: b.title })}
                />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </section>
  )
}
