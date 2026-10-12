// Pure helpers of the Settings page.
import { SKIN_META, resolveSkin, type Skin } from '@shared/skins'
import { needsReadableHint } from '@renderer/skins'
import { grainFor } from '@renderer/skins/_kit/grain'
import { normalizeNumeric } from '@renderer/ui'

/** A whole number from `text` (full-width digits accepted) inside [min, max], else null. */
export function parseWhole(text: string, min: number, max: number): number | null {
  const s = normalizeNumeric(text)
  if (!/^\d{1,4}$/.test(s)) return null
  const n = Number(s)
  return n >= min && n <= max ? n : null
}

export const SCALE_PERCENTS = [80, 90, 100, 110, 125, 150, 175, 200] as const

/** The scale options, with the current value added when it is not a preset. */
export function scaleOptions(current: number): number[] {
  const pct = Math.round(current * 100)
  return [...new Set<number>([...SCALE_PERCENTS, pct])].sort((a, b) => a - b)
}

export type SteamDotState = 'ok' | 'mock' | 'down'

export function steamDotState(s: {
  kind: 'real' | 'mock' | 'offline'
  available: boolean
}): SteamDotState {
  if (!s.available || s.kind === 'offline') return 'down'
  return s.kind === 'mock' ? 'mock' : 'ok'
}

/** Which Steam Cloud banner to show: null when cloud is fine or unknown. */
export function cloudProblem(
  cloud: { account: boolean; app: boolean } | null
): 'account' | 'app' | null {
  if (!cloud) return null
  if (!cloud.account) return 'account'
  return cloud.app ? null : 'app'
}

/** The sections of the page, in order; the navigator and the page both read this list. */
export const SECTIONS = ['general', 'practice', 'data', 'steam', 'about'] as const
export type SectionId = (typeof SECTIONS)[number]

/** True when a pixel skin would draw its text smaller than the system and the UI scale ask (GRN-04). */
export function showReadableHint(
  skin: Skin,
  dpr: number,
  uiScale: number,
  built?: readonly Skin[]
): boolean {
  if (SKIN_META[resolveSkin(skin, built)].grain !== 'pixel') return false
  return needsReadableHint(grainFor({ dpr: dpr > 0 ? dpr : 1, uiScale }).fidelity)
}

/** The "more looks are coming" hint: only while a listed picker skin is not built yet. */
export function showSkinHint(listed: readonly string[], built: readonly string[]): boolean {
  return listed.some((s) => !built.includes(s))
}
