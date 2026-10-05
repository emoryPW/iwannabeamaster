// The 12 ranks of PLAN 2.7. Rank index = sigil index; thresholds are rolled hours (prior experience included).
export interface Rank {
  index: number
  minHours: number
  sigil: number
  name: { en: string; 'zh-CN': string }
}

const R = (index: number, minHours: number, en: string, zh: string): Rank => ({
  index,
  minHours,
  sigil: index,
  name: { en, 'zh-CN': zh }
})

export const RANKS: readonly Rank[] = [
  R(0, 0, 'Newcomer', '初出茅庐'),
  R(1, 10, 'Explorer', '初窥门径'),
  R(2, 50, 'Learner', '渐入佳境'),
  R(3, 100, 'Apprentice', '小有所成'),
  R(4, 250, 'Practitioner', '登堂入室'),
  R(5, 500, 'Journeyman', '驾轻就熟'),
  R(6, 1000, 'Adept', '得心应手'),
  R(7, 2500, 'Specialist', '融会贯通'),
  R(8, 5000, 'Expert', '炉火纯青'),
  R(9, 7500, 'Virtuoso', '登峰造极'),
  R(10, 9000, 'Luminary', '出神入化'),
  R(11, 10000, 'Master', '大师')
]

/** Rank index for rolled seconds. */
export function rankIndexForSec(sec: number): number {
  let idx = 0
  for (const r of RANKS) if (sec >= r.minHours * 3600) idx = r.index
  return idx
}
