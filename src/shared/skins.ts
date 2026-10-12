// Skin identifiers, metadata and resolution (SK 2.1, Appendix A.1).
// Pure: no react, no node, no clock, no side effects.

export const SKINS = [
  'pixel',
  'ukiyoe',
  'danqing',
  'tabletop',
  'summit',
  'card-album',
  'guild-forge',
  'classic'
] as const
export type Skin = (typeof SKINS)[number]
export const DEFAULT_SKIN: Skin = 'pixel'
export const isSkin = (v: unknown): v is Skin =>
  typeof v === 'string' && (SKINS as readonly string[]).includes(v)
/** The skins the Settings picker lists, in lineup order ('summit' and 'guild-forge' stay valid stored ids but are not offered). */
export const PICKER_SKINS: readonly Skin[] = [
  'pixel',
  'ukiyoe',
  'danqing',
  'tabletop',
  'card-album'
]
/** The skins whose folder exists. Each skin's S-x1 task appends its id here (one line); the renderer's `availableSkins()` must equal it (SKN-04b). */
export const BUILT_SKINS: readonly Skin[] = ['pixel', 'ukiyoe', 'danqing', 'tabletop', 'card-album']
/** The skin to USE for a stored, hashed or typed value: unknown and not-yet-built ids resolve to the default. The stored value itself is never rewritten. */
export const resolveSkin = (v: unknown, built: readonly Skin[] = BUILT_SKINS): Skin =>
  isSkin(v) && built.includes(v) ? v : DEFAULT_SKIN

export interface SkinMeta {
  grain: 'pixel' | 'smooth' // pixel: integer tiers and Electron zoom pinned to 1
  themes: readonly ('light' | 'dark')[] // one entry: the theme select is disabled
  background: string // BrowserWindow background until the first paint
}
export const SKIN_META: Record<Skin, SkinMeta> = {
  pixel: { grain: 'pixel', themes: ['dark'], background: '#1A1C2C' },
  ukiyoe: { grain: 'smooth', themes: ['light'], background: '#F5EBDD' },
  danqing: { grain: 'smooth', themes: ['light'], background: '#EFE3C8' },
  tabletop: { grain: 'smooth', themes: ['light'], background: '#E9DDC3' },
  summit: { grain: 'smooth', themes: ['light'], background: '#DCE9F5' },
  'card-album': { grain: 'smooth', themes: ['dark'], background: '#1F2733' },
  'guild-forge': { grain: 'smooth', themes: ['dark'], background: '#15100D' },
  classic: { grain: 'smooth', themes: ['light', 'dark'], background: '#F6F1E7' }
}
/** Three decorative swatches per skin for the Settings card (never used as text or UI colours). */
export const SKIN_PREVIEW: Record<Exclude<Skin, 'classic'>, readonly [string, string, string]> = {
  pixel: ['#1A1C2C', '#29366F', '#FFCD75'],
  ukiyoe: ['#F5EBDD', '#2B4C7E', '#AB3F32'],
  danqing: ['#EFE3C8', '#28657A', '#3B8264'],
  tabletop: ['#E9DDC3', '#4B352A', '#A78445'],
  summit: ['#14213D', '#FFC83D', '#7FB4E2'],
  'card-album': ['#1F2733', '#F7F3E8', '#C8A65F'],
  'guild-forge': ['#15100D', '#FF7A1A', '#C9A24A']
}
/** The factor for Electron's zoom: pixel skins pin it to 1 so the grain engine is the only scaler. */
export const zoomFor = (
  skin: Skin,
  uiScale: number,
  built: readonly Skin[] = BUILT_SKINS
): number => (SKIN_META[resolveSkin(skin, built)].grain === 'pixel' ? 1 : uiScale)
/** The theme select is enabled only for a skin that implements two themes (a single-theme skin disables it with a hint). */
export const themeSelectable = (skin: Skin, built: readonly Skin[] = BUILT_SKINS): boolean =>
  SKIN_META[resolveSkin(skin, built)].themes.length > 1
