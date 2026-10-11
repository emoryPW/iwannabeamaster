// Practice-badge materials: the material of a badge is set by how many times that badge has been earned.
// Pure and nameless: material and badge names are i18n keys (namespace `materials`).

export const BADGE_IDS = [
  'practice-day',
  'long-day',
  'focus',
  'plan-day',
  'benchmark',
  'cleared'
] as const
export type BadgeId = (typeof BADGE_IDS)[number]

export const MATERIAL_IDS = [
  'silver',
  'gold',
  'diamond',
  'obsidian',
  'crystal',
  'starlight',
  'master',
  'grandmaster',
  'legend',
  'myth',
  'eternal'
] as const
export type MaterialId = (typeof MATERIAL_IDS)[number]

/** Times a badge must have been earned to reach each material, in the order of MATERIAL_IDS. */
export const MATERIAL_THRESHOLDS: readonly number[] = [
  1, 5, 10, 20, 50, 100, 200, 500, 1000, 5000, 10000
]

export interface MaterialTier {
  /** Index into MATERIAL_IDS, -1 below the first threshold. */
  index: number
  material: MaterialId | null
  /** The next material, null at the top. */
  next: MaterialId | null
  /** Count needed for the next material, null at the top. */
  nextAt: number | null
  /** Earns still needed for the next material, 0 at the top. */
  remaining: number
  /** 0..1 between this threshold and the next; 1 at the top. */
  progress: number
  /** Count is above the top threshold. */
  over: boolean
}

const TOP = MATERIAL_THRESHOLDS.length - 1

export function tierOf(count: number): MaterialTier {
  const c = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  let index = -1
  for (let i = 0; i <= TOP; i++) if (c >= (MATERIAL_THRESHOLDS[i] ?? Infinity)) index = i
  const material = index < 0 ? null : (MATERIAL_IDS[index] ?? null)
  if (index >= TOP) {
    return { index, material, next: null, nextAt: null, remaining: 0, progress: 1, over: c > 10000 }
  }
  const nextAt = MATERIAL_THRESHOLDS[index + 1] ?? 1
  const from = index < 0 ? 0 : (MATERIAL_THRESHOLDS[index] ?? 0)
  return {
    index,
    material,
    next: MATERIAL_IDS[index + 1] ?? null,
    nextAt,
    remaining: nextAt - c,
    progress: (c - from) / (nextAt - from),
    over: false
  }
}
