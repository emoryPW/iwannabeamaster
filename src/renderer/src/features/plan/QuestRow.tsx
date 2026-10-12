// One plan block as a quest row (scr/plan 0, 1.1, 2; scr/home 1.1). Presentational: no data hooks.
import { Icon } from '@renderer/skins'
import { Button, ProgressBar } from '@renderer/ui'
import type { IconName } from '@shared/iconNames'
import type { PlanRowView, PlanStatus } from '@shared/views'
import { hhmm } from './model'

export interface QuestRowLabels {
  anyTime: string
  /** Planned amount, e.g. `30 min`. */
  planned: string
  /** Full sentence of `planned`, shown as the tooltip when `planned` is the short form. */
  plannedTitle?: string
  /** Logged line, e.g. `Logged 15 min of 30 min`. */
  logged: string
  /** The status word of `row.status`. */
  status: string
  overlap: string
  /** Accessible name of the progress bar. */
  progress: string
  start: string
  /** Accessible name of Start when it differs from the visible word. */
  startName?: string
  /** Visible text of the done toggle (mark or unmark). */
  done: string
  /** Accessible name of the done toggle when it differs from the visible word. */
  doneName?: string
  move: string
  moveLabel: string
  edit: string
  editLabel: string
  delete: string
  deleteLabel: string
  archived: string
  series: string
}

export interface QuestRowProps {
  row: PlanRowView
  variant: 'compact' | 'page'
  labels: QuestRowLabels
  readonly?: boolean
  /** Hide Start (the page shows it for today's blocks only). Default true. */
  canStart?: boolean
  onStart?: (row: PlanRowView) => void
  onToggleDone?: (row: PlanRowView) => void
  onMove?: (row: PlanRowView) => void
  onEdit?: (row: PlanRowView) => void
  onDelete?: (row: PlanRowView) => void
}

const SHAPE: Record<PlanStatus, IconName> = {
  done: 'state.done',
  inProgress: 'state.progress',
  planned: 'state.planned',
  notDone: 'state.notDone'
}

const BLOCKS = 10

export function QuestRow({
  row,
  variant,
  labels,
  readonly = false,
  canStart = true,
  onStart,
  onToggleDone,
  onMove,
  onEdit,
  onDelete
}: QuestRowProps): React.JSX.Element {
  const path = row.path.join(' › ')
  const reasonId = `plan-reason-${row.id}`
  const page = variant === 'page'
  const reason = row.nodeArchived ? (
    <span id={reasonId} className={page ? 'text-sm text-ink-soft' : 'sr-only'}>
      {labels.archived}
    </span>
  ) : null
  const status = (
    <span
      data-testid={`plan-status-${row.id}`}
      className="pq-qr-status inline-flex items-center gap-1 rounded-full bg-paper-sunken px-2 py-0.5 text-xs"
    >
      <Icon name={SHAPE[row.status]} size={page ? 12 : 8} />
      {labels.status}
    </span>
  )
  const time = (
    <span data-testid={`plan-time-${row.id}`} className="w-16 text-sm tabular-nums text-ink-soft">
      {row.startMin === null ? labels.anyTime : hhmm(row.startMin)}
    </span>
  )
  // A short visible form keeps the full sentence for screen readers (G-33).
  const fullPlanned =
    labels.plannedTitle != null && labels.plannedTitle !== labels.planned
      ? labels.plannedTitle
      : null
  const plannedEl = (
    <span className="pq-qr-planned text-sm text-ink-soft" title={labels.plannedTitle}>
      {fullPlanned ? (
        <>
          <span aria-hidden="true">{labels.planned}</span>
          <span className="sr-only">{fullPlanned}</span>
        </>
      ) : (
        labels.planned
      )}
    </span>
  )
  const series = row.batchId ? (
    <span title={labels.series} aria-label={labels.series} role="img">
      <Icon name="ui.repeat" size={12} />
    </span>
  ) : null
  const pathEl = (
    <span className="pq-qr-path min-w-0 flex-1 truncate font-medium" title={path}>
      {path}
    </span>
  )
  const overlap =
    row.overlaps.length > 0 ? (
      <span data-testid={`plan-overlap-${row.id}`} className="text-xs text-ink-soft">
        {labels.overlap}
      </span>
    ) : null
  const meter = (
    <div className="pq-qr-meter flex flex-col gap-1">
      <ProgressBar
        value={row.fraction}
        max={1}
        label={labels.progress}
        color={row.met ? 'var(--jade)' : 'var(--gold)'}
        height={6}
        variant="blocks"
        segments={BLOCKS}
      />
      <p className="text-xs text-ink-soft" data-testid={`plan-logged-${row.id}`}>
        {labels.logged}
      </p>
    </div>
  )
  const start = canStart ? (
    <Button
      size="sm"
      data-testid={`plan-start-${row.id}`}
      aria-label={labels.startName}
      disabled={readonly || row.nodeArchived}
      aria-describedby={row.nodeArchived ? reasonId : undefined}
      onClick={() => onStart?.(row)}
    >
      <Icon name="ui.play" size={12} />
      {labels.start}
    </Button>
  ) : null
  const done = (
    <Button
      size="sm"
      variant="ghost"
      data-testid={`plan-done-${row.id}`}
      aria-label={labels.doneName}
      aria-pressed={row.checked}
      disabled={readonly}
      onClick={() => onToggleDone?.(row)}
    >
      <Icon name="ui.check" size={12} />
      {labels.done}
    </Button>
  )
  const cls = 'pq-quest-row rounded-lg border border-line bg-paper px-3 py-2'
  if (!page) {
    return (
      <li
        data-testid={`plan-block-${row.id}`}
        data-status={row.status}
        data-variant={variant}
        className={`${cls} grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1`}
      >
        <div className="pq-qr-text flex min-w-0 flex-col gap-1">
          <div className="pq-qr-l1 flex flex-wrap items-center gap-x-3 gap-y-1">
            {status}
            {time}
            {plannedEl}
            {overlap}
          </div>
          <div className="flex min-w-0 items-center gap-2">
            {series}
            {pathEl}
          </div>
          {meter}
        </div>
        <div className="pq-qr-side flex w-[36px] min-w-fit flex-col items-end justify-center gap-1">
          {start}
          {done}
          {row.nodeArchived ? <Icon name="ui.padlock" size={12} /> : null}
        </div>
        {reason}
      </li>
    )
  }
  return (
    <li
      data-testid={`plan-block-${row.id}`}
      data-status={row.status}
      data-variant={variant}
      className={`${cls} flex flex-col gap-2`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {status}
        {time}
        {series}
        {pathEl}
        {plannedEl}
        {overlap}
      </div>
      {meter}
      <div className="pq-qr-actions flex flex-wrap items-center gap-2">
        {start}
        {done}
        {row.status === 'notDone' ? (
          <Button
            size="sm"
            data-testid={`plan-move-${row.id}`}
            aria-label={labels.moveLabel}
            disabled={readonly}
            onClick={() => onMove?.(row)}
          >
            {labels.move}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          data-testid={`plan-edit-${row.id}`}
          aria-label={labels.editLabel}
          disabled={readonly}
          onClick={() => onEdit?.(row)}
        >
          <Icon name="ui.pencil" size={12} />
          {labels.edit}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-testid={`plan-delete-${row.id}`}
          aria-label={labels.deleteLabel}
          disabled={readonly}
          onClick={() => onDelete?.(row)}
        >
          <Icon name="ui.trash" size={12} />
          {labels.delete}
        </Button>
      </div>
      {row.note || reason ? (
        <div className="flex flex-col gap-1">
          {row.note ? <p className="text-sm text-ink-soft">{row.note}</p> : null}
          {reason}
        </div>
      ) : null}
    </li>
  )
}
