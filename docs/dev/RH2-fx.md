# RH2 material-specific promotion FX

Preview (docs/design/pixel-quest/progression-preview): each material builder in art-mat1.js / art-mat2.js now returns
`promotion: { strip, n, dur }` (silver 12f/0.9s, gold 14f/1.1s, diamond 16f/1.2s, obsidian 14f/1.5s, amethyst 18f/1.8s;
64px frames, last frame blank, colours only from --m-* tokens). app.js plays `a.promotion` instead of the shared cyan `pix.burst`.
Helpers added to pix.js: `rng`, `promo` (clips each frame), `ray`. Thresholds 1/5/20/50/100 remain DEMO.

Production (skins/pixel/celebration/Burst.tsx + css/celebration.css), fx-fix pass: `rankRecipe(rank, master, outfit)` and
`tierRecipe(tier 1..4)` return { ramp, shape, rays, glints, chips, leaves, specks }; colours come from the --pq-t1..t4 ramp
variables (--cel-hi / --cel-lt / --cel-base), no new hex. Defect fixed: the Burst layer sits under the medal and the hero, so
rays that started at the focus centre were fully hidden, and the only visible light was a stage-high `.pq-cel-sweep` line
(read as a rendering glitch). Now:

- Rays carry an inner radius `r0` and start outside the art over the focus (gap of 2 art px or more, at least 6 art px visible
  inside the stage). The medal rays start at r >= 26 and avoid the corner pips; the hero rays use the real composed grid for
  ranks 6..11 and master (side rays beyond the wings). Stepped growth kept; the far tip is the ramp highlight.
- Sweeps are gone. Rim glints (`Glint { x, y, delay, size }`, 5..7 art px) are 4-point twinkles with a bright core, stepped
  3 px, full, 3 px, 1 px, then gone, placed just outside the occluder rim.
- Recipes per grade: tier 1 bronze `chips` = 10 chips (2 x 2) burst from the rim and fall 6 or 9 art px; tier 2 silver `sheen` =
  3 glints + 8 specks; tier 3 gold = 5 rays + 2 glints + 5 specks; tier 4 red gold = 10 rays + 4 glints + 6 specks with runes.
  Rank 6..8 `fan` = 4 rays + 1 crown glint; rank 9..11 `rays` = 6 rays + 3 glints (2 side + crown); master = faceted laurel
  (moved out 2 art px so the wings do not bury it) + 10 rays + 5 glints (4 + crown). Light counts rise tier1 10 < 11 < 12 < 20
  and level 1 11 < level 2 19 < master 43.
- Edge fix: the rank-up recipes no longer have a straight-up ray (it started at y = 6 and was cut by the stage top). A 5 art px
  crown glint at (105, 3) takes that slot; the remaining rays are mirrored pairs, the upper ones re-angled (50, 46/62 deg) so
  every ray plus its 2 px width and 2 px highlight tip stays inside x 1..209, y 1..99. A test checks this for every recipe.
- Rank-up specks are kept off the hero, emblem and tile boxes; medal specks sit on a ring around the medal.
- Unchanged: finite CSS steps only (CEL-04), every animation paused under html[data-hidden], nothing under Reduce Motion
  (Stage skips Burst/TierBurst) or Quiet, aria-hidden, no text. Longest animation is still pq-cel-speck (3.57 s); new ones end by 1.26 s.

Measured with .shots/designer-check frames (all animations paused at t, screen px changed versus t = 0; tallCol = longest
changed run in one column / stage height):

| stage  | before lit t450 | after lit t450 | after lit t800 | tallCol before / after |
| ------ | --------------- | -------------- | -------------- | ---------------------- |
| tier1  | 40              | 192            | 192            | 0.02 / 0.02            |
| tier2  | 1660            | 252            | 196            | 1.00 / 0.07            |
| tier3  | 1090            | 525            | 528            | 1.00 / 0.07            |
| tier4  | 1674            | 1081           | 1224           | 1.00 / 0.09            |
| rank6  | 1092            | 383            | 464            | 1.00 / 0.05            |
| rank9  | 1412            | 647            | 838            | 1.00 / 0.07            |
| master | 1857            | 1555           | 2059           | 1.00 / 0.10            |

The old counts were mostly the full-height sweep line; the new ones are rays, glints, chips and laurel that can be seen.
Seen at t = 450: tier 1 a ring of bronze crumbs around the round medal; tier 2 white twinkles on the hexagon rim; tier 3 five
short gold rays above the shield and two side glints; tier 4 ten rays round the star-burst with four glints; rank 6 four rays
fanned round the plumed head with a crown twinkle above it; rank 9 six rays and three glints; master laurel, ten rays and five glints round the winged hero. No ray touches the stage top.

Main still owns the final look: these numbers and the geometry tests prove visibility, not taste.
