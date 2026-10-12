// Tabletop Panel: a parchment window with an ink rule; the title sits in a leather band across the top (a brass
// lozenge before it, parchment lettering) and the actions at the band's right end. Same props, test ids and heading
// levels as the pixel and base Panels.
import { createElement, useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { PanelProps } from '../../types'

/** Windows whose host title is the pixel skin's copy; this skin names them in its own namespace (skin-tabletop). */
const THEMED_TITLES: Readonly<Record<string, string>> = { 'home-overworld': 'map.title' }

function Panel({
  title: hostTitle,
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
  const { t } = useTranslation('skin-tabletop')
  const themed = testId ? THEMED_TITLES[testId] : undefined
  const title = themed && hostTitle ? t(themed) : hostTitle
  const hasTitle = title !== undefined && title !== null && title !== false
  const bar = hasTitle || actions
  const heading = hasTitle
    ? level === 'none'
      ? createElement('span', { id: titleId, className: 'tt-title-text' }, title)
      : createElement(`h${level}`, { id: titleId, className: 'tt-title-text' }, title)
    : null
  const named = ariaLabel ?? labelledBy
  const props: Record<string, unknown> = {
    className: `tt-window${className ? ` ${className}` : ''}`,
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
      <div className="tt-title" data-panel-title data-bare={hasTitle ? undefined : ''}>
        {heading}
        {actions ? <div className="tt-title-actions">{actions}</div> : null}
      </div>
    ),
    <div className="tt-window-body" data-panel-body>
      {children}
    </div>
  )
}

export const part = { name: 'Panel', component: Panel }
