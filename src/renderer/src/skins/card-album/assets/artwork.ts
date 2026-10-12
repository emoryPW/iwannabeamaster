// Reviewed raster artwork for this skin, keyed by slot id suffix (e.g. home, portrait, rank).
// Empty until art is delivered; `scripts/ingest-art.mjs --apply` updates this mapping. Entries are bundled
// asset URLs only (import './art/x.webp?url'), never network URLs. A missing entry draws the vector fallback.
export const ARTWORK: Readonly<Record<string, string | undefined>> = {}
