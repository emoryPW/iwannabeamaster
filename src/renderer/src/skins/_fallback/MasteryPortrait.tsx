// Fallback MasteryPortrait: an initials chip (SK 4.3).
import type { MasteryPortraitProps } from '../types'

function initials(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean)
  const pick = words.length > 1 ? [words[0], words[1]] : [words[0] ?? '']
  return pick
    .map((w) => Array.from(w)[0] ?? '')
    .join('')
    .toUpperCase()
}

function MasteryPortrait({ hero, label }: MasteryPortraitProps): React.JSX.Element {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const }
  return (
    <span
      className="inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-line bg-paper-sunken px-1 text-xs font-semibold text-ink"
      style={hero?.color ? { borderColor: hero.color } : undefined}
      {...a11y}
    >
      {hero ? initials(hero.title) : ''}
    </span>
  )
}

export const part = { name: 'MasteryPortrait', component: MasteryPortrait }
