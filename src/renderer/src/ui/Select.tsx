import { useId, type AriaAttributes } from 'react'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps extends AriaAttributes {
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  disabled?: boolean
  testId?: string
}

export function Select({
  label,
  value,
  options,
  onChange,
  disabled,
  testId,
  ...rest
}: SelectProps): React.JSX.Element {
  const id = useId()
  const aria = Object.fromEntries(Object.entries(rest).filter(([k]) => k.startsWith('aria-')))
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        {...aria}
        id={id}
        data-ui="select"
        data-testid={testId}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-line-strong bg-paper px-3 py-2 text-ink"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}
