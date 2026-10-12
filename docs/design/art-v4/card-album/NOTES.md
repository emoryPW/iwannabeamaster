# Card Album art v4: implementation and verification notes

Scope: `src/renderer/src/skins/card-album/`, `tests/skins/card-album.art-v4.test.ts`, `e2e/skin-card-album.spec.ts`, this folder.
Palette follows `docs/design/art-v4/BRIEF.zh-CN.md` (slate `#1F2733`, card stock `#F7F3E8`, coral `#CF6A58`, teal `#3D8D8A`,
purple `#8477AD`, gold `#C8A65F`); the old skins-v3 felt-green brief no longer applies.

## What changed visibly
- Home camp: a collector card (name bar, illustration window with gold keyline, description). The painting is rebuilt as a
  layered dusk scene: hatched far ridge with snow caps, near ridge, tiered pines in two depths, lake with reflected glow, boulder
  fire ring, canvas tent with seams and pennant, lantern pole, pack, bedroll, firewood, foreground blades. Quiet sky and ground
  bands stay free for the HTML overlays (title, rest gems, sign plate, log rail).
- Adventurer: face with jaw, ears, brows, nose, cheeks, neck; pauldrons, rivets, belt buckle, boots, cape folds, a blade and a
  heater shield. Face, hair, skin, headwear and accessory cosmetics and the four outfit tiers are unchanged in behaviour.
- Rank cards: twelve different landscapes (tent, signpost, paw prints, anvil, crest, range, boat, wood, castle, gem, star, crown)
  instead of twelve glyphs on candy squares.
- Achievements: each stable id has its own subject (56 drawings): a traveller's kit for the 12 hours rungs, 12 water scenes for the
  total-hours rungs, 10 light sources cycling along the flame chain, one each for the days, plan and special cards. Locked cards ghost
  the same drawing on the card back. The six practice badges carry six different subjects (calendar, sundial, hourglass,
  checklist, banner, trophy) instead of one red card with a circle.
- Chrome: one hairline rim instead of nested 2 px ink frames and hard shadows, flat menu with a single raised active bookmark, lighter
  panel title strip, 15 px menu and panel titles, 1600 px max width.
- Mastery: compact three-column character sheet; at 1280 the goal tree starts at about y 400, at 960 the tree follows the sheet and
  Skills moves below it.

## Art slots used (all fall back to vector; `assets/artwork.ts` stays empty)
`card-album.home` (HomeScene), `card-album.route` (RankTrack backdrop), `card-album.portrait` (sheet print). `card-album.badge` and
`card-album.card` are registered in `art-slots.json` but not wired: rank cards and achievement seals are per-id vector drawings, so one
raster per slot would not fit them.

## Motion (six effects; transform and opacity only, one iteration, resting state is the static state)
- start: Start card flips up (320 ms), pause/resume: elapsed card turns (240 ms), saved: one foil band crosses the bar and goal cards
  settle (350 ms, rainbow band under Flashy), reward: the existing card flip, retimed to 0.8 s, detail: detail card or opened details
  slides in (200 ms), selection: picked card/row/tab/menu settles (160 ms).
- Practice events use `html[data-practice-motion]`; the foil badge's old 9 s idle loop is gone (hover or a saved session plays one sweep).
- Detail and selection stop under Reduce Motion and `html[data-hidden]`; practice events are already gated by the bridge.

## Verification
- Screenshots (Electron, `scripts/shot.mjs`, demo world, now 2026-10-12T12:00:00Z, tz 480): `shots/` here. Home, Mastery and Achievements in
  zh-CN and en at 1280x800, plus 960x640, 1920x1080, Readable text and Flashy.
- Tests: `tests/skins/card-album.art-v4.test.ts`, updated `tests/skins/card-album.tokens.test.ts`, all card-album and feature renderer tests,
  `tests/a11y` contrast tests, assets and boundary tests; E2E `e2e/skin-card-album.spec.ts` (routes, art slot fallback, tree in first
  viewport, start/pause/resume events, relaunch).

## Known gaps
- `tests/skins/card-album.fonts.test.ts` fails: the zh-CN copy edits added 15 characters the Noto Sans SC subset lacks (宽 帮 掉 攒 朝 杆 松 歇 班
  网 老 胸 踏 途 陆, plus 坚 老 途 from shared data). Regenerate with `subset-noto-sans-sc.py` once the copy worker's text is final.
- Quiet is gated by `html[data-ca-quiet]` (see the refinement pass).
- Today's plan rows truncate long paths at 1280 (title attribute still carries the full path).
- Rank-card landscapes and achievement drawings are small (about 70x45 and 64 px): detail is by linework, not raster.

## Refinement pass (art review, 2026-10-12)

- Quiet: `html[data-ca-quiet]` from `shell/ShellGrid.tsx` (with cleanup); `css/zz-motion.css` kills detail and selection under it.
- Portrait slot: `card-album.portrait` now covers the print backdrop only (`AdventurerPrintBackdrop`); the vector figure
  (`AdventurerPrintFigure`: face, hair, crown, outfit tier) always draws on top inside `.ca-print-stack`.
- Skills panel: hours column 5.5rem (one line on every row at 960, 1280, 1920), the to-go text is no longer clipped (wider column, the
  percent is assistive text only like Danqing), chips carry the skill glyph in one grid cell, and the list scrolls with a fade at its
  edge (13rem; 6 rows need 16rem, so the fifth row no longer overlaps the total line).
- Home composition: the night sky is a dawn (coral, teal and cream sky, a low sun instead of the moon and stars, teal ground), so the
  home no longer reads as the Tabletop night camp redrawn. The camp layout (tent right, fire left, hero centre) is unchanged.

Real-UI animation frames (isolated build, demo world, pinned 2026-10-12T12:00:00Z, tz 480; the user save is never touched):
`.shots/art-v4/sonnet/<skin>/frames/` holds clips of the timer bar at 0/90/200/420 ms for start, pause, resume and saved (a real
5.6 s run, stopped), plus detail and selection on the wall, and the same under Quiet (through the Settings toggle), Reduce Motion
(`emulateMedia`) and `data-hidden`. `frames-report.json` and `reward-report.json` list `document.getAnimations()` per frame: every
skin animation is finite (1 iteration, 160 to 350 ms; the practice attribute clears itself by about 420 ms) and under Quiet,
Reduce Motion and hidden none of the skin's own animations run (only the host's `iwbam-fade` and the results bar fill).

Not done in this pass (recorded honestly): the card anatomy of the brief (name bar with a real entry number, illustration window,
description strip, dark display surface) was not rebuilt; the achievement wall keeps its current cards. The shared
`docs/design/art-v4/art-slots.json` should carry `status`/`layer` per slot; the table is in `tests/skins/art-slots.wiring.test.ts`.
