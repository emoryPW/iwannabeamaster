// Fallback Icon: the eight nav icons as lucide glyphs; other names draw nothing (SK 4.3).
import {
  CalendarDays,
  ChartColumn,
  Flag,
  House,
  ScrollText,
  Settings,
  Sprout,
  Trophy
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { IconProps } from '../types'

const NAV: Record<string, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  'nav.home': House,
  'nav.plan': CalendarDays,
  'nav.masteries': Sprout,
  'nav.achievements': Trophy,
  'nav.stats': ChartColumn,
  'nav.benchmarks': Flag,
  'nav.log': ScrollText,
  'nav.settings': Settings
}

function Icon({ name, size = 18, label }: IconProps): React.JSX.Element {
  const Glyph = NAV[name]
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const }
  return (
    <span className="inline-flex shrink-0 items-center justify-center" {...a11y}>
      {Glyph ? <Glyph size={size} aria-hidden /> : null}
    </span>
  )
}

export const part = { name: 'Icon', component: Icon }
