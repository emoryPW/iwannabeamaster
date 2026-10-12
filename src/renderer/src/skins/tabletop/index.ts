// Tabletop skin definition (冒险手册, smooth grain, light theme: an open atlas, paper pages on a walnut table).
// Lazy: the skin's CSS (tokens, fonts, css/*.css) loads through `styles`, parts are glob-registered.
// A part with no file in parts/ falls back to the base part.

import { defineSkin, collectParts } from '../define'
import { TABLETOP_GRAPH_METRICS } from './graph/metrics'
import { TabletopConfetti } from './feel/Confetti'

// Lazy CSS in file-name order (rule 6): tokens, fonts and materials first, then css/*.css.
const styleModules = [
  ...Object.values(import.meta.glob('./*.css')),
  ...Object.values(import.meta.glob('./css/*.css'))
]

const partModules = import.meta.glob<import('../define').PartModule>(
  ['./parts/*.tsx', '!./parts/*.test.tsx', '!./parts/*.gallery.tsx'],
  { eager: true }
)

const tabletop = defineSkin({
  id: 'tabletop',
  paletteVars: [
    '--walnut',
    '--walnut-2',
    '--parchment',
    '--paper-mute',
    '--paper-dk',
    '--ink-2',
    '--oxblood',
    '--wax',
    '--forest',
    '--leather',
    '--brass',
    '--brass-lt',
    '--amber',
    '--plum'
  ],
  styles: () => Promise.all(styleModules.map((load) => load())),
  parts: collectParts(partModules),
  graph: TABLETOP_GRAPH_METRICS,
  celebration: { lightIcons: true, heroLabel: true },
  feel: {
    Confetti: TabletopConfetti,
    confetti: ['#c79a3a', '#e3bf68', '#a3242a', '#ead9b5', '#2f5d3a']
  }
})

export default tabletop
