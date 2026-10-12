import type { IconName } from '@shared/iconNames'
import { Icon } from '@renderer/skins/parts'

export interface EmptyStateProps {
  icon?: IconName
  title: string
  body?: string
  action?: React.ReactNode
  testId?: string
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  testId
}: EmptyStateProps): React.JSX.Element {
  return (
    <div
      data-testid={testId}
      data-ui="empty"
      className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line px-6 py-10 text-center"
    >
      {icon ? (
        <span data-empty-icon aria-hidden="true">
          <Icon name={icon} size={32} />
        </span>
      ) : null}
      <p className="text-lg font-medium">{title}</p>
      {body ? <p className="max-w-md text-ink-soft">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
