// Pixel Quest skin definition (SK 5.2, R1g).
// The default skin: statically imported by the registry, no lazy CSS, no flash.

import { defineSkin, collectParts } from '../define'
import { SPRITE_PALETTE } from '../_kit/palette'
import { PixelConfetti } from './feel/PixelConfetti'
import { PIXEL_GRAPH_METRICS } from './graph/metrics'

// Side-effect CSS imports: the glob order is file-name order (rule 6).
import.meta.glob('./*.css', { eager: true })
import.meta.glob('./css/*.css', { eager: true })

// Collect any part modules that exist; the glob expands as parts are added.
const partModules = import.meta.glob<import('../define').PartModule>(
  ['./parts/*.tsx', '!./parts/*.test.tsx', '!./parts/*.gallery.tsx'],
  { eager: true }
)

const pixel = defineSkin({
  id: 'pixel',
  paletteVars: [
    '--pq-void',
    '--pq-navy',
    '--pq-silver',
    '--pq-yellow',
    '--pq-cyan',
    '--pq-orange',
    '--pq-red',
    '--pq-lime',
    '--pq-green',
    '--pq-blue',
    '--pq-plum',
    '--pq-slate',
    '--pq-ink-blue',
    '--pq-sky',
    '--pq-teal',
    '--pq-white',
    '--pq-t1-hi',
    '--pq-t1-lt',
    '--pq-t1-base',
    '--pq-t1-shade',
    '--pq-t2-hi',
    '--pq-t2-lt',
    '--pq-t2-base',
    '--pq-t2-shade',
    '--pq-t3-hi',
    '--pq-t3-lt',
    '--pq-t3-base',
    '--pq-t3-shade',
    '--pq-t4-hi',
    '--pq-t4-lt',
    '--pq-t4-base',
    '--pq-t4-shade',
    '--pq-ui-hi',
    '--pq-ui-lt',
    '--pq-ui-base',
    '--pq-green-hi',
    '--pq-green-lt',
    '--pq-green-base'
  ],
  parts: collectParts(partModules),
  graph: PIXEL_GRAPH_METRICS,
  celebration: { lightIcons: true, heroLabel: true },
  feel: {
    confettiBox: { banner: { w: 192, h: 72 }, dialog: { w: 210, h: 100 } },
    Confetti: PixelConfetti,
    confetti: [
      SPRITE_PALETTE.Y,
      SPRITE_PALETTE.C,
      SPRITE_PALETTE.L,
      SPRITE_PALETTE.W,
      SPRITE_PALETTE.O
    ]
  }
})

export default pixel
