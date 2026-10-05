export interface EmptyStateProps {
  title: string
  body?: string
  action?: React.ReactNode
  testId?: string
}

export function EmptyState({ title, body, action, testId }: EmptyStateProps): React.JSX.Element {
  return (
    <div
      data-testid={testId}
      className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line px-6 py-10 text-center"
    >
      <p className="text-lg font-medium">{title}</p>
      {body ? <p className="max-w-md text-ink-soft">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
