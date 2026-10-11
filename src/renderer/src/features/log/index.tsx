// Log page (PLAN 8.1): the adventure journal. One window per day, credit chips linking to the Honest Page.
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { logView } from '@core/views'
import type { Lang } from '@shared/types'
import type { LogRowView } from '@shared/views'
import { emitIntent, useDerived, useDispatch, useDoc, useReadonly } from '@renderer/data'
import { Panel } from '@renderer/skins'
import { Button, EmptyState, useAnnounce } from '@renderer/ui'
import { BaselineDialog } from './BaselineDialog'
import { DayWindow } from './DayWindow'
import { ManualDialog } from './ManualDialog'

const PAGE_ROWS = 200

export default function LogPage(): React.JSX.Element {
  const { t, i18n } = useTranslation(['log', 'common'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const dispatch = useDispatch()
  const announce = useAnnounce()
  const readonly = useReadonly()
  const doc = useDoc()
  const root = useRef<HTMLElement>(null)
  const pagingRef = useRef<HTMLDivElement>(null)
  const [limit, setLimit] = useState(PAGE_ROWS)
  const [editing, setEditing] = useState<LogRowView | null>(null)
  const view = useDerived('log', ({ state }) => logView(state, { limit }), { deps: [limit] })
  /** The zone the session was logged in; travel never rewrites history (PLAN 2.4). */
  const offsetOf = (row: LogRowView): number => doc.sessions.get(row.id)?.tzOffsetMin ?? 0
  const shown = view.days.reduce((n, d) => n + d.rows.length, 0)
  const pagingText = t('log:paging.showing', { shown, count: view.totalRows })

  const more = (): void => {
    const next = limit + PAGE_ROWS
    setLimit(next)
    announce(
      t('log:paging.showing', { shown: Math.min(next, view.totalRows), count: view.totalRows })
    )
    // Keep focus where the reader is: the button stays while older sessions remain.
    if (next >= view.totalRows) setTimeout(() => pagingRef.current?.focus(), 0)
  }
  // After a delete, focus the badge that took its place (next row, else previous), else the add
  // button. The dispatch is an IPC round trip, so wait for the reply and for the row to unmount.
  const remove = async (row: LogRowView): Promise<void> => {
    const query = (): HTMLElement[] =>
      Array.from(root.current?.querySelectorAll<HTMLElement>('[data-testid^="log-badge-"]') ?? [])
    const links = query()
    const at = links.findIndex((l) => l.dataset.testid === `log-badge-${row.id}`)
    const neighbour = links[at + 1] ?? links[at - 1]
    const nextId = neighbour?.dataset.testid
    const reply = await dispatch(
      { t: 'session.delete', id: row.id },
      { undoMessage: t('log:row.deleted') }
    )
    if (!reply.ok) return
    const gone = (): boolean => !query().some((l) => l.dataset.testid === `log-badge-${row.id}`)
    for (let i = 0; i < 60 && !gone(); i++) await new Promise((r) => setTimeout(r, 16))
    const next = nextId ? query().find((l) => l.dataset.testid === nextId) : undefined
    ;(
      next ?? root.current?.querySelector<HTMLElement>('[data-testid="manual-entry-open"]')
    )?.focus()
  }

  return (
    <section ref={root} data-testid="page-log" data-slot="log-page" className="pq-lg">
      <Panel level={2} title={t('log:title')} win="log-head" className="pq-log-head">
        <div className="pq-log-head-body">
          <p>{t('log:intro')}</p>
          <div className="pq-log-head-acts">
            <Button
              variant="primary"
              data-testid="manual-entry-open"
              disabled={readonly}
              onClick={() => emitIntent('manualEntry', {})}
            >
              {t('log:action.addManual')}
            </Button>
            <Button
              data-testid="baseline-open"
              disabled={readonly}
              onClick={() => emitIntent('baselineEntry', {})}
            >
              {t('log:action.addBaseline')}
            </Button>
          </div>
        </div>
        {readonly ? <p className="pq-log-readonly">{t('log:readonly')}</p> : null}
      </Panel>

      {view.totalRows === 0 ? (
        <EmptyState
          testId="log-empty"
          icon="empty.journal"
          title={t('log:empty.title')}
          body={t('log:empty.body')}
        />
      ) : (
        view.days.map((day) => (
          <DayWindow
            key={day.day}
            day={day}
            lang={lang}
            readonly={readonly}
            offsetOf={offsetOf}
            onEdit={setEditing}
            onDelete={(r) => void remove(r)}
          />
        ))
      )}
      {view.totalRows > 0 ? (
        <div ref={pagingRef} tabIndex={-1} data-testid="log-paging" className="pq-log-paging">
          <span className="pq-figs">{pagingText}</span>
          {view.totalRows > limit ? (
            <Button size="sm" data-testid="log-more" onClick={more}>
              {t('log:action.more')}
            </Button>
          ) : null}
        </div>
      ) : null}

      <ManualDialog
        open={editing !== null && editing.source !== 'baseline'}
        edit={editing ?? undefined}
        offsetAt={() => (editing ? offsetOf(editing) : 0)}
        onClose={() => setEditing(null)}
      />
      <BaselineDialog
        open={editing !== null && editing.source === 'baseline'}
        edit={editing ?? undefined}
        onClose={() => setEditing(null)}
      />
    </section>
  )
}
