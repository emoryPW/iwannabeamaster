# Vendored game-icons.net SVGs

Vendored from [game-icons.net](https://game-icons.net), CC BY 3.0 (`LICENSE.txt`,
upstream `LICENSE-upstream.txt` with the contributor list; `AUTHORS.json` = the
authors whose icons ship). `scripts/gen-pixel-icons.mjs` reads THIS folder (not /tmp)
and rasterises to pixel art; `--icons-dir` exists only for re-vendoring.

Derived file: `lorc/campfire-no-flame.svg` is `lorc/campfire.svg` with the two flame
sub-paths removed (Appendix B: "campfire, no flame") for `empty.fire`.
Appendix B deviations: `glyph.sun` and `set.days` use `lorc/sun` because
`lorc/sun-radiations` is a corner sun (one quadrant of rays, by design upstream);
`region.2` uses `delapouite/hut` bold 14 (huts-village stays vendored as alternate);
`glyph.calendar` is now a gi icon (`delapouite/calendar`, Appendix B) and is no longer
on the hand list.

## Legibility review (R1f contact sheets at --m 1 and --m 2)

### Actioned in this round

- `region.2`: huts-village was a sparse dot cluster; now `delapouite/hut` bold 14. Reads well at 32 and 24.
- `travel.*` (walk, horse, ship, train, airship, footsteps): fail at 12; footsteps fails at every
  size (isolated dots), walk/ship/airship are unreadable at 12. All six are now HAND matrices
  (D21) owned by R3d, sizes 20 and 12. They moved to `HAND_NAMES` and `ICON_REFS` kind 'hand'.
- `empty.fire`: the stripped source is a thin smear; now a hand override (R3d).

### Settled in R1x6 (lead decision: a small size that fails becomes a hand entry; no blob ships)

The plan (`scripts/lib/pixel-icon-plan.mjs`) lists `HAND_OVERRIDES` as `name@size`. The icon keeps its
declared sizes, the generator skips the hand sizes, and `P/icons.ts` takes the grid from
`P/sprites/icons.*.ts`. Until R3d draws them, `iconRuns` falls back to a larger generated size where one exists (item.chest, backpack,
compass, tent, book at 16 and glyph.*@16 return the 32 px art, which overflows a 16 px slot) and returns
`undefined` where none exists (`set.*@12`, `log.*@12`, `nav.benchmarks`, `empty.fire`).
Nothing marginal was replaced by an alternate source: no vendored alternate passes better than the
current one at these sizes.

**R3d must draw the `name@size` hand grids listed in `HAND_OVERRIDES` (24 entries)** (all four tones, 1 px outline ring, no isolated pixel):

- 16 px glyphs: `glyph.clock@16`, `glyph.hourglass@16`, `glyph.calendar@16`, `glyph.tree@16`,
  `glyph.flag@16`, `glyph.star@16` (a star, not the medal), `glyph.key@16`, `glyph.flame@16`,
  `glyph.sun@16` (the 32 and 48 px versions stay generated).
- 12 px: `set.hours@12`, `set.water@12`, `set.flame@12`, `set.days@12`, `log.timer@12`,
  `log.manual@12`, `log.baseline@12`, `log.import@12`.
- 16 px items: `item.chest@16`, `item.backpack@16`, `item.compass@16`, `item.tent@16`, `item.book@16` (a smudge at 16; the 32 px art stays generated).
- `empty.fire@32` (a log pile with clear logs; the source is a thin smear).
- `nav.benchmarks@24` and `nav.benchmarks@20` (a hand flag; the source is a thin stick figure).

Whole-name hand icons (already hand): the six `travel.*` (sizes 20 and 12) and the rest of
`HAND_NAMES`.

Marginal but kept generated (identifiable, reviewed again at CP1): `skill.research`, `class.language`,
`class.music`, `class.drawing` at 20; `item.padlock@16`; `region.4@24` (busy but ok).
.

### Pass

Menu (24/20 except benchmarks), skill and class (20), regions at 32 and 24, glyphs at 32 and 48,
items at 32, empty states at 32, `item.padlock@16`.

### Vendored but unused sources removed in R1x6

`delapouite/walk`, `delapouite/steam-locomotive`, `lorc/galleon`, `lorc/horse-head`, `skoll/zeppelin`,
`skoll/footsteps` (the travel icons are hand matrices) and `lorc/campfire` (only its derived
`campfire-no-flame` is used). All five authors in `AUTHORS.json` still ship, so `credits.ts` is unchanged.

## R4c: Medium road (D22)

Contact sheet of the twelve `region.<i>@24` landmarks on their terrain (`LandmarkSheet` in `P/road/road.gallery.tsx` renders 24 and 32 art px rows plus the 24 row at a 2x zoom). Honest reading: tent, signpost, anvil, mountain, sailboat, tree, castle, bridge and tower read; the village house (`region.2`) is a blob, the town (`region.4`, the demo hero's region) is muddy at 24, and `region.10` and `region.11` are weak. That is 8 or 9 of 12, so the D22 bar (10 of 12) is NOT clearly met. The Medium road stays at 26 art px tiles (pitch 28, `density="medium"`, no scroll) only provisionally. **OWNER DECISION AT CP:** either hand-repair `region.2` and `region.4` at N=24 (D21), or follow the D22 'else' branch (Medium road scrolls at 36 art px tiles). At Medium the hour labels drop the unit (the list and the table keep it).
