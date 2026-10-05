import { resolveLanguage } from '@shared/i18n/resolveLanguage'
import type { Lang } from '@shared/types'
import { parseHash } from './router'

export interface Appearance {
  lang: Lang
  theme: 'system' | 'light' | 'dark'
  reduceMotion: 'system' | 'on' | 'off'
  /** 0.8 - 2.0 */
  uiScale: number
}

/** PLAN 4.7: the hash query may carry `lang=en|zh-CN` and `theme=light|dark` (used by shots and demos). */
export function appearanceFromHash(hash: string, systemLocale: string | undefined): Appearance {
  const { query } = parseHash(hash)
  const theme = query.theme === 'light' || query.theme === 'dark' ? query.theme : 'system'
  const lang = resolveLanguage(query.lang ?? 'auto', null, systemLocale)
  return { lang, theme, reduceMotion: 'system', uiScale: 1 }
}

/** Write the appearance to the document element (CSS reads these attributes). */
export function applyAppearance(root: HTMLElement, a: Appearance): void {
  root.lang = a.lang
  if (a.theme === 'system') delete root.dataset.theme
  else root.dataset.theme = a.theme
  if (a.reduceMotion === 'system') delete root.dataset.reduceMotion
  else root.dataset.reduceMotion = a.reduceMotion
  root.style.setProperty('--ui-scale', String(Math.min(2, Math.max(0.8, a.uiScale))))
}
