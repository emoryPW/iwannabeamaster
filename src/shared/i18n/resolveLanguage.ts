// Language choice (PLAN 9): player setting, then Steam, then OS locale, then English.
// Any Chinese locale (zh-TW, zh-HK, tchinese ...) gives zh-CN until zh-Hant ships.
import type { Lang } from '../types'

export const LANGS: readonly Lang[] = ['en', 'zh-CN']
export const DEFAULT_LANG: Lang = 'en'

export type LanguagePref = 'auto' | Lang

/** Map one language tag (BCP 47, Steam API name or POSIX locale) to a supported language, or null. */
export function matchLanguage(tag: string | null | undefined): Lang | null {
  if (!tag) return null
  const t = tag.trim().toLowerCase().replaceAll('_', '-')
  if (t === '') return null
  if (t === 'schinese' || t === 'tchinese' || t === 'chinese' || t.startsWith('zh')) return 'zh-CN'
  if (t === 'english' || t === 'en' || t.startsWith('en-')) return 'en'
  return null
}

export function resolveLanguage(
  pref: string | null | undefined,
  steamLang: string | null | undefined,
  systemLocale: string | null | undefined
): Lang {
  if (pref && pref !== 'auto') {
    const chosen = matchLanguage(pref)
    if (chosen) return chosen
  }
  return matchLanguage(steamLang) ?? matchLanguage(systemLocale) ?? DEFAULT_LANG
}
