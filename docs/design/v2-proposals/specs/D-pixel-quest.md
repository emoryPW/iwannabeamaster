# D - Pixel Quest / 像素远征

Build three static 1280x800 mockups (`home.html`, `mastery.html`, `achievements.html`) from this file plus `BRIEF.md`. Where this file and BRIEF differ, this file wins (see section 1).

**Pitch (EN).** A cozy 16-bit RPG. You are a pixel hero: Level = floor(sqrt(hours)) so AI is LV 16 with a 33-pip XP bar (17 lit), the 12 ranks are regions of an overworld road with fog ahead, gear changes with rank, the plan is a quest log and achievements fill a 111-slot inventory.

**Pitch (ZH).** 16 位 JRPG 风格：你是一名像素英雄，等级 = 小时数的平方根（AI 现在是 16 级，距离 17 级还差 16 小时），经验条由 33 个小格组成，每格就是 1 小时。十二个段位是大地图上的十二个地点，装备随段位升级，成就是背包里的 111 个格子。Steam 玩家一眼就能认出这是游戏。

## 1. Data rules (read first; they correct BRIEF where it differs)

- **Names** come from `src/shared/achievementData.ts`. Specials (BRIEF section 4 is outdated): Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Every Hour Accounted For, Your Own Yardstick, Benchmark Beaten, Milestone Maker, A Solid Hour, Deep Dive, Rest Is Part of the Plan, plus five hidden ones shown as "???". The 5,000 h water rung is "All Rivers, One Sea". Streak days 4, 6, 8, 9, 15 and 20 are "4-Day Chain", "6-Day Chain" ... (zh 连续 N 天).
- **Tiers.** Hours ladder: T1 (1 h), T2 (10, 50 h), T3 (100 to 7,500 h), T4 (10,000 h). Water ladder = hours tier minus 1, minimum 1: T1 (1, 10, 50 h), T2 (100 to 7,500 h), T3 (10,000 h), so the six earned water items are T1, T1, T1, T2, T2, T2 and none is gold. Streak: First Spark, Back to Back, Three in a Row, High Five and the N-Day Chains are T1; One Full Week and Double Digits are T2. Specials: Just as Planned, Sub-goal Cleared, Every Hour Accounted For, Milestone Maker, A Month of Practice are T2; A Hundred Practice Days and A Year of Practice are T3; every other special is T1.
- **Earned (34 of 111).** Hours 5 of 12 (1, 10, 50, 100, 200 h); water 6 of 12 (1 to 300 h); streak 12 of 65 (days 1-10, 15, 20; best 24); days, plan and specials 11 of 22 (the 11 listed in section 11). Dates: Rain or Shine and One Full Week read "Earned 10/5/2026" (what the app shows); The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* are mockup dates (keep the asterisk in notes.md). Other items show a date only in the detail window ('10/5/2026').
- **Pace.** "Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace" is this mastery's own 30-day average (about 24 min a day); the 53 min tile on Stats counts all masteries. Print the sentence, never the rate.
- **Levels.** Level = floor(sqrt(hours)); level L spans 2L + 1 h. AI Lv 16 = 256 h to 289 h (17 of 33 h, 51.5 %, 16 h to Lv 17). Guitar Lv 14 (Lv 15 at 225 h), Japanese Lv 3. Branch levels Math 7, Programming 6, Machine learning 7, Deep learning 6, Data 6, Research 5 (skill total 37); progress to the next level 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 %. Practice Level (all time 492 h 17 min) = LV 22.
- **Words.** No banned word of BRIEF 6.1 appears anywhere. The third demo benchmark is titled "Earlier target" with "Past target date. Pick a new one whenever you like."

## 2. Metaphor and number rules

You are the hero of a 16-bit RPG and real hours are the only experience. No HP, hearts, gold, energy or game over anywhere; outfits are cosmetics earned by hours only.

- **Level = floor(sqrt(hours)):** AI is LV 16 of 100 (LV 17 at 289 h). The XP bar is made of hours: level L spans 2L + 1 h, so LV 16 has 33 pips and 17 are lit (51.5 %, 16 h to go); under it the same fact in minutes (1,020 of 1,980 XP, 1 XP = 1 minute, a unit not a currency).
- **Ranks = 12 regions** of an overworld road (hero at 4.092 of 11) and 4 outfit tiers. **Six branches = six skills** with their own levels (Math 7, Programming 6, Machine learning 7, Deep learning 6, Data 6, Research 5; skill total 37).
- **Streak = a campfire** (7 logs, 17 ghost logs to the best of 24). **Rest Tokens = Tents** (1 of 3). **Plan blocks = quests** (done, in progress, planned). **Benchmarks = signposts. Achievements = a 111-slot inventory.** **Mosaic = a fog-of-war map:** one tile revealed per hour. **Practice Level** (all time 492 h 17 min) = LV 22.

## 3. Rank presentation

12 overworld regions on one road, equally spaced (stated; hour labels inside each tile: 0, 10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, 10,000 H). The real rank name prints on a sign above every tile (signs alternate between two rows so 12-character names fit). The hero token stands at 4.092; Bayer-dithered fog covers regions beyond the next one.

| # | Region (EN) | 区域 (ZH) | Rank on the sign | Landmark icon |
|--:|---|---|---|---|
| 0 | Campsite | 营地 | Newcomer | camping-tent |
| 1 | Crossroads | 岔路口 | Explorer | wooden-sign |
| 2 | Village | 村庄 | Learner | huts-village |
| 3 | Smithy | 铁匠铺 | Apprentice | anvil |
| 4 | Hilltop Town | 山城 | Practitioner | village |
| 5 | Mountain Pass | 山口 | Journeyman | fuji |
| 6 | Lake Town | 湖城 | Adept | wooden-pier |
| 7 | Forest Keep | 林中堡 | Specialist | pine-tree |
| 8 | Castle | 城堡 | Expert | castle |
| 9 | Sky Bridge | 天桥 | Virtuoso | stone-bridge |
| 10 | Star Temple | 星殿 | Luminary | observatory |
| 11 | Master's Tower | 大师塔 | Master | watchtower |

Four hero outfits by rank group (zh in brackets): cloth (布衣) ranks 0-2, leather and mail with iron cap and small shield (皮甲) ranks 3-5, plate with plume and cape (板甲) ranks 6-8, gold with a halo (金辉) ranks 9-11; the next outfit is a silhouette. Gear slots: HEAD 头部, BODY 身体, HAND 手持. The overworld status line reads 'YOU ARE IN: HILLTOP TOWN (PRACTITIONER)'.

## 4. Palette

| Name | Hex | Use and contrast |
|---|---|---|
| Void | #1A1C2C | Page and deepest shade; #F4F4F4 text 15.3:1; orange #EF7D57 text only here (6.2:1) |
| Navy | #29366F | Window fill; white 10.3:1, yellow 7.7:1, cyan 8.3:1, silver #94B0C2 5.0:1 (never orange text on navy: 4.2:1) |
| Silver | #94B0C2 | Window inner border (5.0:1 on navy) and muted text (7.4:1 on void) |
| Yellow | #FFCD75 | Numerals, lit XP pips, START button with ink #1A1C2C (11.4:1) |
| Cyan | #73EFF7 | Bonus, links, selection (12.4:1 on void) |
| Orange | #EF7D57 | Accent text on void only; shield and sand graphics |
| Red | #B13E53 | Shield, rims, quest stamps: sprites only, always beside a light pixel (2.96:1 on void, so never a lone indicator); white text on it 5.2:1 |
| Lime | #A7F070 | Done ticks; ink text on lime 12.3:1 |
| Green | #38B764 | Grass and the Steam LED (graphic); ink text on it 6.5:1, never white (2.4:1) |
| Blue | #3B5DC9 | Tunic, sky band; white text 5.3:1 |
| Plum | #5D275D | Leather and boots; white text 10.0:1 |
| Slate / ink-blue | #566C86 / #333C57 | Unlit outlines on void only (3.1:1) / unlit pips (silver outline 4.8:1 on it, lit yellow pip 7.4:1) |
| Sky / teal / white | #41A6F6 / #257179 / #F4F4F4 | Sky bands, glints / hills / text |

## 5. Fonts

Pixelify Sans 500-700 (UI and numerals, 16 px and up in multiples of 4), Press Start 2P (only the LV number and LEVEL UP / QUEST COMPLETE banners, 16 px and up), Silkscreen (12 px caps labels), Noto Sans SC 700 for zh in plain panels (no pixel CJK font on Google Fonts; keep zh at 16 px or more). Settings toggle 'Readable text' swaps Pixelify Sans for Inter.
Google Fonts query: `Pixelify+Sans:wght@500;600;700`, `Press+Start+2P`, `Silkscreen`, `Noto+Sans+SC:wght@500;700`.

## 6. Icons

All under `/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/` (CC BY 3.0). Every icon is pixelated at runtime (section 7.1); list each in notes.md.

| Use | Full path |
|---|---|
| Menu Home | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/house.svg |
| Menu Plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/calendar.svg |
| Menu Masteries | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/island.svg |
| Menu Achievements | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/trophy.svg |
| Menu Stats | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/chart.svg |
| Menu Benchmarks | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/flag-objective.svg |
| Menu Log | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/scroll-unfurled.svg |
| Menu Settings | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/cog.svg |
| Tent (Rest Tokens, Campsite) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/camping-tent.svg |
| Campfire | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/campfire.svg |
| Flame (streak HUD) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/carl-olsen/flame.svg |
| Backpack | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/backpack.svg |
| Compass | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/compass.svg |
| Mode: stopwatch (items too) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/stopwatch.svg |
| Mode: hourglass (START sprite, water items) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/hourglass.svg |
| Item: practice days | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/sun-radiations.svg |
| Item: total hours | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/droplets.svg |
| Item: specials | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/key.svg |
| Item: hidden | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/padlock.svg |
| Item: plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/spell-book.svg |
| Item: set reward | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/skoll/open-treasure-chest.svg |
| Region 2 Village | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/huts-village.svg |
| Region 1 Crossroads | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/wooden-sign.svg |
| Region 4 Hilltop Town | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/village.svg |
| Region 3 Smithy | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/anvil.svg |
| Region 5 Mountain Pass | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/fuji.svg |
| Region 6 Lake Town | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/wooden-pier.svg |
| Region 7 Forest Keep | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/pine-tree.svg |
| Region 8 Castle | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/castle.svg |
| Region 9 Sky Bridge | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/stone-bridge.svg |
| Region 10 Star Temple | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/observatory.svg |
| Region 11 Master's Tower | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/watchtower.svg |
| Class item (AI) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/circuitry.svg |
| Class item (Guitar) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/guitar.svg |
| Skill: Math | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/abacus.svg |
| Skill: Programming | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/cpu.svg |
| Skill: Machine learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/brain.svg |
| Skill: Deep learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/mesh-network.svg |
| Skill: Data | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/database.svg |
| Skill: Research | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lord-berandas/microscope.svg |

Procedural sprites: hero, campfire frames, hand cursor, fog, terrain tiles.

## 7. Signature pictures (drawing steps)

**7.0 Grid and windows.** Logical canvas 320x200 drawn at 4x = 1280x800 (3x at the 960x640 minimum; snap to integer scales). One logical pixel = 4 px; every rect, gap, font size and position is a multiple of 4 px (hence 8 px pips with 4 px gaps, 12 px bar height). Canvases use `image-rendering: pixelated`, SVG uses `shape-rendering: crispEdges`. Window = 4 px #1A1C2C outer border, 4 px #94B0C2 inner border, #29366F fill, 4 px #3B5DC9 highlight on the top and left inner edge, 4 px #1A1C2C shade on the bottom and right, notched corners (8 px cut), hard 4 px shadow #1A1C2C; pressed button = shift 4 px.

**7.1 Icon pixelator** (about 25 lines of canvas code, one pixel size for everything).
1. Pick N (icon size in logical px: 10 skill icons, 12 menu and HUD icons, 16 item art in slots, 24 item art in the detail window and region landmarks 12). Put the icon's path `d` into a Path2D, scale it to fit (N - 2) x (N - 2) inside an N x N canvas (1 px margin), fill white.
2. Threshold alpha >= 110. Shade by neighbours: edge pixel #F4F4F4, interior = tier ramp base, pixel with an empty right or lower neighbour = ramp shade; add a 1 px #1A1C2C outline in the margin.
3. Draw each pixel as a 4x4 px rect (N = 12 gives 48 px, N = 16 gives 64 px, N = 24 gives 96 px). Set `window.__ready` after drawing.
4. Ramps (highlight / base / shade): T1 bronze #EF7D57/#B13E53/#5D275D; T2 silver #F4F4F4/#94B0C2/#566C86; T3 gold #FFCD75/#EF7D57/#B13E53; T4 red-gold #FFEBB5/#FFCD75/#B13E53 with a 4 px #B13E53 frame rim. Frames and sprites use the same ramps. Tier is also carried by 1-4 corner pips and by frame shape.

**7.2 Hero sprite** 16x24 logical px (rows joined by `/`; K #1A1C2C outline, H #94B0C2 iron, J #F4F4F4 helm glint, S #FFCD75 skin, T #3B5DC9 tunic, U #41A6F6 tunic glint, t #29366F tunic shade, G #FFCD75 buckle and emblem, B #5D275D belt and boots, L #333C57 legs, R #B13E53 shield; `.` transparent). Use the rows exactly as printed (the shield sits on the viewer's left):
`................/................/................/.....KKHHKK...../....KHJHHHHK..../....KHHHHHHK..../....KHSSSSHK..../....KHKSSKHK..../....KHSSSSHK..../.....KSSSSK...../......KKKK....../..KTTTTTTTTTTK../..KTUTTTTTTTTK../KRRRKTTTTTTKTTK./KRGRKTTTTTTKtTK./KRGRKTTGGTTKtTK./KRRRKTTTTTTKSSK./.KRKKBBGGBBK..../..K.KtTTTTtK..../....KtTTTTtK..../....KLLKKLLK..../....KLLKKLLK..../...KBBBKKBBBK.../...KKKKKKKKKK...`
Sizes: HUD portrait = the 16x16 face crop at 4 px per pixel (64 px) in a 72 px frame; camp vignette and character sheet = 8 px per pixel (128x192); overworld token = the bust (rows 3-14 and columns 2-13 of the sprite, 12 x 12) at 4 px per pixel (48 px). Gear tiers: ranks 0-2 swap the helm for a #5D275D cap, tunic #F4F4F4, no shield; ranks 3-5 (AI) as drawn; ranks 6-8 plate #94B0C2/#566C86 with a plume (rows 0-2, cols 7-8, #B13E53) and a red cape behind; ranks 9-11 gold #FFCD75/#EF7D57, white plume and a cyan dither halo of 14 px radius.

**7.3 Camp vignette** (window 656x336, drawn once).
1. Sky in 4 bands (#29366F, #3B5DC9, #41A6F6, #73EFF7 at the horizon) with Bayer 4x4 dither between bands; 40 seeded star pixels #F4F4F4; far hill strip #257179.
2. A tree strip of 3 seeded pine sprites 24x32 (#38B764 on #257179); clearing #38B764 dithered into #257179.
3. Campfire at (330,250): 7 log sprites (24x8, #5D275D with #EF7D57 end caps) in a tipi, a 3-frame flame (#B13E53 / #EF7D57 / #FFCD75 teardrops, 2 fps via CSS steps(3), frame 1 under Reduce Motion), 17 ghost log outlines (#566C86, 4 px) in an arc behind (7 lit + 17 ghosts = best 24).
4. The hero at 8 px per pixel (128x192) beside the fire; a tent (the camping-tent icon pixelated at N = 24, 96 px) with 3 bedroll pixels (1 #FFCD75, 2 outlines); a signpost (post #5D275D, plank #FFCD75, text 'JOURNEYMAN 227 H' in Pixelify).

**7.4 Overworld road** (window 1048x248).
1. Layout (all multiples of 4): title bar y 448-472; rank signs row A y 476-492 (even regions) and row B y 496-512 (odd); tiles y 516-580 (centre y 548); true-scale strip y 584-592; horizon bars y 600-688.
2. Road of 16 px tiles (#EF7D57 sand with a 4 px #B13E53 edge) through 12 region tiles 64x64 at centre x = 280 + 84 i, each a mini landscape (grass, sand or snow base by region) with the pixelated landmark at N = 12 (48 px) and the hour label in a 16 px strip at the bottom of the tile.
3. Regions 0-4 carry a flag, region 5 a sign '227 H'; the hero token at x = 280 + 4.092 x 84 = 624.
4. Fog = Bayer-dithered #1A1C2C over regions 6-11 at 25 % (6-7), 50 % (8-9), 75 % (10-11) so names stay readable; a Table button lists all 12.
5. A 4 px true-scale strip below the tiles (1,048 px = 10,000 h, 28 px lit = 2.7 %).

**7.5 XP bar and horizon bars.**
1. XP bar: 33 pips 8 px wide with 4 px gaps (392 px), 12 px tall; 17 lit #FFCD75, 16 unlit #333C57 with a #94B0C2 outline; pip count = hours in the level (2L + 1).
2. Horizon bars: 10 blocks per bar (28 px blocks with 4 px gaps = 316 px on Home; 16 px blocks with 4 px gaps = 196 px on the character sheet). LEVEL 51.5 % = 5 full blocks + a 15 % sliver; RANK 9.2 % = one 92 % partial block; MASTER 2.7 % = one 8 px sliver.
3. Day ring: 30 pixel dots (4 px) on a circle of r 24 (1 per minute) lit #FFCD75; an outer ring of 30 slots at r 36 with 15 lit cyan #73EFF7 dots (the +15 min bonus).
4. Allocation bar: 40 blocks of 8 px (320 px, 1 block = 250 h): 24 solid (6,000 h planned) + 16 dithered (4,000 h unplanned).

## 8. Shell (every screen)

Left command window (JRPG menu): title bar 'MENU' (28 px), 8 rows of 56 px with a 12x12 pixel icon (48 px) and label (HOME, PLAN, MASTERIES, ACHIEVEMENTS, STATS, BENCHMARKS, LOG, SETTINGS); the active row has a yellow pointing-hand cursor and a #3B5DC9 band; keyboard: arrows move, Enter opens, keys 1-8 jump. Title bar 28 + 8 x 56 = 476 px.

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| HUD portrait | 8 | 8 | 72 | 72 | Hero face crop |
| HUD hero and XP | 92 | 8 | 392 | 72 | Line 1 y 8-40: 'AI' (Pixelify 28) + 'LV 16' (Press Start 2P 16) + 'Practitioner'; line 2 y 44-56: XP bar 33 pips (17 lit); line 3 y 60-76: '17/33 H - 16 H TO LV 17 (1,020 / 1,980 XP)' |
| Practice window | 500 | 8 | 144 | 72 | 'PRACTICE LV 22' / '492 H 17 MIN' with 2 gold rings |
| Guitar slot | 652 | 8 | 200 | 72 | 'GUITAR LV 14' / '206.8 H APPRENTICE' / '43.2 H TO PRACTITIONER' |
| Japanese slot | 860 | 8 | 140 | 72 | 'JAPANESE LV 3' / '12.5 H' / 'ARCHIVED' (grey) |
| Streak window | 1008 | 8 | 140 | 72 | Flame sprite, '7', 'BEST 24' |
| Tent window | 1156 | 8 | 88 | 72 | 'TENT 1/3' with 3 tent pips (1 lit) |
| Steam LED | 1252 | 40 | 12 | 12 | 12 px green square |
| Menu window | 8 | 104 | 208 | 476 | JRPG menu |
| Bottom bar | 0 | 704 | 1280 | 88 | Items below |
| ~START PRACTICE | 8 | 712 | 280 | 64 | Yellow button, hourglass sprite, ink text; on every screen |
| ~Node chip | 296 | 712 | 268 | 64 | 'AI > Math > Math: Review > Exercise 3' |
| ~Elapsed | 572 | 712 | 92 | 64 | '00:00' Pixelify 28 |
| ~Mode switch | 672 | 712 | 88 | 64 | STOPWATCH / HOURGLASS (two 40 px buttons) |
| ~PAUSE, STOP | 768 | 712 | 104 | 64 | Two 48 px buttons |
| ~Goal chips | 888 | 712 | 384 | 64 | Three 120x56 chips: NEXT LV 16 H, NEXT RANK 227 H, NEXT ITEM 66 H |

zh menu labels: 首页, 计划, 目标, 成就, 统计, 里程碑, 记录, 设置; window titles 菜单, 任务日志, 大地图.

## 9. Home (logical 320x200 at 4x)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Camp vignette | 224 | 104 | 656 | 336 | See 7.3 |
| Quest log | 896 | 104 | 376 | 336 | Title bar y 104-132, 3 quests of 72 px, day ring block y 356-436 |
| Overworld | 224 | 448 | 1048 | 248 | See 7.4 |

(Menu x 8-216 and bottom bar y 704-792 from the shell; HUD y 0-88.)

- **Camp vignette:** sky, campfire with 7 log sprites (17 ghost outlines to 24), hero beside it, tent with 3 bedrolls (1 rolled out), signpost 'JOURNEYMAN 227 H'.
- **Quest log 'QUEST LOG'** (each quest: time + status line, path in 2 lines, meter or arrow): '08:00 AI > Math > Math: Basics > Exercise 4' [x] DONE 30 min; '14:00 AI > Math > Math: Review > Exercise 3' meter 15/30 min with an arrow START; '20:00 Guitar > Technique > Technique: Drills > Exercise 1' [ ] 30 min with an arrow START. Under them the day ring (80 px) '45/30 MIN' and 'Daily target met. Anything more is a bonus.'
- **Overworld window:** the road strip (12 region tiles, hero at 4.092, fog beyond region 5, sign 'Journeyman 227 H', hour labels, true-scale strip) and three horizon bars 320 wide with 10 blocks each at x 244, 588, 932: LEVEL 16 > 17 '17 / 33 h - 51.5 %', RANK PRACTITIONER > JOURNEYMAN '23 / 250 h - 9.2 %', MASTER '273 / 10,000 h - 2.7 %'.
- **Two-second read.** Where = hero on the road and LV 16. How far = lit regions 0-4 and the half-full XP bar. Next = sign '227 H' and 16 pips.

## 10. AI mastery page (MASTERIES highlighted)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Character sheet | 224 | 104 | 416 | 336 | Hero, gear, text, bars |
| Skills window | 648 | 104 | 624 | 336 | Six skill rows, total |
| Node window | 224 | 448 | 656 | 248 | Tabs and list |
| Edit window | 888 | 448 | 384 | 248 | Form |

- **Character sheet** (inner x 232-632, y 132-432): hero 128x192 on a pedestal at x 240-368; gear slots x 376-432, 56 px each with the next tier as a 24 px silhouette: HEAD iron cap, BODY leather and mail, HAND small shield; text column x 436-632 (budget 266 of 300): 'Artificial Intelligence' (2 lines), 'Practitioner', 'since 250 H', 'LV 16  273.0 H', 'HOURS FOR RANK 273 / CREDITED 234', three horizon bars 196 px wide (LEVEL 51.5 %, RANK 9.2 %, MASTER 2.7 %), '273 H = 11.4 DAYS NONSTOP'.
- **Skills window** (rows 44 px from y 136; columns: icon 40 px at x 656, name x 704, LV x 832, hours x 920, 10-block bar x 1000-1196, percent x 1204): MATH LV 7 51.8 H 19 %; PROG LV 6 41.8 H 45 %; ML LV 7 58.6 H 64 %; DL LV 6 47.3 H 87 % ('1.7 H TO LV 7'); DATA LV 6 39.9 H 30 %; RES LV 5 33.6 H 78 % ('2.4 H TO LV 6'); row y 404-432 'SKILL TOTAL 37'.
- **Node window** (title bar with tabs OUTLINE (active) | GRAPH | MOSAIC at y 448-480; list rows 28 px, 7 rows y 484-680): AI LV 16 273.0 / 10,000 H; MATH LV 7 51.8 / 1,000 H; MATH: BASICS LV 4 19.4 / 200 H; MATH: DRILLS LV 3 9.0 / 200 H; MATH: PROJECTS LV 3 10.1 / 200 H; MATH: REVIEW LV 3 13.3 / 200 H; PROGRAMMING LV 6 41.8 / 1,000 H with a flag chip 'NEXT CHECKPOINT 41.8 OF 51.8 H BY 4 NOV 2026'.
- **Edit window** (y 448-472 title; Name and Why side by side 176 px each y 480-524; 8 colour swatches with shape glyphs y 532-560; ALLOCATION label + 40-block bar + caption '6,000 H PLANNED / 4,000 H UNPLANNED' y 568-612; buttons FILL UNPLANNED and DISTRIBUTE EVENLY 176x28 y 620-648; PLAN 368x28 y 656-684).
- **Graph tab:** dungeon map (rooms = nodes, room size = sqrt(hours), corridors = edges). **Mosaic tab:** fog-of-war 100 x 100 world with 273 tiles revealed in growing-square order, a biome pattern per branch (meadow, forest, desert, snow, lake, hills), caption 'EXPLORED 273 OF 10,000 TILES (2.7 %)'.

## 11. Achievements page: the inventory (ACHIEVEMENTS highlighted)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Inventory window | 224 | 104 | 784 | 592 | Title, tabs, grid, collection map |
| ~Tabs | 232 | 148 | 768 | 36 | HOURS 5/12 (active) / WATER 6/12 / FLAME 12/65 / DAYS+SPECIALS 11/22 |
| ~Item grid | 232 | 192 | 768 | 252 | 12 slots, 2 rows of 6, 120x120, 8 px gaps |
| ~Collection map | 232 | 452 | 768 | 236 | 20 x 8 grid of 20 px squares at 24 px pitch |
| Detail window | 1016 | 104 | 256 | 336 | Selected item |
| Next window | 1016 | 448 | 256 | 248 | Next item |

- **Title bar:** 'ITEMS 34/111' (30.6 %). **Item grid (HOURS):** The First Hour (T1 bronze frame), Warming Up (T2 silver), Getting Serious (T2 silver), The First Percent (T3 gold), Rain or Shine (T3 gold) as pixelated stopwatch sprites (N = 16) with 2-line names (16 px) and corner pips; slot 6 Three Hundred Strong as a dark slot with a pixel progress bar at 78 % ('234 / 300 H'); six dark silhouette slots with thresholds 500, 1,000, 2,500, 5,000, 7,500, 10,000 H (Half a Thousand, Four Digits, Quarter-Master, Halfway Up the Mountain, The Last Stretch, I Wanna Be A Master).
- **Collection map:** all 111 slots as 20 px squares, each set starting on a new row: HOURS row 0 (12), WATER row 1 (12), FLAME rows 2-5 (65 = 20 + 20 + 20 + 5), DAYS+SPECIALS rows 6-7 (22 = 20 + 2); set labels at x 720 ('HOURS 5/12', 'WATER 6/12', 'FLAME 12/65', 'DAYS+SPECIALS 11/22'); the 34 earned lit with a tier frame (T1 bronze, T2 silver, T3 gold, T4 red-gold) plus 1-4 corner pips; hidden items '?'; a legend.
- **Detail window:** selected item 'Rain or Shine' (24x24 sprite), 'Practice 200 hours on a single mastery', 'Earned 10/5/2026', badge 'SENT TO STEAM', 'TIER 3 - 3 PIPS'.
- **Next window:** 'NEXT ITEM: Three Hundred Strong - 234 / 300 credited H - 66 H TO GO' with a 10-block 78 % bar (7 full + 80 % block), and 'RECENTLY FOUND: One Full Week, Rain or Shine' with a NEW tag.
- **Other tabs (same grid):** WATER: A Drop in the Ocean, Drop by Drop, Little by Little (T1 bronze), A Small Stream, Steady Flow, Rising Water (T2 silver), A Strong Current 500 H next, then Deep Water, Open Water, 'All Rivers, One Sea', Riding the Tide, The Whole Ocean. FLAME: 65 slots, 12 lit (First Spark, Back to Back, Three in a Row, 4-Day Chain, High Five, 6-Day Chain, One Full Week, 8-Day Chain, 9-Day Chain, Double Digits, 15-Day Chain, 20-Day Chain), next at 25 days, BEST 24 marker. DAYS+SPECIALS: Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Your Own Yardstick, Benchmark Beaten, A Solid Hour, Deep Dive earned; Every Hour Accounted For, Milestone Maker, Rest Is Part of the Plan, A Month of Practice, A Hundred Practice Days, A Year of Practice and five '?' slots unearned.

## 12. Progress features

- Segmented XP bar: 33 pips = the 33 h of this level, 17 lit; '1,020 / 1,980 XP' (1 XP = 1 minute); the bar is made of the hours.
- Three horizon bars of 10 blocks: LEVEL 17 of 33 h (51.5 %), RANK 23 of 250 h (9.2 %), MASTER 273 of 10,000 h (2.7 %, one sliver).
- Overworld road: 12 regions, hero at 4.092 of 11, fog beyond the next region, hour labels and a true-scale strip.
- Skill grid with next-level bars: Math Lv 7 19 %, Programming Lv 6 45 %, Machine learning Lv 7 64 %, Deep learning Lv 6 87 %, Data Lv 6 30 %, Research Lv 5 78 %; skill total 37.
- Quest log with a 15 / 30 min meter; day ring of 30 dots + 15 bonus dots.
- 111-slot inventory map with tier frames and corner pips; ITEMS 34/111; HOURS 5/12, WATER 6/12, FLAME 12/65, DAYS+SPECIALS 11/22.
- Fog-of-war Mosaic: 273 of 10,000 tiles revealed (16 x 16 + 17), biome pattern per branch.
- Travel what-ifs: 1 h a day walking 26.6 years, 2 h horse 13.3, 3 h ship 8.9, 4 h train 6.7, 6 h airship 4.4, labelled 'explore a pace'; year as a pixel garden (371 plots, crop height = minutes).

## 13. Feel-strong mechanics

- LV 16 with a half-full bar of 33 hour-pips: the next level is visibly 16 pips away.
- The hero wears the rank-4 outfit and the next one is a silhouette; gear changes at ranks 3, 6 and 9.
- Fog clears as you advance; the next region is always readable.
- A 111-slot inventory with 34 pixel trophies in four tier frames.
- Results (after practice): a LEVEL banner, the XP bar fills pip by pip with a soft chiptune tick (off in Quiet mode); +45 min = +0.75 pip. Practice-only cosmetics: outfits, campfire palettes at streak rungs 7, 30, 100.

## 14. Motion and Reduce Motion

Campfire flame 3 frames at 2 fps via CSS steps() on a 100 px area and an optional 1 fps hero bob, both paused on visibilitychange and frame 1 only under Reduce Motion; everything else is drawn once. LEVEL UP banner and XP fill only after practice, at most one flash per second.

## 15. Accessibility

HTML text over canvases (never baked into pixels) so screen readers and UI scale work; Table buttons for the overworld, XP bar, skill grid and inventory (item, set, tier, status); tiers by frame shape + corner pips (1-4), branches by biome pattern + icon; text 4.5:1 or better (orange only on void), UI borders silver 5.0:1; keyboard: arrows move the menu and inventory cursor; focus = yellow 4 px outline; Reduce Motion freezes the flame; integer scaling snaps at UI scale 80-200 %.

## 16. i18n

zh uses Noto Sans SC 700 at 16 px or more in plain panels (no pixel CJK font), windows grow in 8 px steps, menu rows hold 2 lines; region, outfit, gear and menu names have zh equivalents (sections 3 and 8); English caps labels are short (HOME, PLAN) so +30 % fits; Settings 'Readable text' swaps Pixelify Sans for Inter.

## 17. Cost and risks

- **Cost L (about 8-10 weeks).** PixelKit (9-slice windows, integer scaling), runtime icon pixelator, sprite renderer (hero, campfire, regions), Overworld canvas, fonts and the Readable text toggle; all text stays HTML over the canvas. Reuses the number functions and copy, medal tiers as frames, flame levels as campfire size, mosaic order as the fog reveal. The hero and region sprites need one art-direction pass.
- **Risks.** Pixel art by code looks amateur without one palette, one 4 px grid and disciplined sprites; no free pixel CJK font, so zh is outline type in plain panels (a hybrid look); integer scaling fights the 80-200 % UI scale (snap to 2x, 3x, 4x, 6x and re-rasterise); RPG framing can feel childish to some adult learners, so the skin never shows HP, gold or boosts; Press Start 2P is very wide and stays on numerals and banners.

## 18. Kept from v1, graftable

- **Kept:** numbers and copy, medal glyph families and tiers (as item frames), flame levels (as campfire size), mosaic order (as the fog reveal), node panel fields.
- **Graftable:** the 33-pip XP bar (pips = hours in the level), the skill grid with per-branch levels, the 111-slot inventory map and the quest log can move to any direction; the Level formula banner too.
