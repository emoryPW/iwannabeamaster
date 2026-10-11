# RH1 headwear contract

- `@shared/cosmetics`: `HEADWEAR_IDS = ['rank','none']`, `HeadwearId`, `isHeadwearId`.
- `CosmeticsSelection.headwear?: HeadwearId` (optional for pure art callers); `DEFAULT_COSMETICS` is explicit five fields, headwear `rank`.
- `DevicePrefs.avatarHeadwear` is required, local appearance only (device.json, never synced). No new IPC, no save version change.
- `selectFromPrefs` outputs the stored headwear; `resolveCosmetics` normalises missing or invalid headwear to `rank`, independent of accessory eligibility.
- Removable crown/hat is a free visual toggle: no cost, rank math or credit rule change. Chest accessory `none` is separate.
- Schema: `.default('rank')` only on the complete `DevicePrefsSchema`; the patch shape stays default-free and rejects unknown ids. Loading deletes an unknown stored `avatarHeadwear` alone before the strict parse; older files without it get `rank`.
