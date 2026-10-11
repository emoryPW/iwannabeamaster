import { resolveLanguage } from '@shared/i18n/resolveLanguage'
import { resolveSkin } from '@shared/skins'
import type { DevicePrefs } from '@shared/types'
import type { Appearance } from '@renderer/app/appearance'

/** The look the player chose: language (auto: Steam, then the OS), theme, motion and zoom. */
export function appearanceFromPrefs(
  prefs: DevicePrefs,
  steamLanguage: string | null,
  systemLocale: string | undefined
): Appearance {
  return {
    lang: resolveLanguage(prefs.language, steamLanguage, systemLocale),
    theme: prefs.theme,
    reduceMotion: prefs.reduceMotion,
    uiScale: prefs.uiScale,
    skin: resolveSkin(prefs.skin),
    readableText: prefs.readableText,
    flashyOutline: prefs.flashyOutline
  }
}
