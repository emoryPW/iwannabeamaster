// Shared icon reference map (DS 6.2, Appendix B).
// Maps every IconName to its source kind and declared sizes.
// Pure data: no react, no node, no side effects.

import type { IconName, IconSize } from '@shared/iconNames'

export interface IconRef {
  kind: 'gi' | 'hand'
  /** game-icons.net ref (author/name), omitted for hand icons. */
  ref?: string
  sizes: readonly IconSize[]
}

export const ICON_REFS: Record<IconName, IconRef> = {
  // --- nav ---
  'nav.home': { kind: 'gi', ref: 'delapouite/house', sizes: [24, 20] },
  'nav.plan': { kind: 'hand', sizes: [24, 20] },
  'nav.masteries': { kind: 'gi', ref: 'delapouite/island', sizes: [24, 20] },
  'nav.achievements': { kind: 'gi', ref: 'lorc/trophy', sizes: [24, 20] },
  'nav.stats': { kind: 'gi', ref: 'delapouite/chart', sizes: [24, 20] },
  'nav.benchmarks': { kind: 'gi', ref: 'delapouite/flag-objective', sizes: [24, 20] },
  'nav.log': { kind: 'gi', ref: 'lorc/scroll-unfurled', sizes: [24, 20] },
  'nav.settings': { kind: 'gi', ref: 'lorc/cog', sizes: [24, 20] },

  // --- skill ---
  'skill.math': { kind: 'gi', ref: 'delapouite/abacus', sizes: [20] },
  'skill.code': { kind: 'gi', ref: 'delapouite/cpu', sizes: [20] },
  'skill.ml': { kind: 'gi', ref: 'lorc/brain', sizes: [20] },
  'skill.stack': { kind: 'gi', ref: 'delapouite/stack', sizes: [20] },
  'skill.data': { kind: 'gi', ref: 'delapouite/database', sizes: [20] },
  'skill.research': { kind: 'gi', ref: 'lord-berandas/microscope', sizes: [20] },

  // --- class ---
  'class.blank': { kind: 'gi', ref: 'lorc/sprout', sizes: [20] },
  'class.ai': { kind: 'gi', ref: 'lorc/brain', sizes: [20] },
  'class.software': { kind: 'gi', ref: 'delapouite/cpu', sizes: [20] },
  'class.language': { kind: 'gi', ref: 'lorc/conversation', sizes: [20] },
  'class.music': { kind: 'gi', ref: 'lorc/guitar', sizes: [20] },
  'class.drawing': { kind: 'gi', ref: 'delapouite/paint-brush', sizes: [20] },

  // --- region ---
  'region.0': { kind: 'gi', ref: 'delapouite/camping-tent', sizes: [32, 24] },
  'region.1': { kind: 'gi', ref: 'lorc/wooden-sign', sizes: [32, 24] },
  'region.2': { kind: 'gi', ref: 'delapouite/hut', sizes: [32, 24] },
  'region.3': { kind: 'gi', ref: 'lorc/anvil', sizes: [32, 24] },
  'region.4': { kind: 'gi', ref: 'delapouite/village', sizes: [32, 24] },
  'region.5': { kind: 'gi', ref: 'delapouite/fuji', sizes: [32, 24] },
  'region.6': { kind: 'gi', ref: 'delapouite/sailboat', sizes: [32, 24] },
  'region.7': { kind: 'gi', ref: 'lorc/pine-tree', sizes: [32, 24] },
  'region.8': { kind: 'gi', ref: 'delapouite/castle', sizes: [32, 24] },
  'region.9': { kind: 'gi', ref: 'delapouite/tower-bridge', sizes: [32, 24] },
  'region.10': { kind: 'gi', ref: 'delapouite/observatory', sizes: [32, 24] },
  'region.11': { kind: 'gi', ref: 'delapouite/watchtower', sizes: [32, 24] },

  // --- glyph ---
  'glyph.clock': { kind: 'gi', ref: 'lorc/stopwatch', sizes: [16, 32, 48] },
  'glyph.hourglass': { kind: 'gi', ref: 'lorc/hourglass', sizes: [16, 32, 48] },
  'glyph.flame': { kind: 'gi', ref: 'carl-olsen/flame', sizes: [16, 32, 48] },
  'glyph.sun': { kind: 'gi', ref: 'lorc/sun', sizes: [16, 32, 48] },
  'glyph.calendar': { kind: 'gi', ref: 'delapouite/calendar', sizes: [16, 32, 48] },
  'glyph.tree': { kind: 'gi', ref: 'delapouite/bonsai-tree', sizes: [16, 32, 48] },
  'glyph.flag': { kind: 'gi', ref: 'delapouite/flag-objective', sizes: [16, 32, 48] },
  'glyph.star': { kind: 'gi', ref: 'delapouite/star-medal', sizes: [16, 32, 48] },
  'glyph.key': { kind: 'gi', ref: 'lorc/key', sizes: [16, 32, 48] },

  // --- set ---
  'set.hours': { kind: 'gi', ref: 'lorc/stopwatch', sizes: [12] },
  'set.water': { kind: 'gi', ref: 'lorc/droplets', sizes: [12] },
  'set.flame': { kind: 'gi', ref: 'carl-olsen/flame', sizes: [12] },
  'set.days': { kind: 'gi', ref: 'lorc/sun', sizes: [12] },

  // --- item ---
  'item.padlock': { kind: 'gi', ref: 'lorc/padlock', sizes: [16, 32] },
  'item.chest': { kind: 'gi', ref: 'skoll/open-treasure-chest', sizes: [16, 32] },
  'item.backpack': { kind: 'gi', ref: 'delapouite/backpack', sizes: [16, 32] },
  'item.compass': { kind: 'gi', ref: 'lorc/compass', sizes: [16, 32] },
  'item.tent': { kind: 'gi', ref: 'delapouite/camping-tent', sizes: [16, 32] },
  'item.book': { kind: 'gi', ref: 'delapouite/spell-book', sizes: [16, 32] },

  // --- empty ---
  'empty.map': { kind: 'gi', ref: 'lorc/treasure-map', sizes: [32] },
  'empty.journal': { kind: 'gi', ref: 'lorc/book-cover', sizes: [32] },
  'empty.signpost': { kind: 'gi', ref: 'lorc/wooden-sign', sizes: [32] },
  'empty.fire': { kind: 'gi', ref: 'lorc/campfire-no-flame', sizes: [32] },
  'empty.tent': { kind: 'gi', ref: 'delapouite/camping-tent', sizes: [32] },
  'empty.chest': { kind: 'gi', ref: 'skoll/open-treasure-chest', sizes: [32] },
  'empty.hourglass': { kind: 'gi', ref: 'lorc/empty-hourglass', sizes: [32] },
  'empty.backpack': { kind: 'gi', ref: 'delapouite/backpack', sizes: [32] },

  // --- travel ---
  'travel.walk': { kind: 'hand', sizes: [20, 12] },
  'travel.horse': { kind: 'hand', sizes: [20, 12] },
  'travel.ship': { kind: 'hand', sizes: [20, 12] },
  'travel.train': { kind: 'hand', sizes: [20, 12] },
  'travel.airship': { kind: 'hand', sizes: [20, 12] },
  'travel.footsteps': { kind: 'hand', sizes: [20, 12] },

  // --- log ---
  'log.timer': { kind: 'gi', ref: 'lorc/stopwatch', sizes: [12] },
  'log.manual': { kind: 'gi', ref: 'delapouite/scroll-quill', sizes: [12] },
  'log.baseline': { kind: 'gi', ref: 'delapouite/backpack', sizes: [12] },
  'log.import': { kind: 'gi', ref: 'lorc/scroll-unfurled', sizes: [12] },

  // --- benchmark (hand) ---
  'benchmark.reached': { kind: 'hand', sizes: [32] },
  'benchmark.upcoming': { kind: 'hand', sizes: [32] },
  'benchmark.past': { kind: 'hand', sizes: [32] },

  // --- dialog (hand) ---
  'dialog.prompt': { kind: 'hand', sizes: [12] },
  'dialog.goal': { kind: 'hand', sizes: [12] },
  'dialog.slept': { kind: 'hand', sizes: [12] },
  'dialog.saved': { kind: 'hand', sizes: [12] },
  'dialog.missing': { kind: 'hand', sizes: [12] },

  // --- mode (hand) ---
  'mode.stopwatch': { kind: 'hand', sizes: [12] },
  'mode.hourglass': { kind: 'hand', sizes: [12] },

  // --- state (hand) ---
  'state.done': { kind: 'hand', sizes: [12] },
  'state.progress': { kind: 'hand', sizes: [12] },
  'state.planned': { kind: 'hand', sizes: [12] },
  'state.notDone': { kind: 'hand', sizes: [12] },

  // --- swatch (hand) ---
  'swatch.none': { kind: 'hand', sizes: [8] },
  'swatch.circle': { kind: 'hand', sizes: [8] },
  'swatch.square': { kind: 'hand', sizes: [8] },
  'swatch.triangle': { kind: 'hand', sizes: [8] },
  'swatch.diamond': { kind: 'hand', sizes: [8] },
  'swatch.plus': { kind: 'hand', sizes: [8] },
  'swatch.star': { kind: 'hand', sizes: [8] },
  'swatch.cross': { kind: 'hand', sizes: [8] },
  'swatch.bars': { kind: 'hand', sizes: [8] },

  // --- ui (hand) ---
  'ui.hand': { kind: 'hand', sizes: [12] },
  'ui.close': { kind: 'hand', sizes: [12] },
  'ui.plus': { kind: 'hand', sizes: [12] },
  'ui.play': { kind: 'hand', sizes: [12] },
  'ui.pause': { kind: 'hand', sizes: [12] },
  'ui.stop': { kind: 'hand', sizes: [12] },
  'ui.check': { kind: 'hand', sizes: [12] },
  'ui.pencil': { kind: 'hand', sizes: [12] },
  'ui.trash': { kind: 'hand', sizes: [12] },
  'ui.repeat': { kind: 'hand', sizes: [12] },
  'ui.padlock': { kind: 'hand', sizes: [12] },
  'ui.alert': { kind: 'hand', sizes: [12] },
  'ui.info': { kind: 'hand', sizes: [12] },
  'ui.archive': { kind: 'hand', sizes: [12] },
  'ui.zoomIn': { kind: 'hand', sizes: [12] },
  'ui.zoomOut': { kind: 'hand', sizes: [12] },
  'ui.party': { kind: 'hand', sizes: [12] },
  'ui.dots': { kind: 'hand', sizes: [12] },
  'ui.chevronL': { kind: 'hand', sizes: [12] },
  'ui.chevronR': { kind: 'hand', sizes: [12] },
  'ui.chevronU': { kind: 'hand', sizes: [12] },
  'ui.chevronD': { kind: 'hand', sizes: [12] },
  'ui.led.ok': { kind: 'hand', sizes: [6] },
  'ui.led.mock': { kind: 'hand', sizes: [6] },
  'ui.led.down': { kind: 'hand', sizes: [6] }
}

/**
 * Hand-drawn `name@size` keys of generated (`gi`) icons: the sizes the generator
 * skips (R3d draws them). Single renderer-side list; a parity test pins it to
 * `HAND_OVERRIDES` of `scripts/lib/pixel-icon-plan.mjs`.
 */
export const HAND_OVERRIDES: readonly string[] = [
  'glyph.clock@16',
  'glyph.hourglass@16',
  'glyph.calendar@16',
  'glyph.tree@16',
  'glyph.flag@16',
  'glyph.star@16',
  'glyph.key@16',
  'glyph.flame@16',
  'glyph.sun@16',
  'set.hours@12',
  'set.water@12',
  'set.flame@12',
  'set.days@12',
  'log.timer@12',
  'log.manual@12',
  'log.baseline@12',
  'log.import@12',
  'item.chest@16',
  'item.backpack@16',
  'item.compass@16',
  'item.tent@16',
  'item.book@16',
  'empty.fire@32',
  'nav.benchmarks@24',
  'nav.benchmarks@20'
]

const OVERRIDE_SET: ReadonlySet<string> = new Set(HAND_OVERRIDES)

/** True when `name@size` has no generated art and needs a hand grid. */
export function isHandKey(name: IconName, size: IconSize): boolean {
  return ICON_REFS[name].kind === 'hand' || OVERRIDE_SET.has(`${name}@${String(size)}`)
}

/** Names hand-drawn at every declared size (whole-name hand entries). */
export function wholeHandNames(): IconName[] {
  return (Object.keys(ICON_REFS) as IconName[]).filter((n) =>
    ICON_REFS[n].sizes.every((s) => isHandKey(n, s))
  )
}

/** Every `name@size` key that must be backed by a hand grid (hand names plus overrides). */
export function handKeys(): string[] {
  const keys: string[] = []
  for (const name of Object.keys(ICON_REFS) as IconName[]) {
    for (const size of ICON_REFS[name].sizes) {
      if (isHandKey(name, size)) keys.push(`${name}@${String(size)}`)
    }
  }
  return keys
}

/** A tone matrix: 0 transparent, 1 outline, 2 highlight, 3 base, 4 shade. */
export type ToneMatrix = readonly (readonly number[])[]

export interface ToneRuns {
  outline: string
  hi: string
  base: string
  shade: string
}

const TONE_KEYS = ['outline', 'hi', 'base', 'shade'] as const

/** Convert a tone matrix to horizontal path runs per tone (same output as the generator). */
export function toPaths(matrix: ToneMatrix): ToneRuns {
  const out: ToneRuns = { outline: '', hi: '', base: '', shade: '' }
  TONE_KEYS.forEach((key, i) => {
    const tone = i + 1
    let d = ''
    matrix.forEach((row, y) => {
      let x = 0
      while (x < row.length) {
        if (row[x] === tone) {
          let x2 = x
          while (x2 < row.length && row[x2] === tone) x2++
          d += `M${String(x)} ${String(y)}h${String(x2 - x)}v1h-${String(x2 - x)}z`
          x = x2
        } else x++
      }
    })
    out[key] = d
  })
  return out
}
