# C1: cosmetic character foundation

New `src/shared/cosmetics.ts` (pure ids, guards, defaults, catalogue without pixels or colours, `selectFromPrefs`, `resolveCosmetics`) and `src/core/views/cosmetics.ts` (`cosmeticsView(state, ctx)`).

- Ids: `FaceId` soft, bright, calm, focused, playful, masked; `HairId` side, short, curly, tied; `SkinId` warm, light, deep; `AccessoryId` none, cloth-knot, leaf-pin, bell-tassel, sky-tassel, silver-moon, crystal-star, amethyst-orbit. Default selection: soft, side, warm, none. Faces, hair and skin are always free.
- Accessory thresholds (cumulative credits, no wallet, nothing is spent): none 0, cloth-knot 0, leaf-pin 1, bell-tassel 3, sky-tassel 7, silver-moon 14, crystal-star 30, amethyst-orbit 60. Translation keys are `settings.character.{face|hair|skin|accessory}.<id>` (strings land with the UI phase).
- `DevicePrefs` gains flat `avatarFace`, `avatarHair`, `avatarSkin`, `avatarAccessory`. They are required in the shared prefs patch shape and defaulted only in the complete stored `DevicePrefsSchema`. An unknown stored id is deleted individually before the strict parse; an invalid command id is still rejected. Local device prefs only: no sync, no save-format change, no currency command.
- Credits equal `computeMetrics(...).practiceDays` (distinct qualified full, non-baseline, non-import days of at least 900 s, across masteries, using each session's zone offset and `dayStartHour`). They are recomputed from current records on every call, so deletion, edit, import and merge change them; there is no permanent-history claim. Rest Tokens, plans, achievements and Steam high-water values do not count.
- A locked accessory resolves to `none` when drawn (`resolveCosmetics`); the stored selection is never rewritten.
- Steam IDs, hourly, rank and streak rules are unchanged.
