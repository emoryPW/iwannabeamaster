// Icon plan for gen-pixel-icons.mjs (Appendix B of IMPLEMENTATION.md).
// Each entry: { name, ref, sizes, bold, alternates?, family }.
// Only `gi` entries (kind !== 'hand') are rasterised by the generator, and only at the
// sizes not listed in HAND_OVERRIDES (a `name@size` hand entry drawn by R3d).

/** @typedef {{ name: string, ref: string, sizes: number[], bold: number, alternates?: Array<{ ref: string, bold: number }>, family: string }} PlanEntry */

/** @type {PlanEntry[]} */
export const PLAN = [
  // --- nav (24, 20) ---
  { name: 'nav.home', ref: 'delapouite/house', sizes: [24, 20], bold: 0, family: 'nav' },
  // nav.plan is hand-drawn (calendar) - not in this plan
  {
    name: 'nav.masteries',
    ref: 'delapouite/island',
    sizes: [24, 20],
    bold: 14,
    family: 'nav'
  },
  { name: 'nav.achievements', ref: 'lorc/trophy', sizes: [24, 20], bold: 0, family: 'nav' },
  { name: 'nav.stats', ref: 'delapouite/chart', sizes: [24, 20], bold: 14, family: 'nav' },
  {
    name: 'nav.benchmarks',
    ref: 'delapouite/flag-objective',
    sizes: [24, 20],
    bold: 14,
    family: 'nav'
  },
  { name: 'nav.log', ref: 'lorc/scroll-unfurled', sizes: [24, 20], bold: 0, family: 'nav' },
  { name: 'nav.settings', ref: 'lorc/cog', sizes: [24, 20], bold: 0, family: 'nav' },

  // --- skill (20) ---
  { name: 'skill.math', ref: 'delapouite/abacus', sizes: [20], bold: 0, family: 'nav' },
  { name: 'skill.code', ref: 'delapouite/cpu', sizes: [20], bold: 0, family: 'nav' },
  { name: 'skill.ml', ref: 'lorc/brain', sizes: [20], bold: 14, family: 'nav' },
  { name: 'skill.stack', ref: 'delapouite/stack', sizes: [20], bold: 0, family: 'nav' },
  { name: 'skill.data', ref: 'delapouite/database', sizes: [20], bold: 0, family: 'nav' },
  {
    name: 'skill.research',
    ref: 'lord-berandas/microscope',
    sizes: [20],
    bold: 0,
    family: 'nav'
  },

  // --- class (20) ---
  { name: 'class.blank', ref: 'lorc/sprout', sizes: [20], bold: 0, family: 'nav' },
  { name: 'class.ai', ref: 'lorc/brain', sizes: [20], bold: 0, family: 'nav' },
  { name: 'class.software', ref: 'delapouite/cpu', sizes: [20], bold: 0, family: 'nav' },
  { name: 'class.language', ref: 'lorc/conversation', sizes: [20], bold: 0, family: 'nav' },
  { name: 'class.music', ref: 'lorc/guitar', sizes: [20], bold: 0, family: 'nav' },
  { name: 'class.drawing', ref: 'delapouite/paint-brush', sizes: [20], bold: 0, family: 'nav' },

  // --- region (32, 24) ---
  {
    name: 'region.0',
    ref: 'delapouite/camping-tent',
    sizes: [32, 24],
    bold: 0,
    family: 'regions'
  },
  { name: 'region.1', ref: 'lorc/wooden-sign', sizes: [32, 24], bold: 0, family: 'regions' },
  {
    name: 'region.2',
    ref: 'delapouite/hut',
    sizes: [32, 24],
    bold: 14,
    alternates: [{ ref: 'delapouite/huts-village', bold: 0 }],
    family: 'regions'
  },
  { name: 'region.3', ref: 'lorc/anvil', sizes: [32, 24], bold: 0, family: 'regions' },
  { name: 'region.4', ref: 'delapouite/village', sizes: [32, 24], bold: 0, family: 'regions' },
  { name: 'region.5', ref: 'delapouite/fuji', sizes: [32, 24], bold: 0, family: 'regions' },
  { name: 'region.6', ref: 'delapouite/sailboat', sizes: [32, 24], bold: 0, family: 'regions' },
  { name: 'region.7', ref: 'lorc/pine-tree', sizes: [32, 24], bold: 0, family: 'regions' },
  { name: 'region.8', ref: 'delapouite/castle', sizes: [32, 24], bold: 0, family: 'regions' },
  {
    name: 'region.9',
    ref: 'delapouite/tower-bridge',
    sizes: [32, 24],
    bold: 0,
    family: 'regions'
  },
  {
    name: 'region.10',
    ref: 'delapouite/observatory',
    sizes: [32, 24],
    bold: 0,
    family: 'regions'
  },
  {
    name: 'region.11',
    ref: 'delapouite/watchtower',
    sizes: [32, 24],
    bold: 0,
    family: 'regions'
  },

  // --- glyph (16, 32, 48) ---
  { name: 'glyph.clock', ref: 'lorc/stopwatch', sizes: [16, 32, 48], bold: 0, family: 'glyphs' },
  {
    name: 'glyph.hourglass',
    ref: 'lorc/hourglass',
    sizes: [16, 32, 48],
    bold: 0,
    family: 'glyphs'
  },
  {
    name: 'glyph.flame',
    ref: 'carl-olsen/flame',
    sizes: [16, 32, 48],
    bold: 0,
    family: 'glyphs'
  },
  {
    name: 'glyph.sun',
    ref: 'lorc/sun',
    sizes: [16, 32, 48],
    bold: 0,
    family: 'glyphs'
  },
  {
    name: 'glyph.calendar',
    ref: 'delapouite/calendar',
    sizes: [16, 32, 48],
    bold: 0,
    family: 'glyphs'
  },
  {
    name: 'glyph.tree',
    ref: 'delapouite/bonsai-tree',
    sizes: [16, 32, 48],
    bold: 0,
    family: 'glyphs'
  },
  {
    name: 'glyph.flag',
    ref: 'delapouite/flag-objective',
    sizes: [16, 32, 48],
    bold: 14,
    family: 'glyphs'
  },
  {
    name: 'glyph.star',
    ref: 'delapouite/star-medal',
    sizes: [16, 32, 48],
    bold: 0,
    family: 'glyphs'
  },
  { name: 'glyph.key', ref: 'lorc/key', sizes: [16, 32, 48], bold: 0, family: 'glyphs' },

  // --- set (12) ---
  { name: 'set.hours', ref: 'lorc/stopwatch', sizes: [12], bold: 0, family: 'glyphs' },
  { name: 'set.water', ref: 'lorc/droplets', sizes: [12], bold: 0, family: 'glyphs' },
  { name: 'set.flame', ref: 'carl-olsen/flame', sizes: [12], bold: 0, family: 'glyphs' },
  { name: 'set.days', ref: 'lorc/sun', sizes: [12], bold: 0, family: 'glyphs' },

  // --- item (16, 32) ---
  { name: 'item.padlock', ref: 'lorc/padlock', sizes: [16, 32], bold: 0, family: 'items' },
  {
    name: 'item.chest',
    ref: 'skoll/open-treasure-chest',
    sizes: [16, 32],
    bold: 0,
    family: 'items'
  },
  { name: 'item.backpack', ref: 'delapouite/backpack', sizes: [16, 32], bold: 0, family: 'items' },
  { name: 'item.compass', ref: 'lorc/compass', sizes: [16, 32], bold: 0, family: 'items' },
  {
    name: 'item.tent',
    ref: 'delapouite/camping-tent',
    sizes: [16, 32],
    bold: 0,
    family: 'items'
  },
  { name: 'item.book', ref: 'delapouite/spell-book', sizes: [16, 32], bold: 0, family: 'items' },

  // --- empty (32) ---
  { name: 'empty.map', ref: 'lorc/treasure-map', sizes: [32], bold: 0, family: 'items' },
  { name: 'empty.journal', ref: 'lorc/book-cover', sizes: [32], bold: 0, family: 'items' },
  { name: 'empty.signpost', ref: 'lorc/wooden-sign', sizes: [32], bold: 0, family: 'items' },
  { name: 'empty.fire', ref: 'lorc/campfire-no-flame', sizes: [32], bold: 0, family: 'items' },
  { name: 'empty.tent', ref: 'delapouite/camping-tent', sizes: [32], bold: 0, family: 'items' },
  {
    name: 'empty.chest',
    ref: 'skoll/open-treasure-chest',
    sizes: [32],
    bold: 0,
    family: 'items'
  },
  {
    name: 'empty.hourglass',
    ref: 'lorc/empty-hourglass',
    sizes: [32],
    bold: 0,
    family: 'items'
  },
  { name: 'empty.backpack', ref: 'delapouite/backpack', sizes: [32], bold: 0, family: 'items' },

  // travel.* are hand matrices (R3d): gi sources fail the 12 px look (see NOTES.md)

  // --- log (12) ---
  { name: 'log.timer', ref: 'lorc/stopwatch', sizes: [12], bold: 0, family: 'misc' },
  { name: 'log.manual', ref: 'delapouite/scroll-quill', sizes: [12], bold: 0, family: 'misc' },
  { name: 'log.baseline', ref: 'delapouite/backpack', sizes: [12], bold: 0, family: 'misc' },
  { name: 'log.import', ref: 'lorc/scroll-unfurled', sizes: [12], bold: 0, family: 'misc' }
]

/**
 * Per-size hand overrides (`name@size`). The icon stays in PLAN with its full declared
 * `sizes` (K/icons.ts ICON_REFS mirrors them), the generator skips these sizes, and the
 * icon resolver takes the grid from `P/sprites/icons.*.ts` (R3d draws them). Until R3d
 * lands, `iconRuns` falls back to the nearest generated size. Rationale per entry: NOTES.md.
 */
export const HAND_OVERRIDES = [
  // 16 px glyphs that read as blobs or lose their meaning
  'glyph.clock@16',
  'glyph.hourglass@16',
  'glyph.calendar@16',
  'glyph.tree@16',
  'glyph.flag@16',
  'glyph.star@16',
  'glyph.key@16',
  'glyph.flame@16',
  'glyph.sun@16',
  // 12 px set and log icons (5 to 8 px blobs from the sources)
  'set.hours@12',
  'set.water@12',
  'set.flame@12',
  'set.days@12',
  'log.timer@12',
  'log.manual@12',
  'log.baseline@12',
  'log.import@12',
  // 16 px items (the 32 px art stays generated)
  'item.chest@16',
  'item.backpack@16',
  'item.compass@16',
  'item.tent@16',
  'item.book@16',
  // a log pile with clear logs (the source renders as a thin smear)
  'empty.fire@32',
  // a thin stick figure at both sizes
  'nav.benchmarks@24',
  'nav.benchmarks@20'
]

/** Sizes of a plan entry that the generator rasterises (declared sizes minus hand overrides). */
export function generatedSizes(entry) {
  return entry.sizes.filter((s) => !HAND_OVERRIDES.includes(`${entry.name}@${s}`))
}

// The hand-drawn icon names - these are not rasterised by the generator
export const HAND_NAMES = [
  'nav.plan',
  'travel.walk',
  'travel.horse',
  'travel.ship',
  'travel.train',
  'travel.airship',
  'travel.footsteps',
  'benchmark.reached',
  'benchmark.upcoming',
  'benchmark.past',
  'dialog.prompt',
  'dialog.goal',
  'dialog.slept',
  'dialog.saved',
  'dialog.missing',
  'mode.stopwatch',
  'mode.hourglass',
  'state.done',
  'state.progress',
  'state.planned',
  'state.notDone',
  'swatch.none',
  'swatch.circle',
  'swatch.square',
  'swatch.triangle',
  'swatch.diamond',
  'swatch.plus',
  'swatch.star',
  'swatch.cross',
  'swatch.bars',
  'ui.hand',
  'ui.close',
  'ui.plus',
  'ui.play',
  'ui.pause',
  'ui.stop',
  'ui.check',
  'ui.pencil',
  'ui.trash',
  'ui.repeat',
  'ui.padlock',
  'ui.alert',
  'ui.info',
  'ui.archive',
  'ui.zoomIn',
  'ui.zoomOut',
  'ui.party',
  'ui.dots',
  'ui.chevronL',
  'ui.chevronR',
  'ui.chevronU',
  'ui.chevronD',
  'ui.led.ok',
  'ui.led.mock',
  'ui.led.down'
]

/** Unique SVG refs needed (for vendoring). */
export function uniqueRefs() {
  const refs = new Set()
  for (const e of PLAN) {
    refs.add(e.ref)
    if (e.alternates) for (const a of e.alternates) refs.add(a.ref)
  }
  return [...refs].sort()
}

/** Unique authors whose icons ship. */
export function shippingAuthors() {
  const authors = new Set()
  for (const e of PLAN) {
    authors.add(e.ref.split('/')[0])
    if (e.alternates) for (const a of e.alternates) authors.add(a.ref.split('/')[0])
  }
  return [...authors].sort()
}
