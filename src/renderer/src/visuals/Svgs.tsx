// Thin React wrappers over the pure SVG builders; they read the resolved palette from CSS variables.
import { useMemo } from 'react'
import { buildBonsai, layoutBonsai, type BonsaiInput } from './bonsai'
import { buildFlame } from './flame'
import { buildMedal, type MedalSpec } from './medal'
import { buildSigil } from './sigil'
import { usePalette } from './usePalette'

interface Common {
  size?: number
  /** Accessible name; the graphic is decorative when omitted. */
  label?: string
  className?: string
}

function Markup({ html, className }: { html: string; className?: string }): React.JSX.Element {
  return (
    <span
      className={className}
      style={{ display: 'inline-flex' }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export function RankSigil({
  rank,
  size,
  label,
  className
}: Common & { rank: number }): React.JSX.Element {
  const p = usePalette()
  return <Markup className={className} html={buildSigil(rank, p, size, label)} />
}

export function Medal({ size, label, className, ...spec }: Common & MedalSpec): React.JSX.Element {
  const p = usePalette()
  return <Markup className={className} html={buildMedal(spec, p, size, label)} />
}

export function Flame({
  days,
  size,
  label,
  className
}: Common & { days: number }): React.JSX.Element {
  const p = usePalette()
  return <Markup className={className} html={buildFlame(days, p, size, label)} />
}

export function Bonsai({
  seed,
  hours,
  branches,
  blossoms,
  size,
  label,
  className
}: Common & BonsaiInput): React.JSX.Element {
  const p = usePalette()
  const html = useMemo(
    () => buildBonsai(layoutBonsai({ seed, hours, branches, blossoms }), p, size, label),
    [seed, hours, branches, blossoms, p, size, label]
  )
  return <Markup className={className} html={html} />
}
