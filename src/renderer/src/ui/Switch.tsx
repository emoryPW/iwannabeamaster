export interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  disabled?: boolean
  testId?: string
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
  testId
}: SwitchProps): React.JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      data-ui="switch"
      data-active={checked ? 'true' : 'false'}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-line-strong transition-colors disabled:opacity-50 ${checked ? 'bg-jade' : 'bg-paper-sunken'}`}
    >
      <span
        aria-hidden="true"
        className="inline-block h-4 w-4 rounded-full bg-paper-raised shadow transition-transform"
        style={{ transform: `translateX(${checked ? '1.4rem' : '0.2rem'})` }}
      />
    </button>
  )
}
