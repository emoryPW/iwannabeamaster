# C - Hour Isle / 时光岛

Build three static 1280x800 mockups (`home.html`, `mastery.html`, `achievements.html`) from this file plus `BRIEF.md`. Where this file and BRIEF differ, this file wins (see section 1).

**Pitch (EN).** Every practised hour is one tile of land. AI is an island of 273 hex tiles in six sectors (one per branch) around a keep that changes form with rank; five houses and one hut mark branch levels, a ghost tile shows the next step, and achievements are monuments on a Trophy Terrace. Cozy isometric, no sidebar.

**Pitch (ZH).** 每练一小时，岛上就多一块地砖：AI 现在是一座由 273 块六边形地砖组成的小岛，分成六个区域对应六个分支，中心的城堡随段位升级，每个区域有自己的地标。你亲手造出了看得见、数得清的东西，成就则是岛上的纪念碑。适合喜欢休闲建造和模拟经营的玩家。

## 1. Data rules (read first; they correct BRIEF where it differs)

- **Names** come from `src/shared/achievementData.ts`. Specials (BRIEF section 4 is outdated): Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Every Hour Accounted For, Your Own Yardstick, Benchmark Beaten, Milestone Maker, A Solid Hour, Deep Dive, Rest Is Part of the Plan, plus five hidden ones shown as "???". The 5,000 h water rung is "All Rivers, One Sea". Streak days 4, 6, 8, 9, 15 and 20 are "4-Day Chain", "6-Day Chain" ... (zh 连续 N 天).
- **Tiers.** Hours ladder: T1 (1 h), T2 (10, 50 h), T3 (100 to 7,500 h), T4 (10,000 h). Water ladder = hours tier minus 1, minimum 1: T1 (1, 10, 50 h), T2 (100 to 7,500 h), T3 (10,000 h), so the six earned water monuments are T1, T1, T1, T2, T2, T2 and none is gold. Streak: First Spark, Back to Back, Three in a Row, High Five and the N-Day Chains are T1; One Full Week and Double Digits are T2. Specials: Just as Planned, Sub-goal Cleared, Every Hour Accounted For, Milestone Maker, A Month of Practice are T2; A Hundred Practice Days and A Year of Practice are T3; every other special is T1.
- **Earned (34 of 111).** Hours 5 of 12 (1, 10, 50, 100, 200 h); water 6 of 12 (1 to 300 h); streak 12 of 65 (days 1-10, 15, 20; best 24); days, plan and specials 11 of 22 (the 11 listed in section 11). Dates: Rain or Shine and One Full Week read "Earned 10/5/2026" (what the app shows); The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* are mockup dates (keep the asterisk in notes.md). No other monument shows a date.
- **Pace.** "Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace" is this mastery's own 30-day average (about 24 min a day); the 53 min tile on Stats counts all masteries. Print the sentence, never the rate.
- **Levels.** Level = floor(sqrt(hours)); level L spans 2L + 1 h. AI Lv 16 = 256 h to 289 h (17 of 33 h, 51.5 %, 16 h to Lv 17). Guitar Lv 14 (Lv 15 at 225 h), Japanese Lv 3. Branch levels Math 7, Programming 6, Machine learning 7, Deep learning 6, Data 6, Research 5 (skill total 37); progress to the next level 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 %. Practice Level (all time 492 h 17 min) = Lv 22, 18.4 % to Lv 23.
- **Words.** No banned word of BRIEF 6.1 appears anywhere. The third demo benchmark is titled "Earlier target" with "Past target date. Pick a new one whenever you like."

## 2. Metaphor and number rules

Every practised hour is one hex tile of land, so the picture is countable. Nothing ever shrinks or weathers.

- **A mastery is an island** split into six sectors, one per top-level branch: AI = 269 whole tiles + six part tiles (0.8, 0.8, 0.6, 0.3, 0.9, 0.6 h) = 273.0 h (Math 51.8, Programming 41.8, Machine learning 58.6, Deep learning 47.3, Data 39.9, Research 33.6).
- **The keep** on a centre plaza (not an hour tile) changes form with rank: form = floor(rank / 2): tent, hut, timber hall, stone hall, tower keep, citadel (Practitioner = timber hall). Its ring meter shows Lv 16, 17 of 33 h.
- **Sector landmarks** grow with that branch's level = floor(sqrt(hours)): hut for Lv 3-5, house for Lv 6-9, hall for Lv 10-14, tower for Lv 15+ (Research Lv 5 = hut, the other five = houses).
- **Streak = lamps along the quay** (7 lit, 17 faint ghosts to the best of 24). **Rest Tokens = moorings** (1 boat of 3).
- **Plan blocks = work orders** with builder meeples. **Benchmarks = flags** planted on the tile that reaches the target (Programming tile 52). **Achievements = monuments** on a Trophy Terrace.
- **Other masteries = other islands in the same sea** (Guitar; Japanese archived and moored). The 10,000 h goal is a dashed outline in a true-scale mini-map.

## 3. Rank presentation

Six keep forms (tent, hut, timber hall, stone hall, tower keep, citadel) with a pennant on odd ranks; zh: 帐篷, 小屋, 木厅, 石厅, 塔楼, 城堡 (landmarks 小屋, 民居, 大厅, 高塔). The 12 ranks are also shown as a row of 12 mini keep icons on the Masteries page (ranks 0-4 coloured, 5-11 dashed blueprint) with thresholds 0, 10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, 10,000 h. Practitioner (rank 4) = timber hall with a cream plaque 'Practitioner'; Journeyman will add a pennant. The real rank name always prints on the keep plaque and under each mini keep icon (zh idiom beside it: 初出茅庐 ... 大师).

## 4. Palette

| Name | Hex | Use and contrast |
|---|---|---|
| Sea deep | #17708C | Sea bottom gradient and teal pill base; white text 5.6:1 |
| Sea light | #5BC0CF | Sea top; ink #12303D on it 6.5:1 |
| Foam | #E8F7FA | Foam strokes, bubbles |
| Sand | #F1D9A0 | Coast rim, quay; ink #20323A 9.6:1 (never red text on sand, 4.3:1) |
| Grass | #8CCB5E | Meadow tiles; ink 6.9:1 |
| Forest | #3E9A5B | Orchard and pine grove tiles (patterned) |
| Rock | #9DB0C2 | Quarry tile, keep plaza |
| Roof terracotta | #E2503B | Roofs (3.6:1 vs cream); label red #B7351F on cream 5.6:1 |
| Cream panel | #FFF8E8 | Pills and cards; ink #20323A 12.6:1, muted #4A5A64 6.8:1 |
| CTA sun yellow | #FFCF4A | Start practice with ink #12303D (9.4:1) |
| Teal pill | #17566B | Dark pills with cream text (7.7:1) |
| Outline ink | #1F3340 | 2 px outlines: 12.4:1 on cream, 6.2:1 on the light sea, 4.9:1 to 3.4:1 on the sea where islands sit (y 214-525). Keep every island above y 600; below that the deep sea drops the outline under 3:1 |

Coast edge = 2 px outline #1F3340 plus a 3 px foam stroke #E8F7FA outside it, so at least one of the two always reads 3:1 or better.

## 5. Fonts

Fredoka 600 (headings and numerals), Nunito 600/800 (body), ZCOOL KuaiLe (zh display), Noto Sans SC 500/700 (zh body).
Google Fonts query: `Fredoka:wght@500;600;700`, `Nunito:wght@400;600;800`, `ZCOOL+KuaiLe`, `Noto+Sans+SC:wght@400;500;700`.

## 6. Icons

All under `/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/` (CC BY 3.0; list every icon in notes.md).

| Use | Full path |
|---|---|
| Dock Home | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/castle.svg |
| Dock Plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/calendar.svg |
| Dock Masteries | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/island.svg |
| Dock Achievements | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/laurels-trophy.svg |
| Dock Stats | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/chart.svg |
| Dock Benchmarks | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/flag-objective.svg |
| Dock Log | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/scroll-unfurled.svg |
| Dock Settings | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/cog.svg |
| Start practice | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/ship-wheel.svg |
| Mode: stopwatch | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/stopwatch.svg |
| Mode: hourglass | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/hourglass.svg |
| Moorings | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/anchor.svg |
| Boats | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/sailboat.svg |
| Pier | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/wooden-pier.svg |
| Harbour | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/harbor-dock.svg |
| Village landmark | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/huts-village.svg |
| Village landmark | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/village.svg |
| Barn | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/barn.svg |
| Greenhouse | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/greenhouse.svg |
| Windmill | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/windmill.svg |
| Watchtower | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/watchtower.svg |
| Observatory | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/observatory.svg |
| Lighthouse | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/lighthouse.svg |
| Palm tree | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/palm-tree.svg |
| Oak | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/oak.svg |
| Pine tree | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/pine-tree.svg |
| Fountain | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/water-fountain.svg |
| Waves | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/waves.svg |
| Stone bridge | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/stone-bridge.svg |
| Camp | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/campfire.svg |
| Tent | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/camping-tent.svg |
| Branch: Math | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/abacus.svg |
| Branch: Programming | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/cpu.svg |
| Branch: Machine learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/brain.svg |
| Branch: Deep learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/mesh-network.svg |
| Branch: Data | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/database.svg |
| Branch: Research | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lord-berandas/microscope.svg |
| Terrace glyph: streak | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/carl-olsen/flame.svg |
| Terrace glyph: practice days | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/sun-radiations.svg |
| Terrace glyph: specials | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/key.svg |
| Terrace glyph: hidden | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/padlock.svg |

Procedural (code): hex tiles, keep and landmark prisms, ring meter, quay lamps, obelisks, fountains, braziers, plinths.

## 7. Signature pictures (drawing steps)

**7.1 The Island** (SVG scene 1280x800; Home tile width 30, mastery page tile width 28).
1. Projection: pointy-top hex, axial (q, r); screen x = cx + tw x (q + r / 2), y = cy + 0.475 tw x r (flattened 2:1 look). Tile top polygon for tw 30 (scale with tw): (0,-9.5) (15,-4.75) (15,4.75) (0,9.5) (-15,4.75) (-15,-4.75); side thickness 7 px (tw 30): left face (-15,4.75) (0,9.5) (0,16.5) (-15,11.75), right face mirrored; face tones = top colour, x0.80 (left), x0.64 (right).
2. Placement (deterministic): for ring d = 1..11 walk the six sides i = 0..5 (start at (-d,+d), step directions (+1,0), (+1,-1), (0,-1), (-1,0), (-1,+1), (0,+1), d tiles per side, each side includes its start corner); side i is sector i (0 Math, 1 Programming, 2 Machine learning, 3 Deep learning, 4 Data, 5 Research). A sector takes its tiles in ring order, then walk order: whole = floor(hours) tiles (51, 41, 58, 47, 39, 33 = 269), then ONE part tile drawn as a pie of fraction (0.8, 0.8, 0.6, 0.3, 0.9, 0.6) over a sunken tile, then ONE dashed ghost outline for the next tile (53, 43, 60, 49, 41, 35 tiles drawn per sector). Ring 0 is the keep plaza (stone tile, not an hour). Result: six wedges (Machine learning reaches ring 11, Research ring 8).
3. **Island box (measured).** tw 30: 600x311 px; the keep sits 255 px from the left and 152 px from the top of the box. Home: put the box's top-left at (330,214), so the keep is at (585,366). tw 28: 560x290 px, keep at 238 px from the left and 142 px from the top; mastery page: top-left (380,100), keep at (618,242). Keep every island above y 600.
4. Ground per sector = colour + pattern so branches are never colour-only: Math paddy #B7D96B with parallel stripes, Programming orchard #4E9E5F with round tree dots, Machine learning pine #2F6F4F with small triangles, Deep learning meadow #8CCB5E with pink dots #F4A9B8, Data quarry #A8A7AE with crosses, Research reed #C9B26B with vertical ticks. Painter order: sort by y then x, draw side faces then top.
5. Coast: a tile with a missing neighbour gets a #F1D9A0 rim stroke on the exposed edges, a 2 px #1F3340 outline and a 2 px #E8F7FA foam stroke 3 px outside (blur .6).
6. Sea: linearGradient #5BC0CF (top) to #17708C (bottom), 20 static foam arcs, island shadow ellipse (blur 8, #0E4A5E at .25), 3 cloud-shadow ellipses blur 12 at .12.

**7.2 Buildings** are parametric prisms with an iso(x,y,z) helper, u = 15 px: box (w,d,h) = top rhombus + two side faces; walls cream #F7EBD2 (left #E8D8B8, right #D9C59E), gable roof #E2503B (left #C8402B, right #A9361F), windows #FFD96B 4x5 px, door #7A4A2B. Keep (timber hall) = 2x2 prism h26 + gable roof + chimney; hut = 1x1 h12 with a cone roof; house = 1.4x1.4 h18; landmarks stand on the outermost whole tile of each sector.

**7.3 Keep ring meter:** an ellipse arc (rx46, ry24, stroke 5 #FFCF4A over a #1F3340 .25 trough) around the keep from the top clockwise for 51.5 % (17 of 33 h) with a plate 'Lv 16'.

**7.4 Mini-map (true scale):** dashed disc r60 (Master island = 10,000 tiles) with a filled disc r9.9 (sqrt(273 / 10000) = 16.5 % of the radius, so area = hours) at its centre; caption 'True scale: 273 of 10,000 tiles (2.7 %)'.

**7.5 Small islands** (Guitar, Japanese) use a plain ring walk (no sectors, one meadow colour) at tile width 12: Guitar 206 whole tiles + one 0.8 part tile, Japanese 12 + 0.5; not to scale and labelled with tile counts.

**7.6 Day ring:** a sun disc over the north-west sky of the island, r48, inner ring closed (30 min) + outer gold arc 50 % (+15 min), '45 / 30 min'.

**7.7 Idle motion:** two sailboats bob (translateY +-2 px, 8 s) and one chimney smoke loop (opacity, 6 s), paused when hidden.

**7.8 Trophy Terrace:** four long stone slabs (iso boxes, top parallelogram 1,200x20, front face 10 px #C9BE9F/#A8A08A), one per ladder family; monuments are small prism generators: obelisk 28x64 (hours), fountain with 1-3 basins (water), brazier bowl on a post (streak), 30 px pedestal (specials); lit = tier-coloured stone (T1 bronze #C98A4B, T2 silver #C9CED4, T3 gold #F2C14E, T4 gilded #F0D36A with a vermilion rim) with a soft glow; unearned = dashed blueprint outline #1F3340 at .5 with the rung number. Tier plinth shapes: T1 round, T2 hexagon, T3 square, T4 star.

## 8. Shell (every screen; no sidebar)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Practice bubble | 12 | 8 | 64 | 64 | Cream disc, 2 gold rings (floor(22 / 10)), thin progress ring 18.4 %, numeral '22' |
| Practice pill | 80 | 20 | 128 | 40 | 'Practice Lv 22' / '492 h 17 min' |
| Timer pill | 220 | 14 | 724 | 60 | Items below |
| ~Node chip | 232 | 20 | 260 | 48 | 'AI > Math > Math: Review > Exercise 3' |
| ~Mode switch | 498 | 24 | 72 | 40 | Stopwatch / hourglass |
| ~Elapsed | 576 | 24 | 68 | 40 | '00:00' Fredoka 600 24 px |
| ~Start practice | 650 | 20 | 184 | 48 | Sun-yellow button with a 4 px bottom lip, ship-wheel icon; on every screen |
| ~Pause, Stop | 842 | 24 | 88 | 40 | Two 40 px buttons |
| Streak pill | 952 | 14 | 316 | 60 | Row 1: '7 days - best 24', 3 moorings (1 boat), Steam buoy dot (10 px at x 1250). Row 2: 24 quay lamps (7 lit yellow, 17 ghost outline; 6 px wide, 9 px pitch) |
| Dock | 230 | 706 | 820 | 74 | 8 round 56 px buttons (cream, 2 px outline) at x 290 + 100 i (centres), 12 px labels below; active has a sun-yellow ring |

## 9. Home (sea background full-bleed)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Today's plan card | 20 | 92 | 290 | 378 | Header + three work orders |
| Island zone | 330 | 200 | 600 | 400 | Island box top-left (330,214) |
| ~Day ring | 330 | 120 | 100 | 100 | Sun disc NW of the island |
| Guitar island card | 980 | 100 | 284 | 150 | Small island and plate |
| Japanese islet card | 980 | 262 | 284 | 70 | Moored islet |
| Goals card | 980 | 344 | 284 | 216 | Four chips and hairline |
| Mini-map | 20 | 500 | 190 | 190 | True-scale disc and legend |
| Dock | 230 | 706 | 820 | 74 | From shell |

- **Today's plan card:** header 'Today's plan' + '1 of 3 blocks done' + 'Add a block' (y 92-124); three work orders 270x104 at y 128, 240, 352: 08:00 'AI > Math > Math: Basics > Exercise 4' 30 min, flag planted, 'Done'; 14:00 'AI > Math > Math: Review > Exercise 3' builder at work with a 15 of 30 min pie and 'Start timer'; 20:00 'Guitar > Technique > Technique: Drills > Exercise 1' 30 min, a boat waits at the Guitar island, 'Start timer'.
- **Island:** the keep (timber hall, plaque 'Practitioner') with the Lv 16 ring meter (51.5 %, '17 of 33 h'), 269 whole tiles + 6 part tiles (273.0 h), five houses and one hut (Research Lv 5), a ghost flag on the 52nd Programming tile tagged 'Next checkpoint 41.8 of 51.8 h by 4 Nov 2026', six dashed ghost tiles on the frontier; the sun-disc day ring above the north-west shore (no island tile enters the ring's box, x 330-430 and y 120-220).
- **Guitar island card:** small island plus plate 'Guitar - Apprentice - Lv 14 - 206 tiles - 43.2 h to Practitioner'. **Japanese islet:** 'Japanese - Explorer - Lv 3 - 12 tiles - archived (moored)'.
- **Goals card (budget 24 + 4 x 36 + 3 x 6 + 24 = 210 of 216):** chips 'Level 17 - 16 h', 'Journeyman - 227 h', 'Monument - Three Hundred Strong - 66 h' and 'Master - 9,727 h' with a 2.7 % hairline.
- **Mini-map:** legend '1 tile = 1 hour'.
- **Two-second read.** Where = the keep and 'Practitioner'. How far = a countable island of 273 tiles beside the 2.7 % mini-map. Next = ghost tiles and the goal chips.

## 10. AI mastery page (Masteries active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| ~Island box | 380 | 100 | 560 | 290 | tw 28, keep at (618,242) |
| Sector chips | 24 | 92 | 270 | 318 | Six chips 270x48, 6 px gaps |
| Ledger chip | 1000 | 92 | 256 | 100 | Totals and pace |
| Mini-map inset | 1060 | 200 | 196 | 210 | True-scale disc |
| Rank row | 24 | 428 | 1232 | 52 | 12 mini keeps |
| Tabs | 24 | 486 | 400 | 32 | Outline (active) / Graph / Mosaic |
| Outline | 24 | 524 | 736 | 176 | Rows 34 px, 5 visible, bottom fade, list scrolls |
| Node panel | 780 | 486 | 476 | 214 | Three-column form |
| Dock | 230 | 706 | 820 | 74 | From shell |

- **Sector chips** (branch icon, pattern swatch, name, Lv, hours; selecting a chip highlights its tiles): Math Lv 7 51.8 h, Programming Lv 6 41.8 h, Machine learning Lv 7 58.6 h, Deep learning Lv 6 47.3 h, Data Lv 6 39.9 h, Research Lv 5 33.6 h.
- **Ledger chip** (5 lines of 13 px): '273.0 h of 10,000 h (2.7 %)', 'Rolled 273 h counts for rank', 'Credited 234 h counts for Steam', 'Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace' (2 lines).
- **Rank row:** 12 mini keep icons (36 px) at 100 px pitch with hour thresholds (0, 10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, 10,000 h) and rank names: 0-4 coloured, 5-11 dashed blueprint.
- **Outline rows (5 visible):** Artificial Intelligence 273.0 / 10,000 h Lv 16; Math Lv 7 51.8 / 1,000 h; Math: Basics Lv 4 19.4 / 200 h; Math: Drills Lv 3 9.0 / 200 h; Math: Projects Lv 3 10.1 / 200 h; Math: Review Lv 3 13.3 / 200 h fades in as the 6th; Programming Lv 6 41.8 / 1,000 h (its checkpoint flag is on the island) follows in the scroll.
- **Node panel** (three columns of 148 px, budget 152 of 194): 'Mastery name' and 'Why (optional)'; colour chips with pattern swatches and 'Plan'; 'Allocation' hatched strip '6,000 h planned, 4,000 h unplanned' (also drawn on the island as open hatched sand beyond the shore) with 'Fill unplanned' and 'Distribute evenly' stacked.
- **Graph tab:** keep + roads to six landmarks + side paths to plots (road width = sqrt(hours)). **Mosaic tab:** a flat 100 x 100 sheet filled in growing-square order (16 x 16 + 17), coloured by branch with a pattern per branch.

## 11. Achievements page: the Trophy Terrace (Achievements active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header pill | 20 | 84 | 1240 | 80 | Counter, link, Recently earned |
| Terrace 1 Hours | 20 | 170 | 1240 | 150 | 12 obelisks at 98 px pitch |
| Terrace 2 Water | 20 | 326 | 1240 | 112 | 12 fountains |
| Terrace 3 Streak | 20 | 444 | 1240 | 100 | 13 braziers at 90 px pitch |
| Terrace 4 Days and specials | 20 | 550 | 1240 | 150 | Two rows of 11 at 104 px pitch |
| Dock | 230 | 706 | 820 | 74 | From shell |

- **Header pill:** 'Trophy Terrace' with '34 of 111' (Fredoka 56) and a ring of 111 notches (34 filled), link 'How credit works, on the honest page', 'Recently earned' One Full Week and Rain or Shine with a small flag; 'Show as list' toggle (sortable table with 'Sent to Steam' tags).
- **Terrace 1 'Hours on a single mastery 5 of 12'** (names 11 px in 2 lines, date line 11 px): five lit obelisks The First Hour (T1, 'Earned 4/3/2025*'), Warming Up (T2, '4/9/2025*'), Getting Serious (T2, '6/2/2025*'), The First Percent (T3, '9/14/2025*'), Rain or Shine (T3, 'Earned 10/5/2026'); the sixth, Three Hundred Strong, under scaffolding with a 78 % progress pole ('234 of 300 credited h - 66 h to go'); six blueprint obelisks Half a Thousand 500 h, Four Digits 1,000, Quarter-Master 2,500, Halfway Up the Mountain 5,000, The Last Stretch 7,500, I Wanna Be A Master 10,000 h.
- **Terrace 2 'Total hours 6 of 12':** 12 fountains: A Drop in the Ocean, Drop by Drop, Little by Little (T1 round bronze, 1 basin); A Small Stream, Steady Flow, Rising Water (T2 hexagon silver, 2 basins) flowing; A Strong Current 500 h next (dashed); Deep Water, Open Water, 'All Rivers, One Sea', Riding the Tide, The Whole Ocean as blueprints.
- **Terrace 3 'Streak 12 of 65':** 12 lit braziers (First Spark, Back to Back, Three in a Row, 4-Day Chain, High Five, 6-Day Chain, One Full Week (T2, 'new'), 8-Day Chain, 9-Day Chain, Double Digits (T2), 15-Day Chain, 20-Day Chain), a brass 'Best 24' plate in the title row, a dashed 13th brazier at 25 days.
- **Terrace 4 'Days and specials 11 of 22':** row 1 earned (pedestal 30 px, name 11 px in 2 lines): Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Your Own Yardstick, Benchmark Beaten, A Solid Hour, Deep Dive; row 2 blueprints Every Hour Accounted For, Milestone Maker, Rest Is Part of the Plan, A Month of Practice, A Hundred Practice Days, A Year of Practice, and five shrouded '???'.
- Tier = plinth shape and stone: T1 round bronze, T2 hexagon silver, T3 square gold, T4 star gilded.

## 12. Progress features

- Island growth: 1 h = 1 tile, 269 whole + 6 part tiles = 273.0 h; a session visibly fills a part tile (45 min = 0.75 of a tile).
- Ghost frontier: one dashed ghost tile per sector marks the next hour; the Programming checkpoint flag sits on tile 52 (41.8 of 51.8 h).
- Keep ring meter: Lv 16, 17 of 33 h (51.5 %), 16 h to Lv 17; keep form by rank (timber hall at Practitioner).
- True-scale mini-map: disc radius 16.5 % of the Master island (area = hours), caption 2.7 %.
- Branch landmarks by level: Math Lv 7, Programming Lv 6, Machine learning Lv 7, Deep learning Lv 6, Data Lv 6 houses, Research Lv 5 hut; chips with level progress 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 %.
- Quay lamps: 7 lit + 17 ghost (best 24); moorings 1 of 3; sun-disc day ring 45 of 30 min with a bonus lap.
- Archipelago at true relative area on the Masteries page (AI 273, Guitar 206.8, Japanese 12.5 tiles), your own masteries only.
- Year field: the 371 days as tilled plots (crop height = minutes, best day 3 h 05 min tallest) with a table; pace what-ifs as builder crews labelled 'explore a pace' (26.6, 13.3, 8.9, 6.7, 4.4 years).

## 13. Feel-strong mechanics

- You can count what you own: 273 tiles, 6 landmarks, a keep that changes form, 34 monuments; the island silhouette changes after every session.
- Rank-up (after practice): a new keep form replaces the old one and the camera pulls back; static final frame under Reduce Motion.
- The ghost frontier makes the next step concrete without a thin bar.
- Three islands in one sea show a life of practice, not one number.
- Practice-only cosmetics: each achievement unlocks one placeable decoration (The First Hour = a lamp post, Rain or Shine = a windmill); a history scrubber replays the island growing tile by tile on demand.

## 14. Motion and Reduce Motion

Two sailboats bob +-2 px over 8 s and one chimney smoke loops over 6 s (transform and opacity only), paused on visibilitychange and removed under Reduce Motion; the island and monuments are drawn once. History scrubber and rank-up camera pull are on demand or after practice only.

## 15. Accessibility

Tiles are not focusable; sectors, landmarks and monuments are buttons with name, hours and Lv; a table lists sector, hours, tiles, Lv and a second table the 111 monuments with status; branches by colour + tile pattern, tiers by plinth shape + stone colour; text only on cream or teal pills (5.6:1 or better); focus ring navy 2 px + cream 2 px; Reduce Motion static; no flashes; UI scale 80-200 %: the island scales by viewBox, pills wrap, the dock stays 8 buttons.

## 16. i18n

All labels are HTML on pills and chips (never inside the canvas); chips and work orders wrap to 2 lines; Fredoka and Nunito for English, ZCOOL KuaiLe display and Noto Sans SC body for zh; keep form and landmark names have zh equivalents (section 3); tile numbers and hours are numerals only.

## 17. Cost and risks

- **Cost XL (about 10-12 weeks).** IsleScene (hex ring walk, painter order, parametric buildings) as SVG up to about 1,500 tiles and one Canvas 2D layer above that, drawn on change only (10,000 tiles is about 30,000 polygons, still one frame); TerraceScene for achievements; dock + floating pills replace the sidebar; Outline stays the editing surface. Reuses `mosaic.ts` hour order, `svg.ts` rng, medal tiers, flame levels as lamp counts.
- **Risks.** Isometric art by code looks flat without three-tone faces, sand rim and foam (all mandatory in the spec); 10,000-tile islands need the Canvas path and a zoom-out rule; six sectors fit six-branch trees, other branch counts reuse the ring walk with 3 or 9 sides; the island is a view, not an editor; labels and plans must be HTML, not canvas; the biggest build of the six.

## 18. Kept from v1, graftable

- **Kept:** Mosaic hour order, medal tiers, flame levels (as lamp counts), `svg.ts` seeded rng, node panel and Outline logic.
- **Graftable:** hour tiles with the ghost frontier, the true-scale mini-map disc, the Practice-level bubble (a ring per 10 levels; already grafted into Ink Garden's sidebar) and builder-meeple work orders can move to any direction.
