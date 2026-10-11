// The `More masteries` chip and its popover (scr/shell 2.2): not modal, Esc and outside click close.
import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../../parts'
import { slotTexts, useHudFmt, type HudOther } from './hud'

export function MorePopover({
  others,
  narrow = false
}: {
  others: readonly HudOther[]
  narrow?: boolean
}): React.JSX.Element {
  const f = useHudFmt()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const button = useRef<HTMLButtonElement>(null)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    const onDown = (e: MouseEvent): void => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open])

  const label = f.t('hud:others.moreCount', { count: others.length })
  return (
    <div className="pq-hud-more" ref={root} data-narrow={narrow ? '' : undefined}>
      <button
        ref={button}
        type="button"
        className="pq-hud-morebtn"
        data-testid="hud-more"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${f.t('hud:others.more')}${f.sep.colon}${label}`}
        title={f.t('hud:others.more')}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="ui.party" size={12} />
        <span className="pq-figs">{`+${String(others.length)}`}</span>
      </button>
      {open ? (
        <div
          id={panelId}
          className="pq-hud-morepanel"
          data-testid="hud-more-panel"
          role="group"
          aria-label={f.t('hud:others.more')}
        >
          {others.map((o) => {
            const x = slotTexts(o, f)
            return (
              <a
                key={o.id}
                href={`#/mastery/${o.id}`}
                className="pq-hud-morerow"
                data-testid={`hud-more-${o.id}`}
                data-archived={o.archived ? '' : undefined}
                aria-label={x.label}
                onClick={() => setOpen(false)}
              >
                <span
                  className="pq-hud-swatch"
                  aria-hidden="true"
                  style={o.color ? ({ '--swatch': o.color } as React.CSSProperties) : undefined}
                />
                <span className="pq-hud-sname">{o.title}</span>
                <span className="pq-hud-lv pq-figs">{x.lv}</span>
                <span className="pq-hud-rank">{x.rank}</span>
              </a>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
