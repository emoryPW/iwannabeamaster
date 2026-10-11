# B - Summit (home, mastery, achievements)

Mockups built from `specs/B-summit.md` and `BRIEF.md`. All three screens are self-contained 1280x800 HTML (inline CSS and SVG, Google Fonts link only). The panorama is plain static SVG drawn by a seeded script at build time (mulberry32, seed = hash('ai') + layer), so there is no drawing script at runtime; the one inline script only pauses the two drifting clouds when the window is hidden and sets `window.__ready`.

## What each screen shows

- **home.html** - full-bleed golden-hour Route Panorama. Hero peak with 12 camps on one switchback route (0-4 lit amber, 5-11 pale and dashed), climber disc at 4.092 of 11 (241.6 m), cloud sea at Camp 6, stars band above Camp 10, summit flag with the eagle crest, Guitar peak (Camp 3 marker) and a small snowed-in Japanese peak. Glass HUD: identity plate (AI, Camp 4 Practitioner, LV 16 pack badge, XP 17 / 33 h, 241.6 m), sun ring (45 / 30 min with the +15 min bonus arc), boot-print trail (7 gold, 17 ghost), Rest Tokens 1 of 3, honest true-scale strip (2.7 %) with biome legend and Table button, three pitch cards (08:00 done, 14:00 in progress 15 of 30 min, 20:00 planned), three goal chips (Level 17 - 16 h, Camp 5 - 227 h, Three Hundred Strong - 66 h) and six scene callouts.
- **mastery.html** - Artificial Intelligence on the snowfield page. Hero crop of the same panorama function (climber mid-frame), true-scale altimeter (12 camp ticks fanned, 2.7 % amber fill, you-marker), yardstick plate (Great Pyramid passed at 157 h, Eiffel Tower 373 h and 100 h away, Burj Khalifa 936 h), six branch flag chips with next-level rings, right plate (rank, Lv 16 / XP 17 of 33 h, next camp bar 23 of 250 h, rolled 273 h vs credited 234 h, 11.4 days nonstop = 6.8 work weeks, pace sentence), Outline / Graph / Mosaic tabs (Outline active) with 9 visible rows, Seven ledges card (+16, +35, +37, +39, +41, +43, +16 h; altitudes 255.7 ... 442.5 m; leg bar with level ticks) and Field notes.
- **achievements.html** - the Summit Register. 34 of 111 plate, Recently earned (One Full Week, Rain or Shine, "new"), List button, 111-pennant bunting (34 filled in tier shapes and metals, 77 outlines), band 1 peaks (5 of 12, Three Hundred Strong half hoisted at 78 %), band 2 terraced pools (6 of 12, A Strong Current next), band 3 waymark posts (12 of 65, Best 24 banner, dashed 25-day post), band 4 suns and embroidered patches (11 of 22, five "???").

## Icons (game-icons.net, CC BY 3.0 - credit line to ship: "Icons by Lorc, Delapouite and Caro Asercion, game-icons.net, CC BY 3.0")

delapouite: mid-summit, hut, binoculars, level-end-flag, notebook, camping-tent, rope-coil, stairs-goal, backpack, tower-flag, summits, river, great-pyramid, calendar, pencil, split-arrows, waterfall
lorc: treasure-map, mountains, medal, cog, footprint, compass, stopwatch, hourglass, sunrise, mountaintop, pine-tree, eagle-emblem, sun-radiations, padlock
caro-asercion: mountain-climbing

Beyond the spec table, three icons were added for patches: delapouite/pencil (Penciled In), delapouite/split-arrows (Divide and Conquer), delapouite/waterfall (Deep Dive; it is the spec's alt water icon). Patch icons otherwise reuse listed icons (calendar, mountaintop, sunrise, stopwatch, stairs-goal, great-pyramid, tower-flag, hourglass, notebook, level-end-flag, rope-coil, padlock). Drawn in code, not icons: mountain, ridges, route, pennants, branch flag shapes (circle, square, triangle, diamond, pentagon, star; hexagon and plus used only as extra colour-chip shapes), altimeter, stairs, bunting, waymark posts, pools, the Eiffel Tower and Burj Khalifa silhouettes, sun ring.

## Fonts (Google Fonts, OFL)

Barlow Condensed 600/700 (headings, numerals, signage), Barlow 400/500/600 (body), Noto Sans SC 400/500/700 (fallback for zh; no zh text on these English mockups).

## Mockup values I had to choose

- Mountain, ridge and route jitter come from seeds (`hash('ai')` + 5, 12, 31, 40, 41, 55, 77); route switchbacks are computed from the real peak edge with a margin so the route stays on the peak.
- Camp coordinates are `at(L x i / 11)` on a polyline of the route curve; climber at 0.372 of the arc length.
- Cloud-sea band is drawn at the Camp 6 height; stars band is 46 seeded dots in an arc above the summit.
- Mastery hero crop: viewBox 1136x300 at scale 1, climber placed at (560, 185) inside the crop.
- Altimeter label fan: min 15.5 px spacing, labels read "camp number, altitude".
- Branch chip next-level rings are a 3 px bar under each chip (18.7, 44.6, 64.0, 86.9, 30.0, 78.2 %).
- Branch colours (with shapes, never colour alone): Math #FF9E6D circle, Programming #7FE0D0 square, Machine learning #FFC83D triangle, Deep learning #A9B8FF diamond, Data #F5A3D0 pentagon, Research #B6E36B star.
- Outline mini-bars use branch colour; Field notes content ("Add a line, only for you" placeholder, 60 / 40 allocation hatch) is placeholder text.
- Tier colours: T1 #C98A4B, T2 #C9CED4, T3 #F2C14E, T4 #BDEBFF. Patch fills are radial gradients of the T1 and T2 metals.
- Water pool thresholds follow the hours ladder (1, 10, 50, 100, 200, 300, 500, 1,000, 2,500, 5,000, 7,500, 10,000 h).
- Dates: The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* are mockup dates (asterisk kept here, not drawn on the screen). Rain or Shine and One Full Week read 10/5/2026 as the app shows (the "new" tags carry no date on One Full Week).
- Pitch card labels "Pitch 1/2/3" and "Logged +30 min" are mockup copy.

## Deviations from the spec, and why

1. **Route start** moved up from y 640 to y 592 and the foreground ridges raised (baselines 668 / 700, pines along the left and right edges): the spec positions would put Camp 0 and all foreground art under the honest strip and pitch cards.
2. **Route switchbacks** are computed against the actual peak outline instead of the example points, because the example (700,190) falls outside the peak.
3. **Honest strip** is 32 px high (y 614-646) instead of 16 px so a 4 px hairline, a 12.5 px sentence, the biome legend and the Table button fit; the legend (meadow, bare rock, cloud sea, stars) lives in it.
4. **Camp 4** tent, pennant and badge are shifted 15 px left of its route point so the climber disc (17 px beyond it) does not cover them.
5. **Altimeter** panel is 100 x 288 (ruler 276 as specified); the 90 px width left no room for yardsticks, so the caption and the three yardsticks sit in a glass plate beside it, and the right plate was narrowed to x 912-1250 to keep the branch chips at 104 px. Camp labels are number + altitude only.
6. **Hero crop** is scale 1.0 (not enlarged) so the route and several camps remain readable; the summit is not in the crop.
7. **Mastery page camp chips**: only the climber chip is drawn on the hero (Camp 4 / Camp 5 chips collided with the right plate); the right plate states both camps.
8. **Streak band** uses an 80 px pitch (not 84) so the Best 24 flag and the dashed 25-day post both fit inside x 1244; the "Show all 65 rungs" link sits in the band header rather than at the right.
9. **Bunting** earned pennants hang filled and in colour, unearned hang as outlines (no separate "raised" geometry at 8 px). Family boundaries carry small gold knots.
10. **Ledges stairs** put the first ledge at the bottom, so the label column reads Camp 5 at the top down to Level 17 at the bottom.
11. Navigation separators use the single angle quotation mark instead of ">".
12. The Graph and Mosaic tabs are drawn only as tab labels (Outline is the active view).

## Accessibility and tone notes

Plates are #0E1838 at 86 %; all body text is cream #FFF8EC or muted #C9D3F0 on them. Tier is shape plus metal; branches differ by flag shape. No banned word from BRIEF 6.1 appears in any string. Clouds drift 20 px over 120 s (CSS transform), pause on `visibilitychange` and stop under `prefers-reduced-motion`. A Table button is shown on Home for the camp table alternative.

## Fix round 1 changes

- home: boot-print trail is now two snaking rows of 12 (13 px prints, 19 px pitch, alternating +-3 px) with "7" and "24" ticks; added "Camp 4 - Practitioner" and "Base Camp - Newcomer" chips; Camp 4 pennant flies left, clear of the climber halo; Camp 5 callout cut to 3 lines and moved next to Camp 5; Japanese peak raised (apex y 540); Guitar chip re-broken; star band has 36 extra brighter dots under the Camp 10 leader.
- mastery: hero crop shifted up 45 px (viewBox y 351) with a dark fade band behind the branch chips, so camps 0-2 no longer poke between chips; "Summit 8,849 m" up-arrow marker at the top edge (the peak itself stays cropped); Field notes columns are 164 px with a 16 px right margin and the caption is "6,000 planned - 4,000 open"; Programming benchmark is a pill with the gold tower-flag icon ("51.8 h - 4 Nov 2026", tooltip "Next checkpoint, about 20 min a day"; the word "checkpoint" is dropped from the visible text for width).
- achievements: tier legend is right-aligned in the band 1 header; unearned flag poles dropped 12 px; 66 h chip sits above the Three Hundred Strong flag; pools step down more steeply with water channels joining them; suns are drawn in code (disc + 12 rays); patches scaled to 86 %, labels clear the plate bottom by about 10 px; sun labels all 2 lines; counter is 52 px with an eagle-emblem crest.
