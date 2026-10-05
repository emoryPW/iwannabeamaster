import { cloneElement, useId, useState } from 'react'

export interface TooltipProps {
  text: string
  /** One focusable element; it gets aria-describedby while the tip is shown. */
  children: React.ReactElement<{ 'aria-describedby'?: string }>
}

/** Hover and focus tooltip; Escape hides it. */
export function Tooltip({ text, children }: TooltipProps): React.JSX.Element {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      {cloneElement(children, open ? { 'aria-describedby': id } : {})}
      {open ? (
        <span
          role="tooltip"
          id={id}
          className="pointer-events-none absolute top-full left-1/2 z-40 mt-1 -translate-x-1/2 rounded bg-ink px-2 py-1 text-xs whitespace-nowrap text-paper"
        >
          {text}
        </span>
      ) : null}
    </span>
  )
}
