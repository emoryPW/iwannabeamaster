// Cosmetic character: face, hair, skin tone and accessory ids, metadata and resolution.
// Pure: no react, no node, no clock. No pixels or colours live here; art is a later phase.
// Accessories unlock at cumulative practice-day thresholds. There is no wallet and nothing is spent.

export const FACE_IDS = ['soft', 'bright', 'calm', 'focused', 'playful', 'masked'] as const
export type FaceId = (typeof FACE_IDS)[number]
export const HAIR_IDS = ['side', 'short', 'curly', 'tied'] as const
export type HairId = (typeof HAIR_IDS)[number]
export const SKIN_IDS = ['warm', 'light', 'deep'] as const
export type SkinId = (typeof SKIN_IDS)[number]
export const HEADWEAR_IDS = ['rank', 'none'] as const
export type HeadwearId = (typeof HEADWEAR_IDS)[number]
export const ACCESSORY_IDS = [
  'none',
  'cloth-knot',
  'leaf-pin',
  'bell-tassel',
  'sky-tassel',
  'silver-moon',
  'crystal-star',
  'amethyst-orbit'
] as const
export type AccessoryId = (typeof ACCESSORY_IDS)[number]

export interface CosmeticsSelection {
  face: FaceId
  hair: HairId
  skin: SkinId
  accessory: AccessoryId
  /** Removable rank crown/hat: a free visual toggle, optional so older pure-art callers still type. */
  headwear?: HeadwearId
}
export const DEFAULT_COSMETICS: CosmeticsSelection = {
  face: 'soft',
  hair: 'side',
  skin: 'warm',
  accessory: 'none',
  headwear: 'rank'
}

const oneOf =
  <T extends string>(ids: readonly T[]) =>
  (v: unknown): v is T =>
    typeof v === 'string' && (ids as readonly string[]).includes(v)
export const isFaceId = oneOf(FACE_IDS)
export const isHairId = oneOf(HAIR_IDS)
export const isSkinId = oneOf(SKIN_IDS)
export const isAccessoryId = oneOf(ACCESSORY_IDS)
export const isHeadwearId = oneOf(HEADWEAR_IDS)

export interface CosmeticMeta<Id extends string = string> {
  id: Id
  /** Stable translation key in the settings character namespace. */
  nameKey: string
}
export interface AccessoryMeta extends CosmeticMeta<AccessoryId> {
  /** Cumulative cosmetic credits needed; faces, hair and skin are always free. */
  cost: number
}
const metaOf = <T extends string>(group: string, ids: readonly T[]): readonly CosmeticMeta<T>[] =>
  ids.map((id) => ({ id, nameKey: `settings.character.${group}.${id}` }))

export const FACE_META = metaOf('face', FACE_IDS)
export const HAIR_META = metaOf('hair', HAIR_IDS)
export const SKIN_TONE_META = metaOf('skin', SKIN_IDS)

export const ACCESSORY_COST: Readonly<Record<AccessoryId, number>> = {
  none: 0,
  'cloth-knot': 0,
  'leaf-pin': 1,
  'bell-tassel': 3,
  'sky-tassel': 7,
  'silver-moon': 14,
  'crystal-star': 30,
  'amethyst-orbit': 60
}
export const ACCESSORY_META: readonly AccessoryMeta[] = ACCESSORY_IDS.map((id) => ({
  id,
  nameKey: `settings.character.accessory.${id}`,
  cost: ACCESSORY_COST[id]
}))

/** The five flat appearance fields of device.json. */
export function selectFromPrefs(prefs: {
  avatarFace: FaceId
  avatarHair: HairId
  avatarSkin: SkinId
  avatarAccessory: AccessoryId
  avatarHeadwear: HeadwearId
}): CosmeticsSelection {
  return {
    face: prefs.avatarFace,
    hair: prefs.avatarHair,
    skin: prefs.avatarSkin,
    accessory: prefs.avatarAccessory,
    headwear: prefs.avatarHeadwear
  }
}

const sanitize = (credits: number): number =>
  Number.isFinite(credits) && credits > 0 ? Math.floor(credits) : 0

export const isAccessoryUnlocked = (id: AccessoryId, credits: number): boolean =>
  ACCESSORY_COST[id] <= sanitize(credits)

/** Accessories whose threshold is reached, in catalogue order (includes `none`). */
export const unlockedAccessories = (credits: number): readonly AccessoryId[] =>
  ACCESSORY_IDS.filter((id) => isAccessoryUnlocked(id, credits))

/** The cheapest still-locked accessory, or null when all are unlocked. */
export function nextAccessory(credits: number): { id: AccessoryId; remaining: number } | null {
  const c = sanitize(credits)
  const next = ACCESSORY_META.find((m) => m.cost > c)
  return next ? { id: next.id, remaining: next.cost - c } : null
}

/**
 * The selection to DRAW: unknown face, hair and skin fall back to the defaults a locked or unknown
 * accessory resolves to `none` and a missing or invalid headwear resolves to `rank` (independent of accessory). The stored selection itself is never rewritten.
 */
export function resolveCosmetics(
  selection: { readonly [K in keyof CosmeticsSelection]?: unknown },
  credits: number
): CosmeticsSelection {
  const acc = selection.accessory
  return {
    face: isFaceId(selection.face) ? selection.face : DEFAULT_COSMETICS.face,
    hair: isHairId(selection.hair) ? selection.hair : DEFAULT_COSMETICS.hair,
    skin: isSkinId(selection.skin) ? selection.skin : DEFAULT_COSMETICS.skin,
    accessory: isAccessoryId(acc) && isAccessoryUnlocked(acc, credits) ? acc : 'none',
    headwear: isHeadwearId(selection.headwear) ? selection.headwear : 'rank'
  }
}
