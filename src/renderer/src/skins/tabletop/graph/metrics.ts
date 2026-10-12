// Tabletop graph metrics: smooth units (1 drawing unit = 1 CSS px at zoom 1), small stone rooms joined by corridors.
// The layout reads `row`, `col`, `radius`; a room is 2 r wide, so its largest radius stays under half a row.
import type { TreeMetrics } from '../../../visuals/graphModel'

export const ROOM_MIN = 11
export const ROOM_MAX = 17

/** Room half-side from credited minutes: 11 at no time, 1.4 per whole square root of an hour, 17 at most. */
export const roomRadius = (creditedMin: number): number => {
  const hours = Math.max(0, Number.isFinite(creditedMin) ? creditedMin : 0) / 60
  return Math.min(ROOM_MAX, ROOM_MIN + Math.round(1.4 * Math.sqrt(hours)))
}

export const TABLETOP_GRAPH_METRICS: TreeMetrics = {
  row: 42,
  col: 260,
  radius: 14,
  font: 18,
  labelUnits: 20,
  // Alegreya Latin averages about 0.5 em and CJK is 2 units (1 em): 11 px per unit at 18 px leaves room.
  unitPx: 11,
  badgeChar: 10,
  badgeFont: 14,
  zoom: 'smooth',
  unit: 1,
  margin: 20,
  badgeH: 22,
  radiusOf: roomRadius
}
