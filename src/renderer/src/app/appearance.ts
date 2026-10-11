import { resolveLanguage } from '@shared/i18n/resolveLanguage'
import { isSkin, resolveSkin, SKIN_META, type Skin } from '@shared/skins'
import type { Lang } from '@shared/types'
import { grainFor, tierFor } from '@renderer/skins/_kit/grain'
import { parseHash } from './router'

export interface Appearance {
  lang: Lang
  theme: 'system' | 'light' | 'dark'
  reduceMotion: 'system' | 'on' | 'off'
  /** 0.8 - 2.0 */
  uiScale: number
  /** The resolved skin id; behaviour added in R1e. */
  skin?: Skin
  /** Readable text mode; behaviour added in R1e. */
  readableText?: boolean
  /** Flashy outlines (html[data-flashy]). */
  flashyOutline?: boolean
  /** Force a grain tier (1-4) from the hash (dev/demo only). */
  grainOverride?: number
}

interface AppearanceFromHashOptions {
  /** When true, honour skin, readable and grain hash params (dev and demo only). */
  dev?: boolean
}

/** PLAN 4.7: the hash query may carry `lang=en|zh-CN` and `theme=light|dark` (used by shots and demos). */
export function appearanceFromHash(
  hash: string,
  systemLocale: string | undefined,
  options: AppearanceFromHashOptions = {}
): Appearance {
  const { query } = parseHash(hash)
  const theme = query.theme === 'light' || query.theme === 'dark' ? query.theme : 'system'
  const lang = resolveLanguage(query.lang ?? 'auto', null, systemLocale)
  const result: Appearance = { lang, theme, reduceMotion: 'system', uiScale: 1 }

  if (options.dev) {
    if (isSkin(query.skin)) result.skin = resolveSkin(query.skin)
    if (query.readable === '1') result.readableText = true
    if (query.flashy === '1') result.flashyOutline = true
    const grain = Number(query.grain)
    if (grain >= 1 && grain <= 3 && Number.isInteger(grain)) result.grainOverride = grain
  }
  return result
}

/**
 * Write the appearance to the document element (CSS reads these attributes).
 * Returns a cleanup function that removes every listener.
 */
export function applyAppearance(root: HTMLElement, a: Appearance): () => void {
  // Language
  root.lang = a.lang

  // Theme
  if (a.theme === 'system') delete root.dataset.theme
  else root.dataset.theme = a.theme

  // Reduce motion
  if (a.reduceMotion === 'system') delete root.dataset.reduceMotion
  else root.dataset.reduceMotion = a.reduceMotion

  // Skin
  const resolved = a.skin != null ? resolveSkin(a.skin) : undefined
  if (resolved != null) root.dataset.skin = resolved
  else delete root.dataset.skin

  // Readable text
  if (a.readableText) root.dataset.readable = ''
  else delete root.dataset.readable

  // Flashy outlines
  if (a.flashyOutline) root.dataset.flashy = ''
  else delete root.dataset.flashy

  // UI scale: pixel skins use the grain engine, others clamp
  const isPixel = resolved != null && SKIN_META[resolved].grain === 'pixel'

  /** Current integer pixel tier, shared by writeScale and writeTier. */
  const currentM = (): number => {
    if (!isPixel) return 1
    const dpr = window.devicePixelRatio || 1
    if (a.grainOverride != null) return Math.max(1, Math.min(3, a.grainOverride))
    return grainFor({ dpr, uiScale: a.uiScale }).m
  }

  /** The DPR `--ui-scale` was last written for; a differing live value means a change event was missed. */
  let scaleDpr = window.devicePixelRatio || 1

  const writeScale = (): void => {
    if (isPixel) {
      const dpr = window.devicePixelRatio || 1
      scaleDpr = dpr
      const m = currentM()
      root.style.setProperty('--ui-scale', String(m / dpr))
    } else {
      const clamped = Math.min(2, Math.max(0.8, a.uiScale))
      root.style.setProperty('--ui-scale', String(clamped))
    }
  }

  const writeTextScale = (): void => {
    if (a.readableText) {
      root.style.setProperty('--text-scale', String(Math.min(2, Math.max(0.8, a.uiScale))))
    } else {
      root.style.removeProperty('--text-scale')
    }
  }

  const writeTier = (): void => {
    if (!isPixel) {
      delete root.dataset.tier
      delete root.dataset.short
      return
    }
    const dpr = window.devicePixelRatio || 1
    const m = currentM()
    // Art-pixel dimensions: innerWidth * R / (2 * m)
    const artW = (root.clientWidth * dpr) / (2 * m)
    const artH = (root.clientHeight * dpr) / (2 * m)
    const { tier, short } = tierFor(artW, artH)
    root.dataset.tier = tier
    if (short) root.dataset.short = ''
    else delete root.dataset.short
  }

  writeScale()
  writeTextScale()
  writeTier()

  // Visibility: data-hidden pauses animations (rule 6 of IMPLEMENTATION)
  const onVisibility = (): void => {
    if (document.hidden) root.dataset.hidden = ''
    else delete root.dataset.hidden
  }
  onVisibility()
  document.addEventListener('visibilitychange', onVisibility)

  // matchMedia for DPR changes (moving to another monitor).
  // Re-armed on each change so the query always matches the current DPR.
  let currentDprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`)
  const onDprChange = (): void => {
    // Remove listener from the stale query
    currentDprQuery.removeEventListener('change', onDprChange)
    // Rebuild query with the new DPR
    currentDprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`)
    currentDprQuery.addEventListener('change', onDprChange)
    writeScale()
    writeTextScale()
    writeTier()
  }
  currentDprQuery.addEventListener('change', onDprChange)

  // A size change re-reads the live DPR: the media change event can be missed (an emulated or transient
  // DPR), which left --ui-scale and the tier on the old grain. A moved DPR takes the same path as the event.
  const onResize = (): void => {
    if ((window.devicePixelRatio || 1) !== scaleDpr) onDprChange()
    else writeTier()
  }
  let resizeObserver: ResizeObserver | undefined
  if (isPixel) {
    resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(root)
    window.addEventListener('resize', onResize)
  }

  // Cleanup: remove every listener
  return () => {
    document.removeEventListener('visibilitychange', onVisibility)
    resizeObserver?.disconnect()
    window.removeEventListener('resize', onResize)
    currentDprQuery.removeEventListener('change', onDprChange)
  }
}
