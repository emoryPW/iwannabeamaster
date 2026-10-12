// Pixel Panel: a 9-slice window with an 11 art px title bar (DS 5.1, 5.16; scr/shell A6).
import { createElement, useId } from 'react'
import type { PanelProps } from '../../types'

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
  const bar = hasTitle || actions
  const heading = hasTitle
    ? level === 'none'
      ? createElement('span', { id: titleId, className: 'pq-title-text' }, title)
      : createElement(`h${level}`, { id: titleId, className: 'pq-title-text' }, title)
    : null
  const named = ariaLabel ?? labelledBy
  const props: Record<string, unknown> = {
    className: `pq-window${className ? ` ${className}` : ''}`,
    'data-ui': 'panel',
    'data-tone': tone,
    'data-testid': testId,
    'data-win': win,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabel
      ? undefined
      : (labelledBy ?? (hasTitle && as !== 'div' ? titleId : undefined))
  }
  if (level === 'none') {
    props.role = 'group'
    if (!named && hasTitle) props['aria-labelledby'] = titleId
  }
  return createElement(
    as,
    props,
    bar && (
      <div className="pq-title" data-panel-title>
        {heading}
        {actions ? <div className="pq-title-actions">{actions}</div> : null}
      </div>
    ),
    <div className="pq-window-body" data-panel-body>
      {children}
    </div>
  )
}

export const part = { name: 'Panel', component: Panel }
