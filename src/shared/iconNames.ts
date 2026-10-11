// Semantic icon names (Appendix B of IMPLEMENTATION.md). Pure data, no dependencies.

export const ICON_NAMES = [
  // Navigation (8)
  'nav.home',
  'nav.plan',
  'nav.masteries',
  'nav.achievements',
  'nav.stats',
  'nav.benchmarks',
  'nav.log',
  'nav.settings',

  // Skill icons (6)
  'skill.math',
  'skill.code',
  'skill.ml',
  'skill.stack',
  'skill.data',
  'skill.research',

  // Class icons (6)
  'class.blank',
  'class.ai',
  'class.software',
  'class.language',
  'class.music',
  'class.drawing',

  // Region icons (12)
  'region.0',
  'region.1',
  'region.2',
  'region.3',
  'region.4',
  'region.5',
  'region.6',
  'region.7',
  'region.8',
  'region.9',
  'region.10',
  'region.11',

  // Glyph icons (9)
  'glyph.clock',
  'glyph.hourglass',
  'glyph.flame',
  'glyph.sun',
  'glyph.calendar',
  'glyph.tree',
  'glyph.flag',
  'glyph.star',
  'glyph.key',

  // Set icons (4)
  'set.hours',
  'set.water',
  'set.flame',
  'set.days',

  // Item icons (6)
  'item.padlock',
  'item.chest',
  'item.backpack',
  'item.compass',
  'item.tent',
  'item.book',

  // Empty-state icons (8)
  'empty.map',
  'empty.journal',
  'empty.signpost',
  'empty.fire',
  'empty.tent',
  'empty.chest',
  'empty.hourglass',
  'empty.backpack',

  // Travel icons (6)
  'travel.walk',
  'travel.horse',
  'travel.ship',
  'travel.train',
  'travel.airship',
  'travel.footsteps',

  // Log icons (4)
  'log.timer',
  'log.manual',
  'log.baseline',
  'log.import',

  // Benchmark icons (3)
  'benchmark.reached',
  'benchmark.upcoming',
  'benchmark.past',

  // Dialog icons (5)
  'dialog.prompt',
  'dialog.goal',
  'dialog.slept',
  'dialog.saved',
  'dialog.missing',

  // Mode icons (2)
  'mode.stopwatch',
  'mode.hourglass',

  // State icons (4)
  'state.done',
  'state.progress',
  'state.planned',
  'state.notDone',

  // Swatch shapes (9)
  'swatch.none',
  'swatch.circle',
  'swatch.square',
  'swatch.triangle',
  'swatch.diamond',
  'swatch.plus',
  'swatch.star',
  'swatch.cross',
  'swatch.bars',

  // UI glyphs (25)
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
] as const

export type IconName = (typeof ICON_NAMES)[number]
export type IconSize = 6 | 8 | 12 | 16 | 20 | 24 | 32 | 48
