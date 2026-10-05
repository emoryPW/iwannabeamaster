// Pure builders and layouts (no React), loadable from node scripts.
export { PAPER_PALETTE, INK_PALETTE, readPalette, type Palette } from './palette'
export { buildMedal, GLYPHS, type MedalSpec } from './medal'
export { buildSigil, SIGIL_COUNT } from './sigil'
export { buildFlame, flameLevel } from './flame'
export { buildBonsai, layoutBonsai, type BonsaiInput, type BonsaiLayout } from './bonsai'
export { layoutTree, type TreeLayout, type TreeNodeIn } from './treeLayout'
export { drawMosaic, mosaicSize, mosaicTotals, type MosaicData } from './mosaic'
