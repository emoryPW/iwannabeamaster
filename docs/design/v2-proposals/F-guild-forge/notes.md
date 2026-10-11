# F - Guild Forge: mockup notes

Three 1280x800 screens, generated deterministically (no runtime script except `window.__ready = true`); inline CSS and SVG, Google Fonts links only.

## What each screen shows
- **home.html** - tool rack (Home active), top bar (rank medallion V, LV 16 plate, node chip, stopwatch/hourglass, 00:00, brass Start practice, pause/stop, fire 7, 3 clay jars with 1 lit, Steam rivet dot). Anvil scene: furnace with orange-gold fire, 7 lit coals and 17 ghost coals (best 24), banked coals 1 of 3, Rough blade (stage V, 62 %, notches, heat gradient) on the anvil, dashed Masterwork ghost behind the heat ring (closed ring = 30 min, white-gold arc = +15 min, plate "45 / 30 min"), stock tray drawn at about 1.4x (2 ingots stamped 100, 7 spaced bars stamped 10, 3 nuggets stamped 1, one dashed outline for the third ingot mould), Equivalents plate (273 h = 11.4 days nonstop = 6.8 forty-hour weeks) hung on chains, banner (medallion V, LV 16, 33-segment bar, 17 lit), Guitar and Japanese small-anvil chips. Forging Track I-XII with spark at 4.092 of 11, true-scale hairline and chip. Three work-order tickets and three goal plates.
- **mastery.html** - Masterwork viewer (large Rough blade, stage VI as dashed next-stage overlay, ghost Masterwork), centre column (LV 16 plate + hot bar, 273.0 h of 10,000 h, rolled/credited chips, stockpile tray with counts, third mould note, legend, pace sentence), six attribute plates with vertical heat gauges (Programming has the chalk checkpoint flag and tooltip), skill total Lv 37, Forging Track, tabs Outline/Graph/Mosaic, outline (6 rows plus a faded 7th), node ticket for Artificial Intelligence (allocation 6,000 planned / 4,000 unplanned).
- **achievements.html** - plaque "34 of 111 marks", frieze of 111 slots (34 struck, filled column by column), recently struck (One Full Week, Rain or Shine), Next strike spotlight (Three Hundred Strong, 78 %), Show as list toggle, rack 1 hours (5 of 12), rack 2 barrel and 12 name plates (6 of 12), rack 3 braziers (12 of 65, Best 24, 13th cold), lower band (11 of 22, five "???" leather patches, tier key).

## game-icons.net icons used (CC BY 3.0; credit game-icons.net and the authors)
lorc/anvil, lorc/anvil-impact, lorc/burning-embers, lorc/circle-sparks, lorc/cog, lorc/droplets, lorc/fire-bowl, lorc/gear-hammer, lorc/hammer-drop, lorc/hourglass, lorc/key, lorc/laurels, lorc/medal, lorc/padlock, lorc/scroll-unfurled, lorc/stopwatch, lorc/sun-radiations, lorc/sword-smithing, lorc/tied-scroll, lorc/wax-seal, lorc/brain; delapouite/abacus, delapouite/bellows, delapouite/blacksmith, delapouite/calendar, delapouite/chart, delapouite/covered-jar, delapouite/cpu, delapouite/database, delapouite/flag-objective, delapouite/laurels-trophy, delapouite/mesh-network, delapouite/stone-stack; carl-olsen/flame; lord-berandas/microscope.
Everything else (blade stages, anvil, furnace, fire, tray, medals, banner, tickets, barrel) is drawn in code.

## Fonts (Google Fonts, OFL)
Zilla Slab 500/600/700, Big Shoulders Display 700/800, Source Sans 3 400/600, Noto Serif SC 700/900 and Noto Sans SC 400/500 (zh fallbacks; screens are English).

## Mockup values I had to choose
- Dates: The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* are mockup dates (asterisk kept here only; the screen prints them plain). Rain or Shine 10/5/2026 is the app value.
- Node ticket: "Why" text "Understand how thinking machines are built", colour/shape chip set (8 shapes), selected chip.
- Hours of the Machine learning / Deep learning / Data / Research branches come from BRIEF (marked * there).
- Medal glyph assignment for specials (calendar, key, sun, flag, medal, stopwatch, hourglass, droplets, mesh-network); 25-Day Chain as the 13th brazier name.
- Frieze tier colours follow the Data rules tiers; 34 earned marks: hours 5, water 6, streak 12, specials 11.
- Goal-plate side labels ("next level", "rank", "medal") with the percentage shown only as the thin progress line (51.5 %, 9.2 %, 78 %).

## Deviations from the spec
- Ghost Masterwork (home): drawn with its hilt, so it spans x 320-743 of the scene instead of 378-702 (a blade without grip read as a dagger); it stays clear of the furnace and the stock tray (different y).
- Block lengths of stages 0-3 follow lengthFrac (61, 99, 144, 190) instead of the 120/260/300 sizes in step 3, so the sequence grows monotonically.
- Track pictograms are drawn rotated -36 degrees and stretched 1.55x across the blade so they stay readable at 56 px.
- Medallion face follows the rank band rule (silver for V) with a brass ring, instead of the all-brass gradient of 7.1.
- Banner cloth is 290 high (notch 276) so the swallowtail ends 12 px above the Guitar chip; the banner owns the full rank statement plus "Next: Journeyman, 227 h", and the Home top-bar crest shows only the medallion and LV 16.
- Streak coal tally (7 lit + 17 ghost, 24 in a row) sits above the furnace, plus 7 lit coals on the bed; ghost coals are not drawn behind the fire. Jars stand on the floor beam beside the caption instead of in front of the mouth.
- Ingot tray (home): all three stamps are on the objects (100, 10, 1); the empty bar and nugget slots are not drawn, only the third ingot mould as a dashed outline. The tray overlaps the lower right of the heat ring (it stands in front of it).
- Ingot tray (mastery): the centre-column stockpile now reuses the home tray objects (2 stamped ingots, 7 separate stamped bars, 3 nuggets about 11 px wide stamped 1) at about 0.76x; the third ingot mould is one dashed outline filled 73 percent (instead of the old 27-slot mesh).
- Rack 1 pitch 92 px (spec 88) to use the full width; water plates 162x48 instead of 150x50 (two rows plus title fit 124 px).
- Slot 6 shows "234 / 300 h - 66 h to go" in two short lines; the full sentence is in the Next strike spotlight.
- Equivalents plate is on Home only; the Shift planner is not on these screens (no region for it).
- Anvil is matte dark iron with a short thick top face and a stubby horn; the blade is raised 6 px on two spacer blocks and has a tang, so the blade is the brightest steel in the scene.
- Mastery viewer is shown in its idle state: the next-stage (VI) dashed overlay and its 'Next: Normalised (VI)' callout appear on hover or focus of the blade (callout as a tooltip with a focus ring); they are not drawn on this screenshot, and the track below already shows stage VI.
- Quench barrel is drawn with staves and 12 iron hoops, hoops 1-6 lit; the tier key moved into the lower band's title row and the medal rim notches are 3x5 px dark cuts.
- Rack-foot fire emblem is labelled 'Fire 7 d' (streak tier emblem). All animations pause when the window is hidden (visibilitychange adds a `paused` class to body).
- Graph and Mosaic tabs are tab buttons only; their pictures are not drawn.
- Top bar is laid out inside the 1152 px bar: the bar's items sit slightly left of the spec x positions.
