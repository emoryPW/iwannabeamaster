// Mastery slots of the HUD (scr/shell 2.2): up to two links, or one slot and the More chip.
import { Panel } from '../../parts'
import { MorePopover } from './MorePopover'
import { slotTexts, useHudFmt, type HudOther } from './hud'

export function MasterySlot({
  other,
  slot = 'a'
}: {
  other: HudOther
  slot?: 'a' | 'b'
}): React.JSX.Element {
  const f = useHudFmt()
  const x = slotTexts(other, f)
  return (
    <Panel
      as="div"
      level="none"
      win="hud"
      className={`pq-hudwin pq-hud-slot${slot === 'b' ? ' pq-hud-slot-b' : ''}`}
      testId={`hud-slot-${other.id}`}
      ariaLabel={other.title}
    >
      <a
        className="pq-hud-lines"
        href={`#/mastery/${other.id}`}
        data-testid={`hud-mastery-${other.id}`}
        data-archived={other.archived ? '' : undefined}
        aria-label={x.label}
        title={x.label}
      >
        <span className="pq-hud-l10 pq-hud-row">
          <span className="pq-hud-sname">{other.title}</span>
          <span className="pq-hud-lv pq-figs">{x.lv}</span>
        </span>
        <span className="pq-hud-l10 pq-figs">
          {x.hours} {x.rank}
        </span>
        <span className="pq-hud-l10 pq-figs pq-hud-dim">{x.goal}</span>
      </a>
    </Panel>
  )
}

export interface MasterySlotsProps {
  others: readonly HudOther[]
  tier: 'full' | 'medium'
}

/** Full: two slots, or slot A and the More chip when there are three or more. Medium: the chip only. */
export function MasterySlots({ others, tier }: MasterySlotsProps): React.JSX.Element | null {
  if (others.length === 0) return null
  if (tier === 'medium') return <MorePopover others={others} narrow />
  if (others.length <= 2) {
    return (
      <>
        {others.map((o, i) => (
          <MasterySlot key={o.id} other={o} slot={i === 0 ? 'a' : 'b'} />
        ))}
      </>
    )
  }
  return (
    <>
      <MasterySlot other={others[0]} />
      <MorePopover others={others.slice(1)} />
    </>
  )
}
