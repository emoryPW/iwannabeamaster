# C - Hour Isle (时光岛): mockup notes

Files: `home.html`, `mastery.html`, `achievements.html` (+ PNGs). Each is a self-contained 1280x800 screen: inline CSS and SVG, Google Fonts links only, no script beyond a visibility-pause listener and `window.__ready`. The island, buildings, props, monuments and sea are generated at build time (seeded RNG) and baked in as static SVG; HTML is used for every label. Idle motion: two sailboats bob (8 s) and chimney smoke loops (6 s); both stop under `prefers-reduced-motion` and pause when the window is hidden.

## What each screen shows

**Home.** Full-bleed sea. The AI island at the spec position (box 330,214, 600x311, keep at 585,366; measured bbox matches): 269 whole tiles + 6 sunken part tiles (pies 0.8/0.8/0.6/0.3/0.9/0.6) = 273.0 h in six patterned sectors, one ghost tile per sector, five houses and one hut, timber-hall keep with the Lv 16 ring meter (17 of 33 h) and plaque "Practitioner", builder meeple on the Math part tile, flag on Programming tile 52 with the "Next checkpoint 41.8 of 51.8 h by 4 Nov 2026" tag, sun-disc day ring "45 / 30 min today". Today's plan card with three work orders (flag planted / builder with 15 of 30 min pie / boat at a pier), Guitar island card (206 tiles + 0.8 part), Japanese moored islet, Next goals card (Level 17 - 16 h, Journeyman - 227 h, Monument - Three Hundred Strong - 66 h, Master - 9,727 h, 2.7 % hairline), true-scale mini-map. Shell: practice bubble (Lv 22), practice pill, timer pill with Start practice, streak pill (7 days, best 24, 3 moorings with 1 boat, Steam dot, 24 quay lamps 7 lit), dock with 8 buttons (Home active).

**Mastery (AI).** Island at tw 28 (box 380,100, 560x290, keep at 618,242; matches), Math sector highlighted to match the selected sector chip; six sector chips (icon, pattern swatch, Lv, hours, progress to next level); ledger chip; mini-map inset; rank row of 12 mini keeps (0-4 coloured, Practitioner marked "You are here", 5-11 dashed blueprints, thresholds and zh idioms); Outline tab with 5 rows + fade; node panel (name, why, colour swatches, plan, allocation strip with the two buttons). Masteries active in the dock.

**Achievements.** Header pill (111-notch ring with 34 gold notches, "34 of 111", honest-page link, Recently earned, Show as list). Four terraces on a lawn platform: 12 obelisks (5 lit, Three Hundred Strong under scaffolding with a 78 % pole, 6 blueprints), 12 fountains (6 lit), 13 braziers (12 lit + dashed 25 days, Best 24 plate), days and specials 11 lit + 6 named blueprints + 5 "???". Tier is shown by plinth shape and stone (T1 round bronze, T2 hexagon silver, T3 square gold, T4 star).

## Icons (game-icons.net, CC BY 3.0; credit line needed in the app)

delapouite/castle, delapouite/calendar, delapouite/island, delapouite/laurels-trophy, delapouite/chart, delapouite/flag-objective, lorc/scroll-unfurled, lorc/cog, delapouite/ship-wheel, lorc/stopwatch, lorc/hourglass, lorc/anchor, delapouite/sailboat, delapouite/abacus, delapouite/cpu, lorc/brain, delapouite/mesh-network, delapouite/database, lord-berandas/microscope, carl-olsen/flame, lorc/sun-radiations, lorc/key, lorc/padlock, lorc/waves, delapouite/pencil, delapouite/check-mark, delapouite/sunrise, lorc/scissors, delapouite/pencil-ruler, delapouite/podium-winner, delapouite/diving-helmet (the 11 earned specials on Terrace 4; Down to the Minute reuses stopwatch, Sub-goal Cleared flag-objective, A Solid Hour hourglass, I Wanna Be... laurel-crown), lorc/laurel-crown (Master goal chip; not in the spec table, picked to replace a boat-like crown).

## Fonts (Google Fonts, OFL)

Fredoka 500/600/700 (headings, numerals), Nunito 400/600/800 (body). ZCOOL KuaiLe and Noto Sans SC are linked; Noto Sans SC is used only for the 12 zh rank idioms in the Masteries rank row. Mockups are English only.

## Values I had to choose (mockup values)

- Dates marked * are mockup dates: The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* (shown with the asterisk). Rain or Shine and One Full Week read 10/5/2026 as in the app.
- "Why (optional)" text: "Understand how machines learn, then build things with them."
- Work-order caption "30 min · flag planted" on the done block.
- Streak brazier 13 is labelled "25 days" (the exact rung name is not given in the spec).
- Rung numbers on blueprint monuments (500 h ... 10,000 h) use the thresholds of BRIEF section 4.
- Ghost flag tile: Programming tile 52 is drawn as an extra dashed outline plus a flag (the other ghosts are the 6 frontier tiles).
- Tile tints, props (trees, hay, rocks, reeds, bushes: seeded, about 17 % of whole tiles), pier, compass rose and the dashed hatch disc are decoration only and carry no data.
- Sector level progress % (18.7, 44.6, 64.0, 86.9, 30.0, 78.2) and Lv values taken from spec section 1.

## Deviations from the spec, with reasons

1. Keep drawn at 1.18x the spec prism size so it reads as the focal building at 30 px tiles. Island box and keep position are unchanged.
2. Tile faces get a subtle white/black tint, a highlight on the two upper edges and an extra earth "cliff" layer (two hull copies shifted 3.5 and 7 px down) under the coast, for depth. Tile geometry and placement follow the spec exactly.
3. Home work-order 1 has no "Mark done" button (block is done); the status pill says Done.
4. Next-goals header carries the "2.7 %" figure to keep the 216 px budget; the hairline itself has no text under it.
5. Achievements: tier-T4 and plinth shapes follow the spec, but Terrace 4 uses a thin flat paving strip per row (14 px top, 6 px front) and a 24 px medallion on a small plinth instead of a 30 px pedestal, so two rows with 2-line names fit in 150 px. Each earned special has its own glyph (pencil, check mark, laurel crown, sunrise, scissors, stopwatch, flag, pencil-ruler, podium, hourglass, diving helmet); blueprint medallions sit on a cream plinth with a 1.5 px dashed outline; practice-day rungs use the sun, hidden ones the padlock. The header pill is 70 px and all terraces are shifted up 12 px so the lawn ends at y 698.
6. Terraces stand on a lawn platform with foam rim (not directly on open sea) so that cream labels, lit stone and blueprints keep contrast; slabs are skewed parallelograms 1,200 px wide as specified.
7. Archipelago-at-true-area and the Year field / pace crews (spec section 12) are not drawn: they belong to Masteries/Stats screens outside these three mockups. The Graph and Mosaic tabs are shown only as tabs. The allocation "hatched sand beyond the shore" is drawn as a hatched dashed disc around the island on the Masteries page.
8. Rank row shows the zh idiom as the third line under each name and hours instead of "beside" it (cell width 100 px).
9. Mini keep for ranks 5-11 reuse the six forms with a pennant on odd ranks; blueprints are dashed outlines.
10. Quay lamps appear only in the shell pill (24 lamps, 7 lit) as the spec table says; the small pier on Home is decoration.

11. Fix round 1: name ribbon "Artificial Intelligence - 273.0 h" above the keep on Home and Masteries; keep ring enlarged to rx60 ry30 (full trough, gold arc to 51.5 %, small "Lv 16" plate where it ends) and the plaque moved 21 px down. Mini-map caption is a cream tab, the radius line is a "10,000 h" dimension tick, the Home compass is 62 % size and sits between the Japanese card and Next goals (card moved down so its bottom lines up with the mini-map at y 690). Masteries: island drawn 8 px lower, "Unplanned 4,000 h (open sand)" tag on the allocation disc, rank row 62 px high with 44 px keeps (36 px body), a 112 px "You are here" cell and 1.5 px blueprint outlines, outline row pitch 31 px so the sixth row (Math: Review) shows half under a cream fade. Achievements: Recently earned chips carry a red flag and One Full Week uses the silver brazier.

12. Fix round 2 (Masteries): the Programming landmark pin moved from directly above its house (730,61, hidden behind the timer pill) to the right of the house (778,99), so every pin and the whole island stay clear of the top bar (pill ends at y 74).
