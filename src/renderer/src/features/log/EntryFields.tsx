// Pieces shared by the manual-entry and prior-experience dialogs.
import { useMemo } from 'react'
import { nodePickerView } from '@core/views'
import { ComboBox, type ComboOption } from '@renderer/ui'
import { useDoc } from '@renderer/data'
import type { Id } from '@shared/types'

/** Goals a session can be logged on (archived and deleted excluded), as combo options. */
export function useGoalOptions(): ComboOption[] {
  const doc = useDoc()
  return useMemo(
    () =>
      nodePickerView(doc, '', [], 500).items.map((i) => ({
        value: i.id,
        label: i.title,
        hint: i.pathText
      })),
    [doc]
  )
}

export function GoalPicker({
  label,
  placeholder,
  value,
  onChange
}: {
  label: string
  placeholder?: string
  value: Id | null
  onChange: (id: Id) => void
}): React.JSX.Element {
  const options = useGoalOptions()
  return (
    <ComboBox
      label={label}
      options={options}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      testId="entry-goal"
    />
  )
}

export function FormError({ message }: { message: string | null }): React.JSX.Element | null {
  return message ? (
    <p role="alert" data-testid="entry-error" className="text-sm text-danger">
      {message}
    </p>
  ) : null
}
