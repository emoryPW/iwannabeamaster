// Danqing skin definition (丹青, smooth grain, dark lacquer theme).
// Lazy: the skin's CSS (tokens, fonts, materials, css/*.css) loads through `styles`, parts are glob-registered.
// A part with no file in parts/ falls back to the base part.

import { defineSkin, collectParts } from '../define'
import { DANQING_GRAPH_METRICS } from './graph/metrics'
import { DanqingConfetti } from './feel/Confetti'

// Lazy CSS in file-name order (rule 6): tokens, fonts and materials first, then css/*.css.
const styleModules = [
  ...Object.values(import.meta.glob('./*.css')),
  ...Object.values(import.meta.glob('./css/*.css'))
]

const partModules = import.meta.glob<import('../define').PartModule>(
  ['./parts/*.tsx', '!./parts/*.test.tsx', '!./parts/*.gallery.tsx'],
  { eager: true }
)

const danqing = defineSkin({
  id: 'danqing',
  paletteVars: [
    '--lacquer',
    '--lacquer-deep',
    '--lacquer-panel',
    '--lacquer-panel2',
    '--moon',
    '--mute',
    '--cinnabar',
    '--cinnabar-fill',
    '--mineral',
    '--azurite',
    '--ochre',
    '--gilt',
    '--gilt-deep',
    '--gilt-light'
  ],
  styles: () => Promise.all(styleModules.map((load) => load())),
  parts: collectParts(partModules),
  graph: DANQING_GRAPH_METRICS,
  // The canvas is full-window (like ukiyoe), so no confettiBox: the base sizes apply.
  celebration: { lightIcons: true, heroLabel: true },
  feel: {
    Confetti: DanqingConfetti,
    confetti: ['#c2412d', '#d9b45a', '#f6e3a0', '#3e9c7a', '#eae2cf']
  }
})

export default danqing
