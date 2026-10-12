# Art v4 shared foundation: contract for skin coders

Status: shared foundation done by the foundation worker. Do not edit these files from a skin folder; ask the lead.
Pixel Quest files and behaviour are frozen. Four skins use this: `ukiyoe`, `danqing`, `tabletop`, `card-album`.

## 1. Skin metadata (`src/shared/skins.ts`)

| skin | themes | window background | preview swatches |
|---|---|---|---|
| ukiyoe | light | `#F5EBDD` | `#F5EBDD #2B4C7E #AB3F32` |
| danqing | **light** (was dark) | `#EFE3C8` | `#EFE3C8 #28657A #3B8264` |
| tabletop | **light** (was dark) | `#E9DDC3` | `#E9DDC3 #4B352A #A78445` |
| card-album | dark | `#1F2733` | `#1F2733 #F7F3E8 #C8A65F` |

The skin token CSS (`tokens.css`, three prescribed selectors) and the skin token tests (`tests/skins/<id>.tokens.test.ts`,
`danqing.flashy`, `tabletop.flashy` ...) are owned by the skin coders and still describe the OLD palettes: expect them red
until each skin lands its new tokens. The a11y runners (`tests/a11y/run-axe.mjs`, `run-target-sweep.mjs`) already use the
light theme for ukiyoe, danqing and tabletop. `tests/a11y/skins.contrast.test.ts` reads `SKIN_META` and the skin CSS, so a
light skin is checked on its `light` token block (the selectors stay `html:root[data-skin='<id>']`, `[data-theme='dark']`,
`:not([data-theme='light'])`; a single-theme skin repeats its values in all three).

## 2. ArtSlot (`@renderer/skins/_kit/ArtSlot`)

```tsx
import { ArtSlot } from '@renderer/skins/_kit/ArtSlot'
import { ARTWORK } from '../assets/artwork'

<ArtSlot id="ukiyoe.home" src={ARTWORK.home} fallback={<HomeVector />} className="uk-home-art" />
```

- Props: `{ id: string; src?: string; fallback: ReactNode; className?: string; style?: CSSProperties }`. Named export.
- Renders `<div data-art-slot="{id}" data-art-state="image|fallback">`. The image is `alt=""`, `aria-hidden="true"`,
  `object-fit: contain`, 100% of the slot box, never stretched. **The parent sizes the slot** (width/height or
  aspect-ratio on `className`); the slot has no size of its own.
- No `src`, an untrusted `src`, or a load error draws `fallback`. A new `src` gets a new chance after an error.
- `src` must be a bundled asset of THIS page, judged after resolving it against `document.baseURI`
  (`isTrustedArtSrc(src, base?)`): a base64 `data:image/png|jpeg|webp` URI, or
  - packaged app (page on `file:`): a `file:` URL with no host, directly inside the `assets/` folder next to the page
    (`.../out/renderer/assets/<name>.png|jpg|jpeg|webp`, which is what Vite emits for an import above the 4 KB inline
    limit), with no query and no hash;
  - dev server (page on `http(s):`): the same origin and a skin's `/src/skins/<skin>/assets/art/<name>` (electron-vite root is `src/renderer`, so the URL has no `renderer/src` prefix)
    source path (an optional `?t=<digits>` is allowed).
  Everything else is refused: other origins or hosts (UNC too), `blob:`, `javascript:`, SVG (also with a query or
  hash), HTML, backslashes, control characters, spaces, encoded separators or dot segments, other folders, and any
  local file that is not a bundled asset. `tests/scripts/art-vite-acceptance.test.ts` builds a real Vite page with a
  >8 KB PNG, opens it from `file://` in Chromium and checks that the image is displayed.
- Never put readable text in raster art. Text stays in HTML.
- Slot ids and sizes (2x): `docs/design/art-v4/art-slots.json` (`<skin>.home|route|portrait|badge`, `card-album.card`).
  Rank shields: use `<skin>.badge`; wrap each distinct subject with its own id suffix only after adding it to
  `art-slots.json` (the ingest refuses unlisted slots).
- Each skin has `assets/artwork.ts`: `export const ARTWORK: Readonly<Record<string, string | undefined>> = {}`. Key =
  slot key (`home`, `route`, `portrait`, `badge`, `card`). `scripts/ingest-art.mjs --apply` rewrites it.
- Parts (`parts/**`) may use ArtSlot (it is in `_kit`) and import `../assets/artwork`; they still must not import
  `@renderer/data` or `@renderer/features`.

## 3. Ink toolkit (`@renderer/skins/_kit/ink`)

Pure, seeded, deterministic path-data helpers; same seed gives same marks. Static geometry only (no filters, no RAF).

- `inkRng(seed)`: small seeded generator, floats in [0, 1).
- `hatch(box, { angle=45, gap=4, breakup=0.3, jitter=0.6, seed=1 })`: parallel short strokes clipped to the box; one `d`.
- `contour(points, { wobble=1, step=12, seed=1 })`: hand-drawn open curve (quadratic, seeded wobble); one `d`.
- `stipple(box, { count=40 (max 2000), r=[0.5,1.2], falloff=0, seed=1 })`: dots as tiny arcs; one `d`.

Use them or draw your own curves; the helpers carry no shapes. No node-count targets.

## 4. Practice motion

### 4.1 Contract (attributes on `<html>`)

```
html[data-practice-motion="start|pause|resume|saved"]   present for the hold time only
html[data-practice-motion-token="<n>"]                  integer, strictly increasing for the page's life
```

- Set only when ALL hold: skin is one of the four non-Pixel skins; Quiet is off; `document.hidden` and `html[data-hidden]`
  are false; Reduce Motion is off (`html[data-reduce-motion="on"]` or, when not `"off"`, the OS query). A gate that closes
  while an event shows removes both attributes at once. Pixel and the un-skinned frame never get them.
- Hold times (the attributes are removed after this, so your animation must fit inside it, 120-350 ms):
  `start` 350 ms, `pause` 240 ms, `resume` 240 ms, `saved` 350 ms (`MOTION_HOLD_MS` in `_kit/practiceMotion.ts`).
- A new event while one shows replaces it (attribute value and token change, style is flushed so the CSS animation
  restarts). The token changes on every event; use it only if you must distinguish two events of the same kind.
- Events:
  - `start`: the timer went idle to running, or a new `runId` began.
  - `pause`: running to paused by the player (`pausedReason` absent or `user`). Sleep and gap pauses are silent.
  - `resume`: paused to running, same run.
  - `saved`: a `SessionCommitted` event, once per `sessionId` (a bounded memory of 256 ids; ids are remembered even when
    the animation was dropped by a gate, so it never replays later).
- Never an event: second ticks (`elapsedSec`), prompt changes, the first timer view at mount or after a resync (a run
  already open when the window appears), reveal or re-show of the window, ending a run (saving is `saved`).
- Rewards stay the existing `CelebrationArt` and ceremony; these attributes are not rewards.
- No idle sheen on the four skins (`_kit/sheen.ts` skips them even with `data-flashy`); Pixel keeps its 10 s schedule.
  Flashy on the four skins is static material plus, if you want it, a single sweep inside one of the four events above.

### 4.2 CSS selectors for artists

Animate only your own ShellFrame elements, with `transform`/`opacity`, `animation-duration` 120-350 ms, `animation-fill-mode`
none (the attribute disappears; the resting state must be the static state), `animation-iteration-count: 1`.

```css
html[data-skin='ukiyoe'][data-practice-motion='start'] .uk-seal { animation: uk-stamp 300ms ease-out 1; }
html[data-skin='danqing'][data-practice-motion='saved'] .dq-scroll-edge { animation: dq-ink 350ms ease-out 1; }
```

Rules: scope every selector by `html[data-skin='<id>']`; do not write a `prefers-reduced-motion` override for these (the
bridge already withholds the attribute); static statuses (running, paused, saved text) must not depend on the attribute;
do not block buttons or saving (no `pointer-events: none`, no focus loss); no `will-change` outside the event;
no `@keyframes` that loop. Custom properties for the animated state may be set from the selector, not from script.

### 4.3 Code map

- `src/renderer/src/skins/_kit/practiceMotion.ts`: pure DOM module (`createPracticeMotion`, `timerTransition`,
  `MOTION_HOLD_MS`, `MOTION_SKINS`). No react, no data layer, no IPC, no RAF.
- `src/renderer/src/app/PracticeMotionBridge.tsx`: the only reader of the timer view and the event stream. Mounted in the
  Shell `Frame` next to (not inside) `ShellFrame`, so no skin part calls `useCore`/`useMirror`/IPC. Renders nothing.
  Quiet comes from `prefs.quiet`; the timer baseline resets whenever the mirror `epoch` changes (a snapshot or resync).
- Tests: `_kit/practiceMotion.test.ts` (lifecycle, gates, dedupe, cleanup), `app/PracticeMotionBridge.test.tsx`
  (real timer and commit flow), `_kit/sheen.test.ts` (no idle sheen on the four).

## 5. Art intake (`node scripts/ingest-art.mjs <incoming-dir> [--out dir] [--apply]`)

There is no npm script for it; run the file with node. Input directory (untrusted, only read) holds `submission.json`
plus the images:

```json
{ "schema": 1, "items": [ {
  "slot": "ukiyoe.home", "file": "home.png",
  "author": "Name", "source": "where it came from",
  "rights": { "license": "terms", "holder": "who owns it", "commercial": false }
} ] }
```

- **Everything in `submission.json` is a claim by the sender.** `rights.commercial: true` only says the sender claims a
  commercial grant; a `rights.authorization` block in it is ignored (the CLI prints a note). Nothing in the incoming
  folder can approve anything.
- Only PNG, JPEG, WebP by magic bytes (the extension must agree). SVG, HTML, GIF, URLs, absolute or `..` paths, symbolic
  links, hard links (`nlink` must be 1) and hidden names are refused. At most 10 MB (checked before reading), 4096 px a
  side, 8 Mpx; `submission.json` at most 1 MB. Header size is checked before decoding. The image must keep the slot's
  aspect ratio (1%) and be at least the slot's size; it is never stretched.
- JPEG EXIF orientation 5-8 (a phone photo stored sideways) is judged by the size a viewer sees: the header check
  swaps width and height, the decoder applies the orientation, the decoded size must equal that oriented size, and the
  upright picture is re-encoded.
- Decoding and re-encoding happen in the installed Playwright Chromium (sandbox on, all requests aborted, one 30 s
  deadline over launch, context, page and decode; a failure to start Chromium is reported as that, not as a corrupt
  image). Output is a fresh PNG (transparent slots) or WebP (the rest): metadata, including EXIF, is gone. Corrupt files
  with a valid header fail. The decoder runs from the project folder, never from the incoming folder.
- The incoming folder must be a real directory (not a link), outside the project, must not contain the project or the
  working directory, and must not hold or sit inside any path the tool trusts or writes (`--out`, `--slots`,
  `--reviewers`, `--approvals`, `--credits`, `--skins-dir`).
- Default: **reference-only staging** under `.cache/art-staging/` with `staging-manifest.json` (it records the SHA-256
  of every submitted file). Nothing enters the game. This is the default and today the only outcome: nothing is
  approved, and no one is authorised, until the owner adds records.
- **Commercial inclusion is the operator's decision, held outside the incoming folder.** It needs all of:
  1. the CLI flag `--apply` (explicit; never implied);
  2. the item claims `"commercial": true`;
  3. a record in `docs/design/art-v4/art-approvals.json` (`--approvals <file>`) for that exact slot AND the SHA-256 of the
     submitted bytes, scope `commercial`, with the same `license` and `holder`, `date` (YYYY-MM-DD) and `record` (where
     the licence proof is kept);
  4. that record's `reviewer` is listed in `docs/design/art-v4/trusted-reviewers.json`.
  Both files are owned by the project owner and change only in a reviewed change; both are empty today. A different file
  (hash mismatch), a changed licence or holder, or an unlisted reviewer means no approval. A `LICENSE` file, a
  project-only grant, an OFL font licence or a friendly message is never approval. `--apply` refuses the whole batch if any
  item is not approved, before writing anything.
- Every run is one transaction. All images, maps and credits are decoded and prepared first; then the files of the
  batch are written next to their targets and swapped in. Any failure puts every old file back (asset, `artwork.ts`,
  credits, staging manifest) and removes the new ones, so the old manifest never describes new bytes and no
  half-published batch or temporary file is left. The tool only ever replaces files it names: in `--out` it removes only
  files listed by the previous `staging-manifest.json` and refuses to overwrite an unknown file; in a skin's art folder
  it removes only the other-format file of the same slot key (`<key>.png` for `<key>.webp` and the reverse). `artwork.ts`
  has one import per image name.
- `--apply` writes `src/renderer/src/skins/<skin>/assets/art/<key>.png|webp`, `ART-CREDITS.json`, `LICENSE-ART.txt`,
  regenerates that skin's `assets/artwork.ts`, and records the item (with its SHA-256 and the operator's approval record)
  in `docs/design/art-v4/art-credits.json`.
- `tests/skins/assets.test.ts` (ABT-03) accepts an `art` folder only when each image has a record with author, source,
  licence, holder and an approval record. `tests/skins/art.foundation.test.ts` checks the maps and provenance.
- Only reviewed, bundled files exist at runtime. There is no runtime user-resource loading and no network image path.
- `scripts/check-scope.mjs` is unchanged; `art/` folders are ordinary skin files and `.mjs` scripts lint normally.
- Ink helpers (`_kit/ink`): `hatch` strokes never leave the box (the wobble is clamped after it is applied), all inputs
  must be finite, gaps are at least 0.5 units, strokes at most 4000, contour steps at least 1 unit.
