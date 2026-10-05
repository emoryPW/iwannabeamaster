import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@renderer/ui'

/** "Show as table" disclosure: the text alternative of a chart. */
export function TableToggle({
  open,
  onToggle,
  testId,
  label,
  children
}: {
  open: boolean
  onToggle: (open: boolean) => void
  testId: string
  /** Accessible name of the scrollable table region. */
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  const { t } = useTranslation('stats')
  const id = useId()
  return (
    <div>
      <Button
        size="sm"
        variant="ghost"
        data-testid={testId}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => onToggle(!open)}
      >
        {t(open ? 'table.hide' : 'table.show')}
      </Button>
      <div
        id={id}
        className="max-h-72 overflow-y-auto"
        {...(open ? { tabIndex: 0, role: 'region', 'aria-label': label } : {})}
      >
        {open ? children : null}
      </div>
    </div>
  )
}
