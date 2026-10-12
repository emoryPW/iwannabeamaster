import { cloneElement, useLayoutEffect, useId, useRef, useState } from 'react'

export interface TooltipProps {
  text: string
  /** One focusable element; it gets aria-describedby while the tip is shown. */
  children: React.ReactElement<{ 'aria-describedby'?: string }>
  /** Where the tip shows; `auto` flips up when it would leave the viewport. */
  placement?: 'down' | 'up' | 'auto'
}

/** Hover and focus tooltip; Escape hides it. */
export function Tooltip({ text, children, placement = 'down' }: TooltipProps): React.JSX.Element {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const wrapRef = useRef<HTMLSpanElement>(null)
  const tipRef = useRef<HTMLSpanElement>(null)
  const up = placement === 'up' || (placement === 'auto' && flipped)

  useLayoutEffect(() => {
    if (!open || placement !== 'auto') return
    const wrap = wrapRef.current
    const tip = tipRef.current
    if (!wrap || !tip) return
    const viewport = window.innerHeight || document.documentElement.clientHeight
    const a = wrap.getBoundingClientRect()
    const t = tip.getBoundingClientRect()
    const wouldLeave = a.bottom + t.height > viewport || (!flipped && t.bottom > viewport)
    setFlipped(wouldLeave && a.top >= t.height)
  }, [open, placement, flipped])
  return (
    <span
      ref={wrapRef}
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
          ref={tipRef}
          role="tooltip"
          id={id}
          data-ui="tooltip"
          data-placement={up ? 'up' : 'down'}
          className={`pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 ${up ? 'bottom-full mb-1' : 'top-full mt-1'} rounded bg-ink px-2 py-1 text-xs whitespace-nowrap text-paper`}
        >
          {text}
        </span>
      ) : null}
    </span>
  )
}
