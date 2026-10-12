# Tabletop (冒险手册) art v4: implementation notes

Scope: `src/renderer/src/skins/tabletop/`, `tests/skins/tabletop.art-v4.test.ts`, `e2e/skin-tabletop.spec.ts` and this folder.
One edit outside that scope: `tests/skins/tabletop.tokens.test.ts` (the foundation left it red against the old dark tokens;
it now asserts the brief palette).

## What changed

- **Light atlas.** Tokens are the brief's palette (paper `#E9DDC3`, ink `#322820`, leather `#4B352A`, wine `#783B41`,
  forest `#45684F`, brass `#A78445`), light only. The walnut table survives only as the margin around the book; the page
  body is paper. Wide windows keep the book at about 1640 px.
- **Chrome.** Panels lost the nested double frame and the leather title band: one 1 px rule, a lozenge, a double hairline
  under the title. The menu is the leather spine with bookmark slips, the timer is a leather strap, HUD cards are flat paper.
  Dialogs and toasts have their own leaf style (`css/dialog.css`). English panel titles use the body face; Cinzel is kept
  for short headings only. Smallest text raised to 12 to 13 px.
- **Camp plate** (`scene/Backdrop.tsx`, `CampProps.tsx`, `terrain.ts`, `CampLayer.tsx`): dusk sky with moon halo and engraved
  stars, two ridges with lee-side hatching and notched snow caps, lake with ripples, walled hamlet across the water, a road
  that widens toward the camp, 60+ seeded pines and broadleaf trees in three depth bands, meadow tufts and stipple, the red
  tent (two lit faces, hatching, stitched hem, lacing, patch, pennant, guy ropes and pegs), barrel, bedroll, d20, lantern and
  an engraved compass rose. Fire, flame level, woodpile logs and the signpost post are a separate vector layer so the data
  survives if reviewed raster art replaces the scenery. Everything is deterministic (`_kit/ink` seeds), static, no filters.
- **Journey map** (`scene/RoomTile.tsx`, `RouteArt.tsx`): the twelve rank shields have twelve different charges (tent,
  torch, arched door, anvil, lantern, stairs, chest, masks, pickaxe, crown, star, trophy) on three field shapes (heater,
  buckler, lozenge); state is shown by field and rim, not by tint alone. Behind them an engraved route plate (ranges, river,
  bridge, fields, groves) fades to paper under the labels.
- **Portrait** (`scene/Adventurer.tsx`, `Features.tsx`): graded line weights, tunic folds and shade, collar lacing, belt
  buckle and pouch, ears, nose, cheeks, boots with soles, a cloak from tier 2 and pauldrons from tier 3, a studded shield with
  segments and boss, a sword with guard and pommel. Cosmetics (face, skin, hair, headwear, accessories) and tier outfits are
  unchanged and still tested.
- **Wall.** Coins gained a milled edge, laurel impression and highlight; the wax seal got dimples, a ribbon tail and a
  dashed inner ring. Item subjects per material were already distinct and are unchanged.
- **Mastery sheet.** The sheet, skills list and portrait are compact; at 1280x800 the goal tree starts in the first viewport
  (`e2e/skin-tabletop.spec.ts` asserts it).

## Art slots

| id | used by | fallback |
|---|---|---|
| `tabletop.home` | `parts/HomeScene.tsx` | `scene/Backdrop.tsx` (BackdropArt) |
| `tabletop.route` | `parts/RankTrack.tsx` | `scene/RouteArt.tsx` |

`assets/artwork.ts` is empty. `tabletop.portrait` and `tabletop.badge` are registered in `art-slots.json` but not wired:
the portrait is cosmetics-driven vector and the twelve shields are distinct subjects, so there is no single image to replace.

## Motion (`css/motion.css`)

| effect | trigger | what moves | time |
|---|---|---|---|
| start | `data-practice-motion=start` | Start plate is stamped down, clock inks in | 300 ms |
| pause / resume | `pause`, `resume` | the elapsed clock turns down or up like a leaf | 240 ms |
| saved | `saved` | a wax seal presses onto the strap (static ring in Flashy) | 350 ms |
| reward | ceremony stage (`.pq-cel-stagebox`) | settles in with a small overshoot | 700 ms |
| detail | opened item (`.tt-detail-item`, keyed per item) and opened `<details>` | lifts in | 220 ms |
| selection | chosen wall slot, tree row, skill row, tab | presses into the page | 160 ms |

All finite, transform and opacity only, no `will-change`, nothing takes the pointer. Reduce Motion (app or system) and a
hidden window give the static state; Quiet is handled by the bridge for the four event effects and by the ceremony's own
`presentation` for the reward. No new idle loop. The pre-existing material glint in `material.css` (9 s loop while a badge is on
screen, paused when hidden) is untouched and belongs to the badge component, not the new surfaces.

## Verification

Run on a private snapshot (other skins at `HEAD`, because the Danqing worker's palette was mid-edit and broke the shared build):

- `npx vitest run src/renderer/src/skins/tabletop tests/skins/tabletop.art-v4.test.ts tests/skins/tabletop.tokens.test.ts
  tests/skins/tabletop.flashy.test.ts tests/a11y/skins.contrast.test.ts`: 18 files, 524 passed.
  (`wall.test.tsx` and the heatmap axe test can time out at 5 s when the machine is busy; both pass alone.)
- `eslint` and `prettier --check` on the files above: clean. `tsc` (web and test projects): no tabletop errors.
- `e2e/skin-tabletop.spec.ts` (isolated build): 2 passed. It covers all 13 routes with no horizontal scroll, the paper body,
  both art slots in fallback state, twelve different shield subjects, the practice `start` event, and the tree in the first viewport.
- Screenshots (`scripts/shot.mjs`, `--skin tabletop`, `?demo=1`, now `2026-10-12T12:00:00Z`, tz 480) are in `screenshots/`:
  Home, Mastery and Achievements in zh-CN and en at 1280x800; Home at 960x640 and 1920x1080; the Achievements wall with a selected
  item at 1280x1180. Before shots: `.shots/x/baseline-tabletop-*.png`.

## Known gaps

- The plate art is original vector at 700x360 units; it is much more detailed than before, but it is still vector. A
  painter's raster would beat it. The slots are ready.
- Skills, Plan, Log, Settings, Stats, Benchmarks, onboarding and dialogs were reviewed at 1280x800 in zh-CN only (plus Stats in en
  at 960); readable mode, Quiet and Flashy were not re-shot.
- `tests/skins/tabletop.fonts.test.ts` fails because the new zh-CN copy has characters missing from the bundled serif subset;
  regenerating the font needs the Python subsetter and belongs to the copy and font step.
- The home page scrolls at 1280x800 (the camp plate keeps its aspect; the route map is partly below the fold).
- The motion CSS was verified by contract tests and the real `start` event, not frame by frame for `saved` and `reward`.

## Refinement pass (art review, 2026-10-12)

- Quiet: `html[data-tt-quiet]` from `shell/ShellGrid.tsx` (with cleanup); `css/motion.css` includes it in the static-state rule.
- Old-style digits: `css/shell.css` and `css/achievements.css` now say `lining-nums tabular-nums`, and `fonts.css` pins the Tailwind
  `.tabular-nums` utility (timer clock, plan times) to lining figures too. Measured on Home, Achievements and Stats: no digit-bearing
  element has a computed `font-variant-numeric` without `lining-nums`.
- Six practice badges: `wall/badgeSubjects.tsx` (calendar, compass rose, hourglass, checklist, heraldic shield, chalice) on a parchment
  roundel inside the unchanged material finish.

Real-UI animation frames (isolated build, demo world, pinned 2026-10-12T12:00:00Z, tz 480; the user save is never touched):
`.shots/art-v4/sonnet/<skin>/frames/` holds clips of the timer bar at 0/90/200/420 ms for start, pause, resume and saved (a real
5.6 s run, stopped), plus detail and selection on the wall, and the same under Quiet (through the Settings toggle), Reduce Motion
(`emulateMedia`) and `data-hidden`. `frames-report.json` and `reward-report.json` list `document.getAnimations()` per frame: every
skin animation is finite (1 iteration, 160 to 350 ms; the practice attribute clears itself by about 420 ms) and under Quiet,
Reduce Motion and hidden none of the skin's own animations run (only the host's `iwbam-fade` and the results bar fill).

Not done in this pass (recorded honestly): the brief's paper-coloured engraved map plate (hatched terrain, stippled coast, town,
compass, camp as a 30% inset) was not redrawn; the Home is still the night camp. Unchanged routes: wall drawings per achievement id.

## Atlas pass (2026-10-12): the Home plate is now a map

The refinement pass left the Home as the night camp; this pass replaces it.

- **Main plate** (`scene/MapArt.tsx`, `mapGeometry.ts`, `MapMarks.tsx`): the `tabletop.home` fallback is a paper-coloured engraved
  map on the 700x360 sheet (human template 1400x720): seeded hand-wobbled coastline with a bay and islands, graded water-lining
  and ripples in the sea, a mountain range with hachures and six graded contour rings, a hatched highland, foothill humps, two
  rivers and a lake, dashed roads with three bridges, a harbour, a walled capital with patchwork fields, two villages, a castle,
  seven groves, a standing-stone ring, ships, a compass rose with a fleur-de-lis and rhumb lines, a blank scale bar, a neatline
  with graticule ticks and a paper vignette. No `<text>`, no digits, no progress drawn in it.
- **Camp inset** (`scene/Backdrop.tsx`, `CampProps.tsx`, `CampLayer.tsx`): the old camp is kept but is a small framed vignette,
  always vector and never part of the slot, at the map's lower left (`.tt-scene-inset`, 33% of the map width, 520:320 crop of the
  camp coordinates, `VB` in `scene/layout.ts`). Logs, flame level, fire, the "+N" badge, the torch emblem and the hero button
  live on it. The signpost post and the compass left the camp (no `post` prop any more); the "Next rank" signboard is a paper tag
  on the map margin to the right of the inset (`.tt-scene-sign`, same test ids), and the rest tokens sit top left on the sea.
- **Book treatment** (`css/scene.css`): leather margins with a gutter shade, brass inner rule and leather corner guards round one
  paper page; the map box is contained, never cropped, so the neatline always shows.
- **Anchors**: `HERO` scale 1.75 (the figure reads at about 40 px on the 1280 page), `TORCH` moved to the inset's left, `SIGN`
  anchor removed. `art-slots.json` is unchanged (`tabletop.home` stays 1400x720, opaque).
- **Tests**: `tests/skins/tabletop.art-v4.test.ts` gained an atlas block (deterministic, no text/filter, paper ground, coast clips,
  no camp sky/tent ids) and the camp block no longer expects the compass or `post`. `e2e/skin-tabletop.spec.ts` has a new test that
  at 1280x800, 960x640 and 1920x1080 checks the inset is 30 to 35% of the map, lower left and inside it, the hero is at least 24 px and
  inside the inset, the sign tag is outside the inset and on the page, no horizontal scroll, the slot is in fallback and has no text.
- **Verified**: `vitest run src/renderer/src/skins/tabletop tests/skins` 47 files, 860 passed; e2e `skin-tabletop.spec.ts` 3 passed;
  eslint, prettier, tsc (web, test) clean for the files touched. Screenshots (demo world, 2026-10-12T12:00:00Z, tz 480):
  `screenshots/home-en.png`, `home-zh-CN.png` (1280x800), `home-960-en.png`, `home-960-zh-CN.png`, `home-1920-zh-CN.png`.
- **Gaps**: the zero-streak and empty-profile Home states were covered by the unit tests only, not re-shot; at 960 the plate is
  about 700 px wide with the page scrolling for the caption; the map is still vector (a painter's raster would beat it; the slot
  is ready). Item 'Not done' in the refinement section above is now resolved.
