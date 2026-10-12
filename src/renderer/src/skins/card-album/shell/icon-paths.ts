// Icon shapes of the card-album skin: bold rounded lines on a 24 grid (the region stations on a 44 grid). `d` is
// stroked in currentColor and `solid` is filled with it. The navigation, skill, class, glyph and set names are drawn
// on a candy tile (`tileOf`): the tile is the card-album sticker, the shape on it is ink. Hand-drawn; no third-party
// artwork.
import type { IconName } from '@shared/iconNames'

export type Candy = 'coral' | 'lemon' | 'mint' | 'lav' | 'orange'

const NAV_TILE: Partial<Record<IconName, Candy>> = {
  'nav.home': 'lemon',
  'nav.plan': 'mint',
  'nav.masteries': 'coral',
  'nav.achievements': 'lav',
  'nav.stats': 'orange',
  'nav.benchmarks': 'mint',
  'nav.log': 'coral',
  'nav.settings': 'lav'
}
const CANDIES: readonly Candy[] = ['coral', 'lemon', 'mint', 'lav', 'orange']

/** The candy tile of an icon name, or null for the bare line icons (ui, state, item, travel, ...). */
export function tileOf(name: string): Candy | null {
  if (!/^(nav|skill|class|glyph|set)\./.test(name)) return null
  const fixed = NAV_TILE[name as IconName]
  if (fixed) return fixed
  let h = 0
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) % 997
  return CANDIES[h % CANDIES.length]
}

export interface IconShape {
  /** Side of the square grid the paths are drawn on. */
  vb?: 24 | 44
  d: string
  solid?: string
}

const circ = (cx: number, cy: number, r: number): string =>
  `M${String(cx - r)} ${String(cy)}a${String(r)} ${String(r)} 0 1 0 ${String(2 * r)} 0a${String(r)} ${String(r)} 0 1 0 ${String(-2 * r)} 0z`
const rect = (x: number, y: number, w: number, h: number): string =>
  `M${String(x)} ${String(y)}h${String(w)}v${String(h)}h${String(-w)}z`

const HOME = 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6'
const CAL = `${rect(4, 5, 16, 15)}M4 10h16M8 3v4M16 3v4M8 14h2M12 14h2M8 17h2`
const GOAL = `${circ(12, 12, 8)}${circ(12, 12, 4)}M12 12l7-7`
const CUP = 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8'
const STATS = 'M4 4v16h16M7 15l4-4 3 3 5-6'
const FLAG = 'M6 21V4M6 5h12l-3 4 3 4H6'
const LOG = 'M6 4h12v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM9 8h6M9 12h6M9 16h4'
const COG = `${circ(12, 12, 3.2)}${circ(12, 12, 7)}M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2`
const SUN = `${circ(12, 12, 4)}M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2`
const HOUR = 'M7 3h10M7 21h10M8 3c0 6 8 6 8 9s-8 3-8 9M16 3c0 6-8 6-8 9s8 3 8 9'
const STOPWATCH = `${circ(12, 13, 7)}M12 13V9M9 3h6M12 3v3M18 7l1.5-1.5`
const NET = `${circ(5, 6, 2)}${circ(5, 18, 2)}${circ(12, 12, 2.2)}${circ(19, 12, 2)}M7 6.8l3.2 4M7 17.2l3.2-4M14.2 12H17`
const CODE = 'M9 7l-5 5 5 5M15 7l5 5-5 5M13.5 5l-3 14'
const FLAME = 'M12 3c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1.5 1 2 2 2 3.5 1.5-1.5 1.5-5 1-8.5z'
const EMBER = 'M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z'
const DROP = 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'
const LOCK = `${rect(5, 11, 14, 9)}M8 11V8a4 4 0 0 1 8 0v3`
const TENT = 'M3 20 12 5l9 15zM12 20l-3-6h6z'
const CHEST = 'M4 9a8 5 0 0 1 16 0M3 9v11h18V9M3 14h18'
const PACK = 'M7 7a5 4 0 0 1 10 0v13H7zM9 14h6M10 3h4'
const BOOK = 'M4 5h7a1 1 0 0 1 1 1v14a3 3 0 0 0-3-2H4zM20 5h-7a1 1 0 0 0-1 1v14a3 3 0 0 1 3-2h5z'
const SIGN = 'M12 3v18M6 5h10l3 3-3 3H6zM18 13H8l-3 3 3 3h10'
const SAIL = 'M12 3v13M12 4l7 11H12M10 7l-5 8h5M4 18h16l-2 3H6z'
const ALERT = 'M12 3 2.5 20h19zM12 10v5M12 17.5v.5'
const CHECK = 'M5 12l5 5 9-10'
const CLOSE = 'M6 6l12 12M18 6 6 18'
const MAGN = `${circ(10, 10, 6)}M14.5 14.5 20 20`
const MOON = 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z'
const PENCIL = 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4'

export const ICON_SHAPES: Partial<Record<IconName, IconShape>> = {
  // Navigation
  'nav.home': { d: HOME },
  'nav.plan': { d: CAL },
  'nav.masteries': { d: GOAL },
  'nav.achievements': { d: CUP },
  'nav.stats': { d: STATS },
  'nav.benchmarks': { d: FLAG },
  'nav.log': { d: LOG },
  'nav.settings': { d: COG },

  // Skills and classes
  'skill.math': {
    d: `${rect(4, 5, 16, 14)}M9 5v14M15 5v14`,
    solid: `${circ(9, 9, 1.7)}${circ(15, 14, 1.7)}`
  },
  'skill.code': { d: CODE },
  'skill.ml': { d: NET },
  'skill.stack': { d: 'M12 4 3 9l9 5 9-5zM3 14l9 5 9-5' },
  'skill.data': {
    d: 'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3'
  },
  'skill.research': { d: MAGN },
  'class.blank': { d: 'M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-3 2-5 6-5 0 3-2 5-6 5z' },
  'class.ai': { d: NET },
  'class.software': { d: CODE },
  'class.language': { d: 'M4 5h16v11H11l-4 4v-4H4z' },
  'class.music': {
    d: 'M9 18V5l10-2v13',
    solid: `${circ(6, 18, 3)}${circ(16, 16, 3)}`
  },
  'class.drawing': { d: 'M20 4 11 13M11 13c-3 0-4 2-4 4s-1 3-3 3c4 1 8 0 8-4a3 3 0 0 0-1-3z' },

  // Region stations (44 grid, the mockup's Tokaido tiles)
  'region.0': { vb: 44, d: 'M8 22 22 10l14 12zM12 22h20v12H12zM19 34v-8h6v8' },
  'region.1': { vb: 44, d: 'M22 8v28M10 10h24v10H10zM14 15h16' },
  'region.2': { vb: 44, d: 'M6 30Q22 8 38 30M6 30h32M12 30v6M32 30v6' },
  'region.3': { vb: 44, d: 'M8 12h28M11 18h22M14 12v24M30 12v24' },
  'region.4': { vb: 44, d: 'M6 18 22 8l16 10zM10 18h24v16H10zM14 18v8h6v-8M24 24h6' },
  'region.5': { vb: 44, d: 'M22 6 12 18h6L9 28h8L8 36h28l-9-8h8L26 18h6zM22 36v4' },
  'region.6': { vb: 44, d: 'M22 6v24M22 8 34 26H22M20 12 11 26h9M8 30h28l-4 6H12z' },
  'region.7': {
    vb: 44,
    d: 'M6 30a8 8 0 0 1 16 0M22 30a8 8 0 0 1 16 0M12 30a8 8 0 0 1 16 0M6 36a8 8 0 0 1 16 0M22 36a8 8 0 0 1 16 0'
  },
  'region.8': { vb: 44, d: 'M8 36h28M11 36V24h22v12M8 24l14-8 14 8M14 16l8-6 8 6' },
  'region.9': {
    vb: 44,
    d: 'M13 22a9 12 0 1 0 18 0 9 12 0 1 0-18 0zM13 19h18M13 25h18M22 6v4M22 34v4'
  },
  'region.10': {
    vb: 44,
    d: 'M8 28a6 6 0 0 1 4-10 8 8 0 0 1 15-3 7 7 0 0 1 9 11 5 5 0 0 1-3 5H11a4 4 0 0 1-3-3z'
  },
  'region.11': { vb: 44, d: 'M4 36 22 8l18 28zM14 22l4 4 4-4 4 4 4-4' },

  // Glyphs and sets
  'glyph.clock': { d: STOPWATCH },
  'glyph.hourglass': { d: HOUR },
  'glyph.flame': { d: FLAME, solid: EMBER },
  'glyph.sun': { d: SUN },
  'glyph.calendar': { d: CAL },
  'glyph.tree': { d: 'M12 3 6 11h3l-4 6h14l-4-6h3zM12 17v4' },
  'glyph.flag': { d: FLAG },
  'glyph.star': { d: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z' },
  'glyph.key': { d: `${circ(8, 12, 4)}M12 12h9M18 12v4M15 12v3` },
  'set.hours': { d: STOPWATCH },
  'set.water': { d: DROP },
  'set.flame': { d: FLAME, solid: EMBER },
  'set.days': { d: SUN },

  // Items and empty states
  'item.padlock': { d: LOCK },
  'item.chest': { d: CHEST, solid: rect(11, 12, 2, 3) },
  'item.backpack': { d: PACK },
  'item.compass': { d: `${circ(12, 12, 9)}M15 9l-2 5-5 1 2-5z` },
  'item.tent': { d: TENT },
  'item.book': { d: BOOK },
  'empty.map': { d: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14' },
  'empty.journal': { d: BOOK },
  'empty.signpost': { d: SIGN },
  'empty.fire': { d: FLAME },
  'empty.tent': { d: TENT },
  'empty.chest': { d: CHEST, solid: rect(11, 12, 2, 3) },
  'empty.hourglass': { d: HOUR },
  'empty.backpack': { d: PACK },

  // Travel
  'travel.walk': { d: `${circ(13, 5, 2)}M13 8l-2 5 3 3v5M11 13l-3 1M14 11l3 2M11 13l-2 7` },
  'travel.horse': { d: 'M4 20l2-8 5-4 4 1 3 4-3 1-2-1-2 3v4M15 9l1-4 2 2' },
  'travel.ship': { d: SAIL },
  'travel.train': {
    d: `${rect(6, 4, 12, 12)}M6 10h12M9 20l-2 2M15 20l2 2`,
    solid: `${circ(9, 13, 1)}${circ(15, 13, 1)}`
  },
  'travel.airship': { d: 'M3 11a9 5 0 1 0 18 0 9 5 0 1 0-18 0zM9 17h6v3H9zM17 8l3-3M7 8 4 5' },
  'travel.footsteps': {
    d: '',
    solid:
      'M8 4a2.3 3.6 0 1 0 .01 0zM9 12.5a2 2.5 0 1 0 .01 0zM16 11a2.3 3.6 0 1 0 .01 0zM17 19.5a2 2.5 0 1 0 .01 0z'
  },

  // Log, benchmarks, dialogs, modes, states
  'log.timer': { d: STOPWATCH },
  'log.manual': { d: PENCIL },
  'log.baseline': { d: 'M4 20h16M7 20V10M12 20V6M17 20v-7' },
  'log.import': { d: 'M12 4v11M7 11l5 5 5-5M5 20h14' },
  'benchmark.reached': { d: FLAG, solid: 'M6 5h12l-3 4 3 4H6z' },
  'benchmark.upcoming': { d: FLAG },
  'benchmark.past': { d: `${circ(12, 12, 8)}${CHECK}` },
  'dialog.prompt': {
    d: 'M4 5h16v11H11l-4 4v-4H4zM10 9.5a2 2 0 1 1 3 1.7c-.7.4-1 .8-1 1.5M12 14.8v.2'
  },
  'dialog.goal': { d: GOAL },
  'dialog.slept': { d: MOON },
  'dialog.saved': { d: `${circ(12, 12, 8)}${CHECK}` },
  'dialog.missing': { d: ALERT },
  'mode.stopwatch': { d: STOPWATCH },
  'mode.hourglass': { d: HOUR },
  'state.done': { d: `${circ(12, 12, 8)}${CHECK}` },
  'state.progress': { d: circ(12, 12, 8), solid: 'M12 4a8 8 0 0 1 0 16z' },
  'state.planned': { d: `${circ(12, 12, 8)}M12 7v5l3 2` },
  'state.notDone': { d: `${circ(12, 12, 8)}M9 9l6 6M15 9l-6 6` },

  // Chart swatch shapes
  'swatch.none': { d: `${circ(12, 12, 7)}M7 17 17 7` },
  'swatch.circle': { d: circ(12, 12, 7), solid: circ(12, 12, 5) },
  'swatch.square': { d: rect(5, 5, 14, 14), solid: rect(7, 7, 10, 10) },
  'swatch.triangle': { d: 'M12 4 20 19H4z', solid: 'M12 8l4.5 9h-9z' },
  'swatch.diamond': { d: 'M12 3l8 9-8 9-8-9z', solid: 'M12 7l4.5 5-4.5 5-4.5-5z' },
  'swatch.plus': { d: 'M12 4v16M4 12h16' },
  'swatch.star': { d: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z' },
  'swatch.cross': { d: 'M5 5l14 14M19 5 5 19' },
  'swatch.bars': { d: 'M7 20V9M12 20V4M17 20v-7' },

  // UI glyphs
  'ui.hand': {
    d: 'M8 12V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2 7-6 7-3 0-4-2-6-5l-1-3a1.5 1.5 0 0 1 3 0l1 2'
  },
  'ui.close': { d: CLOSE },
  'ui.plus': { d: 'M12 5v14M5 12h14' },
  'ui.play': { d: 'M8 5l11 7-11 7z', solid: 'M8 5l11 7-11 7z' },
  'ui.pause': {
    d: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z',
    solid: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'
  },
  'ui.stop': { d: 'M6 6h12v12H6z', solid: 'M6 6h12v12H6z' },
  'ui.check': { d: CHECK },
  'ui.pencil': { d: PENCIL },
  'ui.trash': { d: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6' },
  'ui.repeat': { d: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5' },
  'ui.padlock': { d: LOCK },
  'ui.alert': { d: ALERT },
  'ui.info': { d: `${circ(12, 12, 9)}M12 11v6M12 7.5v.5` },
  'ui.archive': { d: `${rect(3, 4, 18, 5)}M5 9v11h14V9M10 13h4` },
  'ui.zoomIn': { d: `${MAGN}M10 7v6M7 10h6` },
  'ui.zoomOut': { d: `${MAGN}M7 10h6` },
  'ui.party': { d: 'M4 20l4-12 8 8zM13 4l1 3M18 8l3-1M17 3v3M15 10l3-1' },
  'ui.dots': { d: '', solid: `${circ(6, 12, 1.8)}${circ(12, 12, 1.8)}${circ(18, 12, 1.8)}` },
  'ui.chevronL': { d: 'M15 5l-7 7 7 7' },
  'ui.chevronR': { d: 'M9 5l7 7-7 7' },
  'ui.chevronU': { d: 'M5 15l7-7 7 7' },
  'ui.chevronD': { d: 'M5 9l7 7 7-7' },
  'ui.led.ok': { d: circ(12, 12, 8), solid: circ(12, 12, 5) },
  'ui.led.mock': { d: circ(12, 12, 8), solid: 'M12 7a5 5 0 0 1 0 10z' },
  'ui.led.down': { d: `${circ(12, 12, 8)}M9 9l6 6M15 9l-6 6` }
}
