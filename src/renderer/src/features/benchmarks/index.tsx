// Benchmarks page (PLAN 2.6, 8.1): signpost windows with status, pace, history and Steam reasons.
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { benchmarksView } from '@core/views'
import { emitIntent, useDerived, useDispatch, useDoc, useReadonly } from '@renderer/data'
import { Panel } from '@renderer/skins/parts'
import { Button, EmptyState } from '@renderer/ui'
import { BenchmarkRow } from './BenchmarkRow'

export default function BenchmarksPage(): React.JSX.Element {
  const { t } = useTranslation(['benchmarks', 'common'])
  const view = useDerived('benchmarks', ({ state, ctx }) => benchmarksView(state, ctx))
  const doc = useDoc()
  const dispatch = useDispatch()
  const readonly = useReadonly()
  const page = useRef<HTMLElement>(null)
  const add = (): void => {
    emitIntent('benchmarkEditor', {})
  }
  // After a delete, focus the Edit button now at that index, else the add button.
  const refocus = (index: number): void => {
    setTimeout(() => {
      const edits = page.current?.querySelectorAll<HTMLElement>('[data-row-edit]')
      const next = edits?.[Math.min(index, (edits?.length ?? 0) - 1)]
      ;(next ?? page.current?.querySelector<HTMLElement>('[data-testid="benchmark-add"]'))?.focus()
    }, 0)
  }
  return (
    <section ref={page} data-testid="page-benchmarks" className="pq-bm-page">
      <Panel level={2} title={t('title')} className="pq-bm-head">
        <div className="pq-bm-head-body">
          <p>{t('intro')}</p>
          <Button variant="primary" data-testid="benchmark-add" disabled={readonly} onClick={add}>
            {t('add')}
          </Button>
        </div>
        {readonly ? <p className="pq-bm-readonly">{t('readonly')}</p> : null}
      </Panel>
      {view.rows.length === 0 ? (
        <EmptyState
          testId="benchmarks-empty"
          title={t('empty.title')}
          body={t('empty.body')}
          action={
            <Button disabled={readonly} onClick={add}>
              {t('add')}
            </Button>
          }
          icon="benchmark.upcoming"
        />
      ) : (
        <ul className="pq-bm-list" data-testid="benchmark-list" aria-label={t('list')}>
          {view.rows.map((row, index) => (
            <BenchmarkRow
              key={row.id}
              row={row}
              readonly={readonly}
              isRoot={doc.nodes.get(row.nodeId)?.parentId === null}
              onEdit={(id) => emitIntent('benchmarkEditor', { benchmarkId: id })}
              onDelete={(id) => {
                void dispatch(
                  { t: 'benchmark.delete', id },
                  { undoMessage: t('deleted', { label: row.label }) }
                )
                refocus(index)
              }}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
