// Card Album skin definition (卡册, smooth grain, dark theme: cream cards on green felt).
// Lazy: the skin's CSS (tokens, fonts, css/*.css) loads through `styles`, parts are glob-registered.
// A part with no file in parts/ falls back to the base part.

import { defineSkin, collectParts } from '../define'
import { CARD_ALBUM_GRAPH_METRICS } from './graph/metrics'
import { CardAlbumConfetti } from './feel/Confetti'

// Lazy CSS in file-name order (rule 6): tokens, fonts and materials first, then css/*.css.
const styleModules = [
  ...Object.values(import.meta.glob('./*.css')),
  ...Object.values(import.meta.glob('./css/*.css'))
]

const partModules = import.meta.glob<import('../define').PartModule>(
  ['./parts/*.tsx', '!./parts/*.test.tsx', '!./parts/*.gallery.tsx'],
  { eager: true }
)

const cardAlbum = defineSkin({
  id: 'card-album',
  paletteVars: [
    '--felt',
    '--felt-deep',
    '--felt-page',
    '--cream',
    '--cream-dim',
    '--cream-low',
    '--mist',
    '--coral',
    '--lemon',
    '--mint',
    '--lav',
    '--orange',
    '--gold-edge'
  ],
  styles: () => Promise.all(styleModules.map((load) => load())),
  parts: collectParts(partModules),
  graph: CARD_ALBUM_GRAPH_METRICS,
  celebration: { lightIcons: true, heroLabel: true },
  feel: {
    Confetti: CardAlbumConfetti,
    confetti: ['#f06a5a', '#f3c53a', '#46b890', '#b09dee', '#f08a2c']
  }
})

export default cardAlbum
