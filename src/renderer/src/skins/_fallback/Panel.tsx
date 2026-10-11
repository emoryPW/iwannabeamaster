// Fallback Panel: the old card classes, a heading at `level` (SK 4.3).
import { createElement, useId } from 'react'
import type { PanelProps } from '../types'

const TONE = {
  raised: 'bg-paper-raised',
  sunken: 'bg-paper-sunken',
  plain: ''
} as const

function Panel({
  title,
  actions,
  tone = 'raised',
  level = 3,
  as = 'section',
  labelledBy,
  ariaLabel,
  testId,
  win,
  className,
  children
}: PanelProps): React.JSX.Element {
  const titleId = useId()
  const hasTitle = title !== undefined && title !== null && title !== false
  const heading = hasTitle
    ? level === 'none'
      ? createElement('span', { id: titleId, className: 'font-semibold' }, title)
      : createElement(`h${level}`, { id: titleId, className: 'font-semibold' }, title)
    : null
  const classes = `rounded-xl border border-line ${TONE[tone]} p-4 ${className ?? ''}`.trim()
  const name = labelledBy ?? (hasTitle && as !== 'div' ? titleId : undefined)
  return createElement(
    as,
    {
      className: classes,
      'data-testid': testId,
      'data-win': win,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabel ? undefined : name
    },
    (heading || actions) && (
      <div className="mb-2 flex items-center justify-between gap-2">
        {heading}
        {actions}
      </div>
    ),
    children
  )
}

export const part = { name: 'Panel', component: Panel }
