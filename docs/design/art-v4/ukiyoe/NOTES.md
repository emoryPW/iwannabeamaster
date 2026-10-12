# Ukiyo-e art v4: implementation and verification notes

Direction: a Tokaido post station on a bay (not Fuji, sun and circle waves). Palette per BRIEF: paper F5EBDD, ink 242B34, Prussian 2B4C7E, pine 507A68, vermilion AB3F32, gold B48A4E.

## What changed
- Home plate (`scene/Scenery.tsx`, `Foreground.tsx`, `geometry.ts`, `paint.ts`): far hatched ridges with a snow-streaked peak and kasumi, a bay with ripples, sails and claw-edged crests, a pagoda headland with tiled houses, a tiled-roof teahouse with noren, lattice, cladding and stone footing, a hooked pine, a plank landing with piles and a moored boat. Deterministic, no filters, no text. Wrapped in `ArtSlot id="ukiyoe.home"` (vector fallback; `assets/artwork.ts` stays empty).
- Data layer unchanged and on top: lantern string (one per log), signpost post, petals, door lantern, clickable traveller, HTML sign plate.
- Traveller: collar overlap, sleeves with cuffs, weave, gaiters, straw sandals, ribbed hat with chin cord, ears, nose, cheeks. Cosmetics, headwear toggle and the tier outfits are unchanged. Bust and sheet prints (`scene/Prints.tsx`) are now small landscapes of their own.
- Twelve station prints (`scene/StationTile.tsx`): twelve different subjects with three stroke weights; ahead stations are dashed paper outlines.
- Seals and material badges: carved ticks, gloss and per-shape detail on seals; each of the eleven materials has its own engraved motif.
- Panels/readability: single hairline frame (nested panels hairline only), title slip instead of a coloured clipped plate, 14px minimum UI text, scene title rows moved under the lantern string. Mastery: compact sheet, tree visible in the first viewport at 1280 and 960.
- Motion (`css/motion.css`): start (stamp), pause (ebb), resume (flow), saved (seal + settle) from the shared practice events; reward (reveal, 700 ms), detail (slide, 220 ms), selection (pick, 160 ms) from state, gated by Reduce Motion, hidden and Quiet (`html[data-uk-quiet]`, set by `shell/ShellGrid.tsx`).

## Verified
- `tests/skins/ukiyoe.art-v4.test.ts` (22), existing ukiyoe unit tests, `ukiyoe.tokens`, `ukiyoe.fonts` (font subset regenerated for the current zh-CN text), a11y skin contrast, assets, boundary, palette parity: green.
- `e2e/skin-ukiyoe.spec.ts` (2 tests, real Electron): green.
- Screenshots in `shots/` (Electron, `?demo=1`, now 2026-10-12T12:00:00Z, tz 480): zh-CN and en Home, Mastery, Achievements at 1280x800; zh-CN Home at 960x640 and 1920x1080; en Mastery 960x640; en Home Readable.

## Known gaps
- Not hand-painted: this is deterministic vector, so it is detailed linework but not an artist's print. The ArtSlot is ready for reviewed raster art.
- Plan/Log/Settings/Results/dialogs got the shared panel, type and spacing pass only; no page-specific redesign.
- Achievement wall items still read as clock/gourd seals (ukiyoe brief does not require distinct subjects there).
- Zh-CN font subset must be regenerated whenever the copy worker changes zh-CN text.

## Refinement pass (art review, 2026-10-12)

- Quiet: `html[data-uk-quiet]` stays the gate (shell/ShellGrid.tsx, cleaned up on unmount). The other three skins now have their own
  equivalent (`data-dq-quiet`, `data-tt-quiet`, `data-ca-quiet`), so no shared host file changed.
- Banned cliches removed: the sun disc and the centred symmetric snow cone are gone. `scene/geometry.ts` builds two layered, uneven
  ranges (`FAR2` pale and misty, `FAR` with a long left shoulder and a ragged right crest) and `paint.ts#snowCaps` hangs snow on two
  crests only; the picture is clipped to the ridge.
- Six practice badges, six subjects: `wall/badgeSubjects.tsx` (calendar, sun over a horizon, hourglass, checklist, pennant, cup) on a
  washi roundel inside the unchanged material rim and tier finish. The tier materials and the emblem plate are untouched.
- Checked at 1280x800 and 960x640 and 1920x1080 (home).

Real-UI animation frames (isolated build, demo world, pinned 2026-10-12T12:00:00Z, tz 480; the user save is never touched):
`.shots/art-v4/sonnet/<skin>/frames/` holds clips of the timer bar at 0/90/200/420 ms for start, pause, resume and saved (a real
5.6 s run, stopped), plus detail and selection on the wall, and the same under Quiet (through the Settings toggle), Reduce Motion
(`emulateMedia`) and `data-hidden`. `frames-report.json` and `reward-report.json` list `document.getAnimations()` per frame: every
skin animation is finite (1 iteration, 160 to 350 ms; the practice attribute clears itself by about 420 ms) and under Quiet,
Reduce Motion and hidden none of the skin's own animations run (only the host's `iwbam-fade` and the results bar fill).
