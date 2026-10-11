// Pixel Quest graph metrics (scr/mastery 5, R3f): drawing units are art px, zoom is integer steps.
import { roomSide } from '@core/views/questLists'
import type { TreeMetrics } from '../../../visuals/graphModel'

/** Latin 1 label unit = 3 art px, CJK 2 units; a label is 21 units = 63 art px (64 with the gap). */
export const PIXEL_GRAPH_METRICS: TreeMetrics = {
  row: 30,
  col: 104,
  radius: 14,
  font: 6,
  labelUnits: 21,
  unitPx: 3,
  badgeChar: 4,
  badgeFont: 6,
  zoom: 'steps',
  /** Fallback only: TreeGraph derives the unit from `--ui-scale` (2 CSS px per art px at scale 1). */
  unit: 2,
  margin: 4,
  badgeH: 12,
  /** Half the room side of `roomSide`; credited minutes in, art px out. */
  radiusOf: (creditedMin) => roomSide(creditedMin * 60) / 2
}
