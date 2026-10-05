// Log page (PLAN 8.1): sessions by day, credit badges linking to the Honest Page, edit, delete with Undo.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { logView } from '@core/views'
import { RULES } from '@shared/constants'
import { formatDate, formatDuration, formatTime } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { LogRowView } from '@shared/views'
import { emitIntent, useDerived, useDispatch, useDoc, useReadonly } from '@renderer/data'
import { Button, EmptyState } from '@renderer/ui'
import { BaselineDialog } from './BaselineDialog'
import { ManualDialog } from './ManualDialog'
import { reasonOf } from './reason'

const PAGE_ROWS = 200

function dayStamp(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)
}

export default function LogPage(): React.JSX.Element {
  const { t, i18n } = useTranslation(['log', 'common'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const dispatch = useDispatch()
  const readonly = useReadonly()
  const doc = useDoc()
  const [limit, setLimit] = useState(PAGE_ROWS)
  const [editing, setEditing] = useState<LogRowView | null>(null)
  const view = useDerived('log', ({ state }) => logView(state, { limit }), { deps: [limit] })
  const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  /** The zone the session was logged in; travel never rewrites history (PLAN 2.4). */
  const offsetOf = (row: LogRowView): number => doc.sessions.get(row.id)?.tzOffsetMin ?? 0
  const dur = (sec: number): string => formatDuration(lang, sec / 60, units)

  return (
    <section data-testid="page-log" className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{t('log:title')}</h2>
          <p className="text-ink-soft">{t('log:intro')}</p>
        </div>
        <div className="flex gap-2">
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
      </header>

      {view.totalRows === 0 ? (
        <EmptyState testId="log-empty" title={t('log:empty.title')} body={t('log:empty.body')} />
      ) : (
        view.days.map((day) => (
          <section
            key={day.day}
            data-testid={`log-day-${day.day}`}
            aria-labelledby={`d-${day.day}`}
          >
            <h3 id={`d-${day.day}`} className="flex flex-wrap items-baseline gap-2 font-semibold">
              {formatDate(lang, dayStamp(day.day), 0, 'long')}
              <span className="text-sm font-normal text-ink-soft">
                {t('log:day.total', { duration: dur(day.totalSec) })}
              </span>
            </h3>
            <ul className="mt-2 flex flex-col gap-2">
              {day.rows.map((row) => {
                const path = row.path.join(' > ')
                const reason = reasonOf(row, RULES)
                const badge = t(`log:badge.${row.badge}`)
                const reasonText = t(`log:reason.${reason.key}`, { count: reason.count })
                return (
                  <li
                    key={row.id}
                    data-testid={`log-row-${row.id}`}
                    className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-paper-raised px-3 py-2"
                  >
                    <span className="w-14 text-ink-soft">
                      {row.source === 'baseline'
                        ? '—'
                        : formatTime(lang, row.startedAt, offsetOf(row))}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {path}
                        {row.nodeDeleted ? ` ${t('log:row.nodeDeleted')}` : ''}
                      </span>
                      <span className="block text-sm text-ink-soft">
                        {row.source === 'baseline' ? `${t('log:row.baseline')} · ` : ''}
                        {row.note}
                      </span>
                    </span>
                    <span className="tabular-nums">{dur(row.durationSec)}</span>
                    <span className="max-w-48 text-sm text-ink-soft">{reasonText}</span>
                    <a
                      href="#/honest"
                      data-testid={`log-badge-${row.id}`}
                      data-badge={row.badge}
                      title={reasonText}
                      aria-label={t('log:badge.link', { badge, reason: reasonText })}
                      className="rounded-full border border-line px-2 py-0.5 text-sm underline"
                    >
                      {badge}
                    </a>
                    <Button
                      size="sm"
                      variant="ghost"
                      data-testid={`log-edit-${row.id}`}
                      aria-label={t('log:row.editLabel', { path })}
                      disabled={readonly}
                      onClick={() => setEditing(row)}
                    >
                      {t('log:row.edit')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      data-testid={`log-delete-${row.id}`}
                      aria-label={t('log:row.deleteLabel', { path })}
                      disabled={readonly}
                      onClick={() =>
                        void dispatch(
                          { t: 'session.delete', id: row.id },
                          { undoMessage: t('log:row.deleted') }
                        )
                      }
                    >
                      {t('log:row.delete')}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
      {view.totalRows > limit ? (
        <Button data-testid="log-more" onClick={() => setLimit((n) => n + PAGE_ROWS)}>
          {t('log:action.more')}
        </Button>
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
