// Ukiyoe Panel: a washi window with an ink key line; the title sits in a cartouche tab on the top-left edge and the
// actions in a tab on the top-right edge. Same props, test ids and heading levels as the pixel and base Panels.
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
      ? createElement('span', { id: titleId, className: 'uk-title-text' }, title)
      : createElement(`h${level}`, { id: titleId, className: 'uk-title-text' }, title)
    : null
  const named = ariaLabel ?? labelledBy
  const props: Record<string, unknown> = {
    className: `uk-window${className ? ` ${className}` : ''}`,
    'data-ui': 'panel',
    'data-tone': tone,
    'data-titled': bar ? '' : undefined,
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
      <div className="uk-title" data-panel-title>
        {heading}
        {actions ? <div className="uk-title-actions">{actions}</div> : null}
      </div>
    ),
    <div className="uk-window-body" data-panel-body>
      {children}
    </div>
  )
}

export const part = { name: 'Panel', component: Panel }
