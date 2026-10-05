// Benchmarks page (PLAN 2.6, 8.1): status, pace, history and the "counts for Steam" reasons.
import { useTranslation } from 'react-i18next'
import { benchmarksView } from '@core/views'
import { emitIntent, useDerived, useDispatch, useDoc } from '@renderer/data'
import { Button, EmptyState } from '@renderer/ui'
import { BenchmarkRow } from './BenchmarkRow'

export default function BenchmarksPage(): React.JSX.Element {
  const { t } = useTranslation(['benchmarks', 'common'])
  const view = useDerived('benchmarks', ({ state, ctx }) => benchmarksView(state, ctx))
  const doc = useDoc()
  const dispatch = useDispatch()
  const add = (): void => {
    emitIntent('benchmarkEditor', {})
  }
  return (
    <section data-testid="page-benchmarks" className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{t('title')}</h2>
          <p className="text-ink-soft">{t('intro')}</p>
        </div>
        <Button variant="primary" data-testid="benchmark-add" onClick={add}>
          {t('add')}
        </Button>
      </header>
      {view.rows.length === 0 ? (
        <EmptyState
          testId="benchmarks-empty"
          title={t('empty.title')}
          body={t('empty.body')}
          action={<Button onClick={add}>{t('add')}</Button>}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {view.rows.map((row) => (
            <BenchmarkRow
              key={row.id}
              row={row}
              isRoot={doc.nodes.get(row.nodeId)?.parentId === null}
              onEdit={(id) => emitIntent('benchmarkEditor', { benchmarkId: id })}
              onDelete={(id) =>
                void dispatch(
                  { t: 'benchmark.delete', id },
                  { undoMessage: t('deleted', { label: row.label }) }
                )
              }
            />
          ))}
        </ul>
      )}
    </section>
  )
}
