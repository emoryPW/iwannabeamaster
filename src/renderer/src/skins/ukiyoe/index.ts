// Ukiyo-e skin definition (浮世绘, smooth grain, light theme).
// Lazy: the skin's CSS (tokens, fonts, css/*.css) loads through `styles`, parts are glob-registered.
// A part with no file in parts/ falls back to the base part.

import { defineSkin, collectParts } from '../define'
import { UKIYOE_GRAPH_METRICS } from './graph/metrics'
import { UkiyoeConfetti } from './feel/Confetti'

// Lazy CSS in file-name order (rule 6): tokens, fonts and materials first, then css/*.css.
const styleModules = [
  ...Object.values(import.meta.glob('./*.css')),
  ...Object.values(import.meta.glob('./css/*.css'))
]

const partModules = import.meta.glob<import('../define').PartModule>(
  ['./parts/*.tsx', '!./parts/*.test.tsx', '!./parts/*.gallery.tsx'],
  { eager: true }
)

const ukiyoe = defineSkin({
  id: 'ukiyoe',
  paletteVars: [
    '--washi',
    '--washi-window',
    '--washi-inset',
    '--sumi',
    '--sumi-soft',
    '--shu',
    '--shu-deep',
    '--ochre',
    '--matsu',
    '--sakura',
    '--prussian',
    '--sand'
  ],
  styles: () => Promise.all(styleModules.map((load) => load())),
  parts: collectParts(partModules),
  graph: UKIYOE_GRAPH_METRICS,
  celebration: { lightIcons: true, heroLabel: true },
  feel: {
    Confetti: UkiyoeConfetti,
    confetti: ['#ab3f32', '#e7a9a2', '#b48a4e', '#fcf6ea', '#507a68']
  }
})

export default ukiyoe
