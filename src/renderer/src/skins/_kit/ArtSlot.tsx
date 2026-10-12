// ArtSlot (skins-v4): a named place for reviewed raster art with a vector fallback.
// `src` must be a bundled asset of this page (see isTrustedArtSrc: the packaged `assets/` folder, or a skin art
// path on the dev server) or a data:image/png|jpeg|webp URI; a network, other file, blob, script or SVG source is
// refused and the fallback draws instead. The picture is decoration: no alt text, aria-hidden,
// and all readable text stays in HTML. The parent sizes the slot; the image is object-fit: contain, never stretched.
import { useState, type CSSProperties, type ReactNode } from 'react'

export interface ArtSlotProps {
  /** Slot id from the asset manifest, e.g. 'ukiyoe.home'. Written to data-art-slot. */
  id: string
  /** A bundled raster asset URL, or undefined while no art has been delivered. */
  src?: string | undefined
  /** The vector art drawn when src is absent, refused or fails to load. */
  fallback: ReactNode
  className?: string
  style?: CSSProperties
}

const DATA_RASTER = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]*={0,2}$/i
const RASTER_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:png|jpe?g|webp)$/i
// Dev server only: a skin's own art folder, as Vite serves an imported file.
const DEV_ART_PATH =
  /^\/src\/skins\/[a-z][a-z0-9-]*\/assets\/art\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:png|jpe?g|webp)$/i
const DEV_QUERY = /^(?:\?t=\d{1,16})?$/

// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u0020\u007f-\u009f\\]/

function currentBase(): string | undefined {
  return typeof document !== 'undefined' ? document.baseURI : undefined
}

/**
 * True for a source that may be loaded: a raster data URI, or a bundled asset of this very page.
 * The source is resolved against `base` (default: the document's base URI) and then judged by the result:
 *  - page loaded from file: (packaged app): only a file: URL with no host, directly inside the `assets/` folder next
 *    to the page (where Vite puts bundled files), with a raster name, no query and no hash;
 *  - page loaded from http(s): (dev server): only the same origin and only a skin's `assets/art/` source path (electron-vite renderer root is src/renderer, so the URL is /src/skins/...).
 * Everything else is refused: other origins or hosts (UNC included), blob:, javascript:, SVG, HTML, any path that
 * is not exactly that folder, backslashes, control characters, spaces and encoded separators or dot segments.
 */
export function isTrustedArtSrc(
  src: unknown,
  base: string | undefined = currentBase()
): src is string {
  if (typeof src !== 'string' || src === '') return false
  if (UNSAFE_CHARS.test(src)) return false
  if (/^data:/i.test(src)) return DATA_RASTER.test(src)
  if (base === undefined) return false
  let page: URL
  let url: URL
  try {
    page = new URL(base)
    url = new URL(src, page)
  } catch {
    return false
  }
  if (/%(?:2f|5c|00)|%2e/i.test(url.pathname)) return false
  if (url.username !== '' || url.password !== '' || url.hash !== '') return false
  if (page.protocol === 'file:') {
    if (
      url.protocol !== 'file:' ||
      page.hostname !== '' ||
      url.hostname !== '' ||
      url.search !== ''
    )
      return false
    const dir = page.pathname.slice(0, page.pathname.lastIndexOf('/') + 1) + 'assets/'
    if (!url.pathname.startsWith(dir)) return false
    return RASTER_FILE.test(url.pathname.slice(dir.length))
  }
  if (page.protocol === 'http:' || page.protocol === 'https:') {
    if (url.origin !== page.origin || !DEV_QUERY.test(url.search)) return false
    return DEV_ART_PATH.test(url.pathname)
  }
  return false
}

export function ArtSlot({ id, src, fallback, className, style }: ArtSlotProps): React.JSX.Element {
  const [failed, setFailed] = useState<string | null>(null)
  // `failed` names the src that failed, so a new src gets a new chance.
  const usable = isTrustedArtSrc(src) && failed !== src
  return (
    <div
      data-art-slot={id}
      data-art-state={usable ? 'image' : 'fallback'}
      className={className}
      style={style}
    >
      {usable ? (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }}
          onError={() => setFailed(src)}
        />
      ) : (
        fallback
      )}
    </div>
  )
}
