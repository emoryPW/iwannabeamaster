// Resolved palette (PLAN 8.3): the SVG builders take plain colour strings, so static rendering (resvg) needs no CSS.
export interface Palette {
  paper: string
  paperRaised: string
  paperSunken: string
  ink: string
  inkSoft: string
  line: string
  vermilion: string
  jade: string
  gold: string
  goals: readonly string[]
}

export const PAPER_PALETTE: Palette = {
  paper: '#f6f1e7',
  paperRaised: '#fbf8f1',
  paperSunken: '#ece5d6',
  ink: '#1f1b16',
  inkSoft: '#5a5247',
  line: '#d9d0bd',
  vermilion: '#c8402b',
  jade: '#2f7d6b',
  gold: '#c9a227',
  goals: ['#e69f00', '#56b4e9', '#009e73', '#f0e442', '#0072b2', '#d55e00', '#cc79a7', '#4a4a4a']
}

export const INK_PALETTE: Palette = {
  paper: '#15171c',
  paperRaised: '#1d2027',
  paperSunken: '#101217',
  ink: '#ece6d8',
  inkSoft: '#a8a291',
  line: '#333845',
  vermilion: '#e0674f',
  jade: '#5fb59f',
  gold: '#e0be4a',
  goals: ['#e69f00', '#56b4e9', '#009e73', '#f0e442', '#0072b2', '#d55e00', '#cc79a7', '#b8b8b8']
}

const VARS: readonly [Exclude<keyof Palette, 'goals'>, string][] = [
  ['paper', '--paper'],
  ['paperRaised', '--paper-raised'],
  ['paperSunken', '--paper-sunken'],
  ['ink', '--ink'],
  ['inkSoft', '--ink-soft'],
  ['line', '--line'],
  ['vermilion', '--vermilion'],
  ['jade', '--jade'],
  ['gold', '--gold']
]

/** Resolve the palette from CSS custom properties on `el`; missing variables fall back to the paper theme. */
export function readPalette(el: Element): Palette {
  const style = getComputedStyle(el)
  const get = (name: string, fallback: string): string => {
    const v = style.getPropertyValue(name).trim()
    return v || fallback
  }
  const out: Palette = { ...PAPER_PALETTE }
  for (const [key, cssVar] of VARS) out[key] = get(cssVar, PAPER_PALETTE[key])
  out.goals = PAPER_PALETTE.goals.map((c, i) => get(`--goal-${i + 1}`, c))
  return out
}
