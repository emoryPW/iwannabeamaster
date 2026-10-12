# Danqing (丹青) art v4: verification notes

Scope: `src/renderer/src/skins/danqing/`, `tests/skins/danqing.art-v4.test.ts`, `tests/skins/danqing.tokens.test.ts`
(updated to the paper palette), `e2e/skin-danqing.spec.ts`.

## What changed

- Dark lacquer is now a warm paper scroll (`#EFE3C8`), light-only. Tokens: ink `#283932`, stone blue `#28657A`, stone green `#3B8264`,
  ochre gold `#AF8848`, cinnabar `#A43D34`. Text uses darker twins (`--gilt-text`, `--cinnabar-text`, ...); the variable names
  `--lacquer*`, `--moon`, `--mute` became `--silk*`, `--cloth`, `--ink-mute`.
- Home painting rebuilt (scene/Backdrop, BridgePavilion, flora, terrain, paint): stone-blue peaks with hanging texture strokes and a
  waterfall, stone-green hills with moss dots and pines, a river with a boat, a two-tier pavilion on a three-arch bridge, a flagstone
  bank, bamboo and a near pine. Lantern ropes and the signpost are a separate vector layer (`Lights`).
- Route band rebuilt (scene/Gate): sky, two ridges, groves, river and sail, with the road ribbon and gates as overlays.
- Scholar redrawn with graded lines (firm outline, fold lines, fine texture), a lapel collar, sash, ears, brows and nose hint,
  a palace lantern on the staff. Cosmetics, headwear and outfit tiers still drive the art.
- Achievement pieces: engraved coin, silver tablet, grain-patterned jade disc, gilt pendant (stippled patina).
- Chrome: one hairline frame per window (no inset double rims), seal-marked titles with a dotted rule, 1600 px frame cap, 13 px+ text.
- Mastery sheet compacted (portrait beside one text stack, bars as one row each, skills list without a percent column).

## Art slots

`danqing.home` (home painting, 1408x692) and `danqing.route` (route band, 2048x320) are `ArtSlot`s. `assets/artwork.ts` stays empty, so
the vector draws; a reviewed raster replaces only the scenery, never the lanterns, gates or road ribbon. Portrait and badge slots
are listed in `docs/design/art-v4/art-slots.json` but they are reserved on purpose (see the refinement pass).

## Motion (src/.../danqing/css/motion.css)

| effect | trigger | what |
|---|---|---|
| start | `html[data-practice-motion=start]` | clock unrolls (scaleX), Start plate pressed, 320 ms |
| pause / resume | `...=pause` / `...=resume` | ink blot blooms behind the clock (grey / green), 220 ms |
| saved | `...=saved` | cinnabar seal chopped on the bar, 330 ms; under Flashy one glint per goal plaque |
| reward | `.pq-cel-card` mounts | card unrolls from the top, 720 ms |
| detail | `.dq-wall-detail` (keyed per item) | text slides in, 240 ms |
| selection | `aria-selected` / `data-focus` | piece settles, 200 ms |

Practice effects rely on the host gate (Quiet, Reduce Motion, hidden). Reward, detail and selection are off under
`data-reduce-motion=on`, the OS query, `data-hidden` and Quiet (`html[data-dq-quiet]`).

## Data palette (dataviz validator, `--surface #efe3c8`)

Goal colours `#b06a1c #2368a8 #2f8a62 #8a3f9a #b33a2f #9a7a10 #4a4aa0 #c0457a`: lightness band, chroma floor, normal-vision floor and
3:1 contrast PASS; CVD adjacent separation is a WARN (worst deutan 7.2, legal with secondary encoding: every goal also carries a name
and a pattern swatch). Heat grid is one hue (cinnabar to `#5a1b17`). Data and numbers are untouched.

## Tests run

- `npx vitest run --project node --project renderer src/renderer/src/skins/danqing tests/skins/danqing.art-v4 tests/skins/danqing.tokens tests/skins/danqing.flashy tests/skins/assets tests/skins/boundary tests/a11y`: green.
- `node scripts/test-e2e.mjs e2e/skin-danqing.spec.ts`: green (every route, no horizontal scroll, art slots in fallback, paper body,
  a real timer start shows `data-practice-motion=start` and it clears itself).
- `npx tsc -p tsconfig.web.json --noEmit` for danqing files, `eslint` on the owned files: clean.

## Screenshots (Electron, demo world, now 2026-10-12T12:00:00Z, tz 480; `.shots/art-v4/danqing/`)

zh-CN: `home-zh`, `home-zh-2x`, `home-tall`, `home-zh-960`, `home-zh-1920`, `home-zh-readable`, `mastery-zh`, `ach-zh`, `plan-zh`, `stats-zh`,
`settings-zh`, `log-zh`, `masteries-zh`, `benchmarks-zh`, `onboarding-zh`, `results-zh`, `honest-zh`. English: `home-en`, `mastery-en`, `ach-en`.

## Known gaps

- `tests/skins/danqing.fonts.test.ts` fails: the copy worker added zh-CN characters outside `assets/fonts/charset.txt`. Regenerating needs
  the LXGW WenKai TTFs (network download), which this task may not do.
- Motion was verified by tests and the e2e attribute check, not captured as frames.
- The vector portrait and rank badge are not behind `ArtSlot` yet.
- Celebration stage keeps its own night palette on purpose (a dark reveal card on the paper page).
- Dialogs/overlays and the 960 px tall pages were spot-checked, not exhaustively reviewed; Flashy was not photographed (Quiet frames: see the refinement pass).

## Refinement pass (art review, 2026-10-12)

- Quiet: `html[data-dq-quiet]` is set by `shell/ShellGrid.tsx` (with cleanup) and `css/motion.css` kills reward, detail and selection
  under it, like Reduce Motion and hidden. The gate rules use `!important`: before, the more specific selection selector
  (`.dq-wall-tile[aria-selected] .dq-wall-pip`) beat the gate, so Reduce Motion and hidden also failed to stop `dq-pick` there.
- Skills panel: the hours column is 5.5rem and `nowrap` (one client rect on every row at 960, 1280 and 1920), the skill glyph sits on a
  small paper plate inside the chip (one grid cell; measured: glyph box inside chip box on all rows), the to-go line is smaller, and all
  six rows fit without scrolling (list height 15.75rem, with a bottom fade mask for any longer list).
- Six practice badges: `wall/badgeSubjects.tsx` (bamboo slips, gnomon sundial, water clock, scroll, command pennant, ding).
- Caption: checked on the current build; the lantern caption is below the painting at 960, 1280, 1920 and Readable. No change needed.
- Honest slot status: only `danqing.home` and `danqing.route` are wired. `danqing.portrait` and `danqing.badge` are reserved (the
  figure is cosmetics driven; badges are per id).

Real-UI animation frames (isolated build, demo world, pinned 2026-10-12T12:00:00Z, tz 480; the user save is never touched):
`.shots/art-v4/sonnet/<skin>/frames/` holds clips of the timer bar at 0/90/200/420 ms for start, pause, resume and saved (a real
5.6 s run, stopped), plus detail and selection on the wall, and the same under Quiet (through the Settings toggle), Reduce Motion
(`emulateMedia`) and `data-hidden`. `frames-report.json` and `reward-report.json` list `document.getAnimations()` per frame: every
skin animation is finite (1 iteration, 160 to 350 ms; the practice attribute clears itself by about 420 ms) and under Quiet,
Reduce Motion and hidden none of the skin's own animations run (only the host's `iwbam-fade` and the results bar fill).
