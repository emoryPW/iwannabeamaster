import { useLayoutEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FIELD_CLASS } from './Field'
import { isComposing } from './ime'

export interface ComboOption {
  value: string
  label: string
  /** Secondary text, for example the full path of a goal. */
  hint?: string
}

export interface ComboBoxProps {
  label: string
  options: ComboOption[]
  /** Selected option value, or null. */
  value: string | null
  onChange: (value: string) => void
  placeholder?: string
  testId?: string
  /** Where the list opens; `auto` flips up when it would leave the viewport. */
  placement?: 'down' | 'up' | 'auto'
}

/** Searchable listbox (ARIA 1.2 combobox). Enter picks the highlighted option, never while composing. */
export function ComboBox({
  label,
  options,
  value,
  onChange,
  placeholder,
  testId,
  placement = 'down'
}: ComboBoxProps): React.JSX.Element {
  const { t } = useTranslation('common')
  const id = useId()
  const selected = options.find((o) => o.value === value)
  const [query, setQuery] = useState<string | null>(null) // null: show the selected label
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const up = placement === 'up' || (placement === 'auto' && flipped)

  const shown = query ?? selected?.label ?? ''
  const matches = useMemo(() => {
    const q = (query ?? '').normalize('NFKC').trim().toLowerCase()
    if (!q) return options
    return options.filter((o) =>
      `${o.label} ${o.hint ?? ''}`.normalize('NFKC').toLowerCase().includes(q)
    )
  }, [options, query])

  useLayoutEffect(() => {
    if (!open || placement !== 'auto') return
    const wrap = wrapRef.current
    const list = listRef.current
    if (!wrap || !list) return
    const viewport = window.innerHeight || document.documentElement.clientHeight
    const a = wrap.getBoundingClientRect()
    const l = list.getBoundingClientRect()
    const wouldLeave = a.bottom + l.height > viewport || (!flipped && l.bottom > viewport)
    setFlipped(wouldLeave && a.top >= l.height)
  }, [open, placement, matches.length, flipped])

  const pick = (o: ComboOption): void => {
    onChange(o.value)
    setQuery(null)
    setOpen(false)
  }
  const move = (delta: number): void => {
    setOpen(true)
    setActive((i) => (matches.length === 0 ? 0 : (i + delta + matches.length) % matches.length))
  }
  const optionId = (i: number): string => `${id}-opt-${i}`

  return (
    <div ref={wrapRef} className="relative flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        role="combobox"
        data-testid={testId}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? optionId(active) : undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={shown}
        className={FIELD_CLASS}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          setQuery(null)
        }}
        onKeyDown={(e) => {
          if (isComposing(e)) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            move(1)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            move(-1)
          } else if (e.key === 'Enter') {
            const o = matches[active]
            if (open && o) {
              e.preventDefault()
              pick(o)
            }
          } else if (e.key === 'Escape' && open) {
            e.stopPropagation()
            setOpen(false)
            setQuery(null)
          }
        }}
      />
      {open ? (
        <ul
          ref={listRef}
          id={`${id}-list`}
          data-ui="listbox"
          data-placement={up ? 'up' : 'down'}
          role="listbox"
          aria-label={label}
          className={`overlay-shadow absolute z-40 max-h-60 w-full overflow-auto rounded-lg border border-line-strong bg-paper-raised py-1 ${up ? 'bottom-full mb-1' : 'top-full mt-1'}`}
        >
          {matches.length === 0 ? (
            <li role="presentation" className="px-3 py-2 text-ink-soft">
              {t('combobox.noResults')}
            </li>
          ) : (
            matches.map((o, i) => (
              <li
                key={o.value}
                id={optionId(i)}
                role="option"
                aria-selected={o.value === value}
                data-active={i === active ? 'true' : undefined}
                onMouseDown={(e) => {
                  e.preventDefault() // keep focus in the input so blur does not close first
                  pick(o)
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3 py-1.5 ${i === active ? 'bg-paper-sunken' : ''}`}
              >
                <span>{o.label}</span>
                {o.hint ? <span className="ml-2 text-sm text-ink-soft">{o.hint}</span> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  )
}
