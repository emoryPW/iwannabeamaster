// Shared table alternative for skin parts (SK 4.3).
// Every skin part that renders visual data must also expose a table alternative
// through this component (or the skin's own replacement).

import { useId, useState, type HTMLAttributes, type ReactNode } from 'react'

/** Attributes for a body row; `data-*` keys are allowed. */
export type RowAttrs = HTMLAttributes<HTMLTableRowElement> &
  Record<`data-${string}`, string | undefined>

export type DataTableProps = {
  caption: string
  headers: readonly string[]
  rows: readonly (readonly ReactNode[])[]
  className?: string
  /** Extra attributes for each body row (e.g. data-testid, data-id). */
  rowAttrs?: (row: readonly ReactNode[], index: number) => RowAttrs
} & (
  | {
      /** Initial expanded state; presence of this prop renders the toggle button. */
      visible: boolean
      /** Pre-translated toggle label (required with the toggle). */
      toggleLabel: string
    }
  | { visible?: undefined; toggleLabel?: undefined }
)

export function DataTable({
  caption,
  headers,
  rows,
  visible,
  toggleLabel,
  className,
  rowAttrs
}: DataTableProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(visible ?? false)
  const tableId = useId()

  return (
    <div className={className}>
      {visible !== undefined && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={tableId}
          onClick={() => setExpanded((v) => !v)}
          className="text-xs underline text-ink-soft"
        >
          {toggleLabel}
        </button>
      )}
      <table id={tableId} className={expanded ? '' : 'sr-only'}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} {...rowAttrs?.(row, ri)}>
              {row.map((cell, ci) => (
                <td key={ci}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
