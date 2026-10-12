import { useId, useRef } from 'react'

export interface TabItem {
  id: string
  label: string
  /** Optional data-testid for the tab button (e.g. `inv-tab-<id>`). */
  testId?: string
  /** Optional icon drawn before the label. */
  icon?: React.ReactNode
  /** With an icon: show the icon alone (the label becomes the aria-label). Default false. */
  iconOnly?: boolean
  content: React.ReactNode
}

export interface TabsProps {
  tabs: TabItem[]
  value: string
  onChange: (id: string) => void
  label: string
}

/** ARIA tabs with automatic activation: Left/Right/Home/End move and select; only the active panel renders. */
export function Tabs({ tabs, value, onChange, label }: TabsProps): React.JSX.Element {
  const base = useId()
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const active = tabs.find((t) => t.id === value) ?? tabs[0]

  const onKeyDown = (e: React.KeyboardEvent, index: number): void => {
    const last = tabs.length - 1
    const to =
      e.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : e.key === 'ArrowLeft'
          ? (index + last) % tabs.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : -1
    const next = tabs[to]
    if (!next) return
    e.preventDefault()
    onChange(next.id)
    refs.current.get(next.id)?.focus()
  }

  return (
    <div>
      <div
        role="tablist"
        data-ui="tablist"
        aria-label={label}
        className="flex gap-1 border-b border-line"
      >
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => {
              if (el) refs.current.set(tab.id, el)
              else refs.current.delete(tab.id)
            }}
            type="button"
            role="tab"
            data-ui="tab"
            data-testid={tab.testId}
            aria-label={tab.icon && tab.iconOnly ? tab.label : undefined}
            data-active={tab.id === active?.id ? 'true' : 'false'}
            id={`${base}-tab-${tab.id}`}
            aria-selected={tab.id === active?.id}
            aria-controls={`${base}-panel`}
            tabIndex={tab.id === active?.id ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`-mb-px border-b-2 px-3 py-2 ${tab.id === active?.id ? 'border-accent font-semibold text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
          >
            {tab.icon ? <span data-ui="tab-icon">{tab.icon}</span> : null}
            {tab.icon && tab.iconOnly ? null : tab.label}
          </button>
        ))}
      </div>
      {active ? (
        <div
          role="tabpanel"
          id={`${base}-panel`}
          aria-labelledby={`${base}-tab-${active.id}`}
          className="pt-4"
        >
          {active.content}
        </div>
      ) : null}
    </div>
  )
}
