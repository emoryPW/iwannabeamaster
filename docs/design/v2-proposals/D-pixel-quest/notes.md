# D - Pixel Quest (像素远征) mockup notes

Files: `home.html`, `mastery.html`, `achievements.html` (each 1280x800, self-contained, PNG next to it). All art is drawn by an inline script on 4 px logical pixels (canvas, `image-rendering: pixelated`); the script is deterministic (seeded) and sets `window.__ready`. Text is HTML over the canvases.

## What each screen shows

- **Home**: HUD (hero face, AI LV 16 with a 33-pip XP bar, 17 lit, "17/33 h - 16 h to LV 17 (1,020 / 1,980 XP)", Practice LV 22, Guitar LV 14, Japanese LV 3 archived, streak 7 / best 24, Tent 1/3, Steam LED), JRPG menu (8 sections, hand cursor on Home), camp vignette (night sky, mountains, pines, campfire with 7 logs and 17 ghost log outlines, hero, tent with 3 bedrolls, signpost "Journeyman 227 h"), quest log (3 quests, 15/30 min meter, day ring 45/30 min with 15 bonus dots), overworld road (12 regions with rank signs, hour labels, hero on the road at 4.092, fog from region 6, "227 H" sign, true-scale strip 2.7 %), three horizon bars (Level 51.5 %, Rank 9.2 %, Master 2.7 %), bottom bar with START PRACTICE, node chip, elapsed, mode switch, pause/stop, goal chips (16 h, 227 h, 66 h).
- **Mastery (AI)**: character sheet (hero on pedestal, HEAD/BODY/HAND slots with the next tier as a silhouette, LV 16 273.0 h, credited 234, three horizon bars, 11.4 days nonstop), skills window (six skills, levels 7/6/7/6/6/5, next-level bars and percents, skill total 37, biome tile per branch), node window (Outline tab, 7 rows, benchmark chip), edit window (name, why, 8 shape swatches, 40-block allocation bar, buttons).
- **Achievements**: inventory with ITEMS 34/111 (30.6 %), 4 tabs with counts, HOURS grid (5 earned in tier frames, Three Hundred Strong at 78 % with "234 / 300 h", six silhouette slots with thresholds), 111-slot collection map (tier frames and pips, '?' hidden), legend, detail window (Rain or Shine, "SENT TO STEAM", tier 3 - 3 pips), next-item window (66 h to go, 7.8-block bar, recently found with NEW tags).

## Icons (game-icons.net, CC BY 3.0; each pixelated at runtime)

delapouite/house, delapouite/calendar, delapouite/island, lorc/trophy, delapouite/chart, delapouite/flag-objective, lorc/scroll-unfurled, lorc/cog, delapouite/camping-tent, lorc/campfire, carl-olsen/flame, delapouite/backpack, lorc/compass, lorc/stopwatch, lorc/hourglass, lorc/sun-radiations, lorc/droplets, lorc/key, lorc/padlock, delapouite/spell-book, skoll/open-treasure-chest, delapouite/huts-village, lorc/wooden-sign, delapouite/village, lorc/anvil, delapouite/fuji, delapouite/wooden-pier, lorc/pine-tree, delapouite/castle, delapouite/stone-bridge, delapouite/observatory, delapouite/watchtower, lorc/circuitry, lorc/guitar, delapouite/abacus, delapouite/cpu, lorc/brain, delapouite/mesh-network, delapouite/database, lord-berandas/microscope.
(All 40 are in the sprite of every page; drawn on screen: house, calendar, island, trophy, chart, flag-objective, scroll-unfurled, cog, camping-tent, flame, compass, stopwatch, hourglass, droplets, key, abacus, cpu, brain, mesh-network, database, microscope, huts-village, wooden-sign, village, anvil, fuji, wooden-pier, pine-tree, castle, stone-bridge, observatory, watchtower. The rest are in the sprite for the other tabs and are not drawn in these three screens.)

Credit line for the store page: "Icons by Lorc, Delapouite, Carl Olsen, Skoll, Lord Berandas and contributors, game-icons.net, CC BY 3.0."

## Fonts (Google Fonts, OFL)

Pixelify Sans 600 (headings, menu, "Start"), Jersey 10 (body numerals and lines), Press Start 2P (LV numbers), Silkscreen (12 px caps labels), Noto Sans SC (listed for zh, no zh text is shown in these English mockups).

## Mockup values I had to choose

- Mockup dates (*): The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025*. The screen prints them without the asterisk. Rain or Shine 10/5/2026 is the app's value.
- Skill "hours to next level" captions: Math 12.2 h to LV 8, Programming 7.2 h to LV 7, Machine learning 5.4 h to LV 8 (exact arithmetic from the hours); Deep learning 1.7 h to LV 7 and Research 2.4 h to LV 6 are from the spec; Data 9.1 h to LV 7.
- Node window mini bars: 10 blocks = the node's own target, filled hours / target (AI 0.27 block, Math 0.52, Basics 0.97, Drills 0.45, Projects 0.51, Review 0.67), so they are honestly nearly empty.
- Edit window texts: "Why" = "Build real systems".
- Hero outfit 1 (leather and mail) is used; HEAD/BODY/HAND slot icons are small hand-made sprites, not game-icons.
- Date block under the menu ("TODAY 14:20, Mon 5 Oct 2026") fills the menu column's lower space; not in the spec.
- Camp vignette scene (moon, mountains, flowers) are my own pixel art on the spec's palette.

## Deviations from the spec, with reason

- Menu window title bar is 28 px and rows are 56 px as in spec, but the lower-left date window (8, 588, 208x108) is added to balance the frame.
- Menu icons are N = 12 (48 px) with per-icon thresholds so line icons stay readable; skill icons N = 10. Fix round 1: Plan (calendar), Masteries (palm island), Benchmarks (flag), the Newcomer tent, Learner huts, Practitioner village and the abacus, mesh-network and database skill icons are now hand-placed 12x12 / 10x10 pixel sprites (original art, drawn for this mockup, no attribution needed; they replace those game-icons, so the credit list below still names the remaining ones). The menu cursor is an 8x6 white pointing hand (32x24 px); menu icons moved to x 44, labels to x 96 at 14 px so 'Achievements' keeps clear of the border.
- Body text uses Jersey 10 at 20 px and up (a pixel font that stays clear at small size) instead of Pixelify Sans 16 px; Pixelify Sans 600 is kept for headings. Reason: Pixelify at 16 px smeared numerals (5 looked like S) in the render.
- Region tiles use a simple dither and flat landmark colours; fog is Bayer 4x4 dither at 25/50/75 %; the true-scale strip is 1,016 px wide (28 px lit = 2.8 %) because the window inner width is 1,016, not 1,048.
- The current-rank sign "Practitioner" is centred on region 4 with its stem; the hero bust (36 px) stands on the lower half of tile 4, so sign, hero and tile line up at x 616. A small "227 H" sign sits on region 5. A pace sentence ("Journeyman in about 18 months ... at your 30-day pace") is printed in the overworld title bar.
- Campfire: 7 lit logs are 24x8 sprites crossed in front of a narrower flame (44 px); the 17 ghost logs are hollow outlines laid tangent to an even semicircle (about 108 px wide radius, not 90, so 17 logs fit without overlap) with the counts "7" and "BEST 24" on two stones at the arc ends.
- Achievements: earned slots use a fixed layout (sprite zone on top with a solid tier-colour backing plate and a 12x12 hand-drawn stopwatch trophy on the 4 px grid, no dither scatter; separate solid dark name box below with 2 lines centred; date inside the frame inset; the selected-item panel uses the same sprite at 2x); frame colours now match the legend (bronze orange, silver, gold yellow, red-gold yellow with red rim).
- Character sheet: hero and pedestal moved up 16 px, bars are 176 px, next-tier silhouettes sit inside their slot boxes; Steam LED has a tooltip and aria-label instead of rotated text; tent pips are filled yellow (used) vs slate outline (unused).
- The optional 1 fps hero bob (.hero-bob) is defined with keyframes and switched off under prefers-reduced-motion; the page does not apply it to any element by default.
- Tabs on the node window sit in the window's top band; GRAPH and MOSAIC tabs are not drawn open (spec describes them, only Outline is mocked).
- Quest log title bar and the day ring block are slightly tighter than the spec rows.
- Collection map is drawn at 20 px squares on a 24 px pitch, 20 columns, as specified; the set progress mini-bars next to the labels are additions.
- No Reduce Motion variant file; the flame runs on CSS `steps(3)` at 1.5 s per loop and is disabled under `prefers-reduced-motion`, and paused when the page is hidden.
- Two-column zh layouts, Table dialogs, the Graph and Mosaic tabs and the WATER, FLAME and DAYS tabs are not mocked.
