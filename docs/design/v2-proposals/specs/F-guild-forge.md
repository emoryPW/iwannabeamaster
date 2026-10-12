# F - Guild Forge / 锻造行会

Build three static 1280x800 mockups (`home.html`, `mastery.html`, `achievements.html`) from this file plus `BRIEF.md`. Where this file and BRIEF differ, this file wins (see section 1).

**Pitch (EN).** You are a smith in a guild. Each mastery is a masterwork on the anvil forged in 12 visible stages (AI is a Rough blade with the finished piece ghosted behind it), 273 h becomes 2 ingots + 7 bars + 3 nuggets, the streak is the forge fire, and achievements are struck medals in four metals on guild-hall racks. Dark, warm and heavy.

**Pitch (ZH).** 你是行会里的铁匠：每个目标是铁砧上一件正在锻造的作品，十二个段位对应十二个锻造阶段，AI 现在是“刀坯”，成品的虚影悬在后面；273 小时被换算成 2 锭 + 7 条 + 3 块，一眼数得清；连续练习是炉火，成就是行会大厅墙上用四种金属打出来的勋章。厚重、温暖、很有力量感。

## 1. Data rules (read first; they correct BRIEF where it differs)

- **Names** come from `src/shared/achievementData.ts`. Specials (BRIEF section 4 is outdated): Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Every Hour Accounted For, Your Own Yardstick, Benchmark Beaten, Milestone Maker, A Solid Hour, Deep Dive, Rest Is Part of the Plan, plus five hidden ones shown as "???". The 5,000 h water rung is "All Rivers, One Sea". Streak days 4, 6, 8, 9, 15 and 20 are "4-Day Chain", "6-Day Chain" ... (zh 连续 N 天).
- **Tiers.** Hours ladder: T1 (1 h), T2 (10, 50 h), T3 (100 to 7,500 h), T4 (10,000 h). Water ladder = hours tier minus 1, minimum 1: T1 (1, 10, 50 h), T2 (100 to 7,500 h), T3 (10,000 h), so the six earned water medals are T1, T1, T1 (bronze) and T2, T2, T2 (silver) and none is gold. Streak: First Spark, Back to Back, Three in a Row, High Five and the N-Day Chains are T1; One Full Week and Double Digits are T2. Specials: Just as Planned, Sub-goal Cleared, Every Hour Accounted For, Milestone Maker, A Month of Practice are T2; A Hundred Practice Days and A Year of Practice are T3; every other special is T1.
- **Earned (34 of 111).** Hours 5 of 12 (1, 10, 50, 100, 200 h); water 6 of 12 (1 to 300 h); streak 12 of 65 (days 1-10, 15, 20; best 24); days, plan and specials 11 of 22 (the 11 listed in section 11). Dates: Rain or Shine and One Full Week read "Earned 10/5/2026" (what the app shows); The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* are mockup dates (keep the asterisk in notes.md). No other medal shows a date.
- **Pace.** "Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace" is this mastery's own 30-day average (about 24 min a day); the 53 min tile on Stats counts all masteries. Print the sentence, never the rate.
- **Levels.** Level = floor(sqrt(hours)); level L spans 2L + 1 h. AI Lv 16 = 256 h to 289 h (17 of 33 h, 51.5 %, 16 h to Lv 17). Guitar Lv 14 (Lv 15 at 225 h), Japanese Lv 3. Branch levels Math 7, Programming 6, Machine learning 7, Deep learning 6, Data 6, Research 5 (skill total 37); progress to the next level 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 %.
- **Words.** No banned word of BRIEF 6.1 appears anywhere. The third demo benchmark is titled "Earlier target" with "Past target date. Pick a new one whenever you like."

## 2. Metaphor and number rules

A guild forge. Nothing is spent or traded; no shop or trade ever exists.

- **Ranks = 12 forging stages** of one masterwork (see section 3); AI at Practitioner = stage 5 of 12 (Rough blade). Stages are numbered I-XII on screen (Practitioner = V).
- **Hours = stock in decimal place value:** 1 h = a nugget, 10 h = a bar, 100 h = an ingot, 1,000 h = a block, so 273 h = 2 ingots + 7 bars + 3 nuggets (a picture of hours: nothing is spent or traded).
- **Level = floor(sqrt(hours))** engraved on an iron plate (Lv 16) with a hot bar of 33 segments (17 glowing).
- **Streak = the forge fire** in the same tier colours as the v1 flame (embers 1-6 days, orange-gold 7-99, white-gold 100-999, blue-white 1,000+), one glowing coal per day (7) and 17 cold ghost coals to the best of 24. **Rest Tokens = banked coals in clay jars** (1 of 3; banking keeps the fire alive overnight).
- **Daily target = a heat-gauge ring** (30 min = working heat, 45 min = a second white-heat lap).
- **Plan blocks = work-order tickets** on a beam. **Benchmarks = chalk marks** with a date. **Achievements = medals struck** on guild-hall racks. **Other masteries = smaller commissions** on small anvils.

## 3. Rank presentation

12 forging stages = 12 ranks. Each stage is a 56 px pictogram on the Forging Track (I-V lit steel, VI glowing, VII-XII dark blueprint outlines #8FA0C8) and the same object appears large on the anvil, improving at every rank, with the finished Masterwork as a dashed ghost behind it. A guild medallion (laurels, numeral V) shows the rank on the banner; the real rank name prints under each stage. Medallion metal by band: bronze I-III, silver IV-VI, gold VII-IX, gilded X-XII.

| Numeral | Rank (hours) | Stage (EN) | 阶段 (ZH) |
|---|---|---|---|
| I | Newcomer (0 h) | Ore | 矿石 |
| II | Explorer (10 h) | Bloom | 铁坯 |
| III | Learner (50 h) | Bar | 铁条 |
| IV | Apprentice (100 h) | Billet | 钢坯 |
| V | Practitioner (250 h) | Rough blade | 刀坯 |
| VI | Journeyman (500 h) | Normalised | 正火 |
| VII | Adept (1,000 h) | Honed | 开刃 |
| VIII | Specialist (2,500 h) | Hardened | 淬火 |
| IX | Expert (5,000 h) | Blued | 发蓝 (炉火纯青 is a forge idiom, so this stage doubles as a wink) |
| X | Virtuoso (7,500 h) | Polished | 抛光 |
| XI | Luminary (9,000 h) | Fitted | 装配 |
| XII | Master (10,000 h) | Masterwork | 杰作 |

## 4. Palette

| Name | Hex | Use and contrast |
|---|---|---|
| Charcoal | #15100D | Page; body text #F3E8D2 15.5:1, steel text #B8C2CF 10.5:1 |
| Panel | #221915 | Cards and plates; body text 14.2:1, ember #FF7A1A 6.6:1, brass 7.2:1, blue flame 9.5:1, flame #FFC23D 10.7:1 |
| Iron plate | #3B3F47 | Rack plaques and rivet plates; cream #F3E8D2 8.7:1, brass rivets #C9A24A 4.4:1 (graphic) |
| Steel | #B8C2CF | Muted text and blade gradient (#E6ECF3 to #6C7782) |
| Ember | #FF7A1A | Fire, hot metal, active underline; CTA #FF8A3D with ink #15100D 8.1:1 |
| Flame | #FFC23D | Mid flame, hot bar frontier |
| White hot | #FFF1C9 | Fire core, bonus arc, hottest metal (16.8:1 on charcoal) |
| Blue flame | #7CC8FF | 1,000-day fire and the Blued tint |
| Brass | #C9A24A | Rivets, plates, medallion; ink on brass 7.9:1; Start button #E0B33A with ink #15100D (9.6:1) |
| Parchment | #EADCC0 | Work-order tickets; ink #2A2014 11.8:1 |
| Banner red | #7A1F16 | Guild banner (graphic); cream text on it 8.5:1; brass stitching 4.3:1 |
| Blueprint | #8FA0C8 | Ghost and blueprint outlines (6.6:1 on panel, 7.2:1 on charcoal) |
| Cold iron | #7A828F | Cold die outlines on panel (4.4:1); ghost coals #6F7683 (3.8:1) |

## 5. Fonts

Zilla Slab 600/700 (headings and rank names, an engraved slab serif), Big Shoulders Display 800 (numerals and gauges), Source Sans 3 400/600 (body), Noto Serif SC 900 (zh headings) + Noto Sans SC 400/500 (zh body).
Google Fonts query: `Zilla+Slab:wght@500;600;700`, `Big+Shoulders+Display:wght@700;800`, `Source+Sans+3:wght@400;600`, `Noto+Serif+SC:wght@700;900`, `Noto+Sans+SC:wght@400;500`.

## 6. Icons

All under `/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/` (CC BY 3.0; list every icon in notes.md).

| Use | Full path |
|---|---|
| Rack Home | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/blacksmith.svg |
| Rack Plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/tied-scroll.svg |
| Rack Masteries (small anvils) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/anvil.svg |
| Rack Achievements | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/laurels-trophy.svg |
| Rack Stats | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/chart.svg |
| Rack Benchmarks | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/flag-objective.svg |
| Rack Log | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/scroll-unfurled.svg |
| Rack Settings | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/cog.svg |
| Start practice | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/sword-smithing.svg |
| Strike effect | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/anvil-impact.svg |
| Strike effect | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/hammer-drop.svg |
| Strike effect | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/gear-hammer.svg |
| Furnace | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/furnace.svg |
| Fireplace | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/fireplace.svg |
| Bellows | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/bellows.svg |
| Quench barrel | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/barrel.svg |
| Clay jar (Rest Tokens chip) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/covered-jar.svg |
| Stock: gold bar | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/willdabeast/gold-bar.svg |
| Stock: metal bar | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/metal-bar.svg |
| Stock: gold stack | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/gold-stack.svg |
| Stock: stone stack | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/stone-stack.svg |
| Stock: crystal bars | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/crystal-bars.svg |
| Stock: coal pile | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/coal-pile.svg |
| Fire (streak chip) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/carl-olsen/flame.svg |
| Embers | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/burning-embers.svg |
| Fire bowl (braziers) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/fire-bowl.svg |
| Sparks | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/circle-sparks.svg |
| Medallion laurels | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/laurels.svg |
| Medallion laurel crown | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/laurel-crown.svg |
| Medallion crown | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/crown.svg |
| Medallion helmet | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/crested-helmet.svg |
| Medallion gauntlet | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/gauntlet.svg |
| Work-order seal | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/wax-seal.svg |
| Mode: stopwatch | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/stopwatch.svg |
| Mode: hourglass | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/hourglass.svg |
| Medal glyph: total hours | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/droplets.svg |
| Medal glyph: practice days | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/sun-radiations.svg |
| Medal glyph: plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/calendar.svg |
| Medal glyph: specials | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/key.svg |
| Medal glyph: hidden | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/padlock.svg |
| Medal glyph: star | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/star-medal.svg |
| Medal glyph: medal | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/medal.svg |
| Plate: Math | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/abacus.svg |
| Plate: Programming | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/cpu.svg |
| Plate: Machine learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/brain.svg |
| Plate: Deep learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/mesh-network.svg |
| Plate: Data | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/database.svg |
| Plate: Research | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lord-berandas/microscope.svg |

Procedural (code): furnace arch, fire, anvil, billet generator, banner, ingots, medal presses, work-order tickets.

## 7. Signature pictures (drawing steps)

**7.1 Anvil Scene** (SVG 1152x430 at x 112-1264, y 96-526 on Home; coordinates below are scene-local, origin top-left of the scene).
1. Background: brick pattern (SVG pattern 28x14, #1B1512 bricks, #2A1F1A mortar), soot vignette (radial transparent to #000 at .45), floor beam y 380-430 (#221915).
2. Furnace (x 0-300, y 80-380): stone arch path (outer rounded rect 300x300, inner mouth 220x170 with rx90 top) filled with the brick pattern and a 3 px #3B3F47 keystone row; inside, a radial glow (#FF7A1A at .9 to 0, r150) that breathes 0.9 to 1.0 over 5 s; fire = three cubic-Bezier tongues (outer #FF7A1A, mid #FFC23D, core #FFF1C9; tier colours: embers 1-6 days, orange-gold 7-99, white-gold 100-999, blue-white #7CC8FF 1,000+) with 7 glowing coal rects (22x10, #FF7A1A with glow) on the bed and 17 dim dashed coal outlines (#6F7683) behind (best 24); 3 clay jars for banked coals in front (1 glowing). Caption 'Fire: 7 days - best 24' and 'Banked coals 1 of 3'.
3. Anvil (top plate x 340-700, y 250-284): one path for top plate 360x34 + horn + waist + base (to y 380), steel gradient #E6ECF3 to #6C7782 with a specular line and 4 rivets. The billet lies on the plate (see 7.2) with its tang at x 380 and centre line y 232.
4. Heat ring: centre (550,215), r164, stroke 10 px; the orange ring #FF7A1A is closed = 30 min (dash 1030.4 of 1030.4); an outer white-gold arc #FFF1C9 r178 stroke 6 covers 50 % = 559.2 of 1118.4 for +15 min; label '45 / 30 min' on a brass plate at the ring's lower left (x 330-440, y 340-366).
5. Masterwork ghost: drawn BEHIND the ring (order: wall, ghost, ring, billet) at scale 0.85 (blade length 323 px), centre (540,130), 28 % opacity with a dashed #8FA0C8 outline; it may cross the ring stroke but stays between x 378 and 702, clear of the furnace (x 300) and the stock tray (x 712).
6. Caption plate under the ring (brass, x 340-700, y 392-418): 'Rough blade - stage V of XII - Practitioner'.
7. Stock tray (place value, isometric 220x110 at x 712-932, y 296-406; see 7.4).
8. Banner (rail x 930-1152 at y 20 with two chains; cloth x 942-1152, y 28-328): path `M0 0 H210 V300 L105 268 L0 300 Z` in #7A1F16 with brass stitching (dasharray 5 4, #C9A24A); medallion r56 at (1047,112) (brass gradient #E6C77A / #C9A24A / #8A6A22) with the laurels icon ring and the numeral V in Zilla Slab 700; 'Practitioner' under it (y 176-196); iron plate 'LV 16' (y 208-234, 190 wide); heat bar of 33 segments (4 px segments, 2 px gaps = 198 px, y 244-258; 17 glowing #FFB347, 16 steel); caption '17 / 33 h - 16 h to Lv 17' (2 lines, y 266-298).
9. Two small-anvil chips under the banner (x 940-1152, 212x44, y 330-374 and 380-424): 'Guitar Lv 14' / 'Apprentice - 206.8 h' / '43.2 h to Practitioner'; 'Japanese Lv 3' / 'Explorer - 12.5 h' / 'archived' (grey).

**7.2 Billet generator** `bladeStage(s)`, s = 0..11 (displayed stage = s + 1), one function in local coordinates (full length 380, centre line y 0).
1. lengthFrac = [.16,.26,.38,.50,.62,.70,.78,.84,.90,.95,.98,1][s]; width 36 at the tang tapering to 12 at the tip (stage s = 3 bar = constant 30).
2. Notches = 10 at s = 4 falling by 2 per stage to 0 at s = 9 (semicircles r3 on both edges at seeded positions). Fuller (a centre groove, 2 px lighter and darker lines) from s = 5; edge bevel (a narrower lighter polygon) from s = 6; guard (rect 14x70) from s = 7; grip (rect 90x16 with 5 wrap lines) and pommel (circle r11) from s = 8; blue temper tint #7CC8FF at .22 on the blade at s = 8; engraving (a 3-glyph row) at s = 10; gilded #E6C77A edge lines at s = 11.
3. Colour: at s = 4 a heat gradient along the length from #FF7A1A at the tip to steel at the tang (fading to pure steel by s = 6); steel = linear-gradient #E6ECF3 / #B8C2CF / #6C7782. s = 0..3 are a rock cluster (5 polygons), a bloom (rounded lump 120x40), a bar (260x30) and a billet (300x30).
4. The finished Masterwork (s = 11) is the ghost (7.1 step 5).

**7.3 Forging Track** (112 px tall band; 12 pictograms of 56 px at 82 px pitch from x 120: slot i spans x 120 + 82 i to 202 + 82 i, so the tiles end at x 1104).
1. Budget: numerals I-XII 14 px, pictograms 56 px, rank name 11 px (Source Sans 3 600), hours 11 px, true-scale hairline 8 px = 112.
2. Each pictogram is the stage function scaled to a 56 px tile: lit steel I-V, stage VI glowing orange with an ember outline, VII-XII blueprint outlines #8FA0C8. Hours under each: 0, 10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, 10,000 h.
3. A 12 px four-point spark #FFC23D at x = 161 + 4.092 x 82 = 497 on the top-right corner of the Rough-blade tile ('you are here').
4. Right zone x 1116-1264: tag 'Next: Normalised (VI) at 500 h - 227 h to go' and chip 'True scale: 273 of 10,000 h (2.7 %)' (hairline 984 px = 10,000 h, so the tick is 27 px).

**7.4 Ingot stockpile (place value),** an isometric tray 220x110: ingot = bevelled box (#E6C77A / #B8862E, stamped '100'), bar = narrower box ('10'), nugget = small rounded stone ('1'); AI = 2 ingots + 7 bars + 3 nuggets; the third ingot mould is an outline holding 7 bars + 3 nuggets with 27 empty nugget slots (73 of 100). Legend 'nugget 1 h - bar 10 h - ingot 100 h - block 1,000 h. A picture of hours; nothing is spent or traded.'

**7.5 Medal press:** medals are struck discs 64-72 px: metals T1 bronze #CD8B4F round with 1 notch, T2 silver #C9CED4 hexagon with 2 notches, T3 gold #E0BE4A shield with 3, T4 gilded #F0D36A star-burst with a vermilion rim; hammered relief via feTurbulence + feSpecularLighting (static); unearned = cold die (iron outline #7A828F, rung number engraved).

## 8. Shell (every screen)

Left tool rack: 8 riveted iron plaques (#3B3F47, brass rivets r3 at the corners), each 80x64 at x 8, y 96 + 76 i with a 28 px icon and a 12 px label (Home, Plan, Masteries, Achievements, Stats, Benchmarks, Log, Settings); the active plaque has a 3 px ember underline and a brass icon.

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Tool rack | 0 | 0 | 96 | 800 | 8 plaques |
| Top bar | 112 | 12 | 1152 | 72 | Items below |
| ~Guild crest | 112 | 16 | 228 | 64 | 56 px rank medallion + 'Practitioner' + iron 'LV 16' plate |
| ~Node chip | 348 | 20 | 272 | 56 | 'AI > Math > Math: Review > Exercise 3' |
| ~Mode switch | 628 | 28 | 76 | 40 | Stopwatch / hourglass |
| ~Elapsed | 712 | 28 | 72 | 40 | '00:00' Big Shoulders Display 800 30 px |
| ~Start practice | 792 | 20 | 208 | 56 | Brass button #E0B33A, ink #15100D, sword-smithing icon; on every screen |
| ~Pause, Stop | 1008 | 28 | 88 | 40 | Two 40 px buttons |
| ~Fire chip | 1108 | 28 | 56 | 40 | Fire icon + '7' |
| ~Rest jars | 1172 | 30 | 60 | 36 | 3 clay jars (1 glowing); tooltip 'Rest Tokens 1 of 3' |
| ~Steam rivet dot | 1244 | 44 | 8 | 8 | Brass rivet dot |

## 9. Home

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Anvil scene | 112 | 96 | 1152 | 430 | See 7.1 |
| Forging Track | 112 | 534 | 1152 | 112 | See 7.3 |
| Ticket 1 | 112 | 654 | 270 | 134 | 08:00 |
| Ticket 2 | 394 | 654 | 270 | 134 | 14:00 |
| Ticket 3 | 676 | 654 | 270 | 134 | 20:00 |
| Goal plate 1 | 980 | 654 | 284 | 40 | Lv 17 in 16 h |
| Goal plate 2 | 980 | 701 | 284 | 40 | Journeyman in 227 h |
| Goal plate 3 | 980 | 748 | 284 | 40 | Three Hundred Strong 66 h |

- **Scene:** furnace with the fire in the streak tier colour (7 days = orange-gold), 7 glowing coals + 17 dim ghost coals; the Rough blade (stage V, 62 % of final length, hammer notches, orange-to-steel heat gradient) on the anvil, the Masterwork ghost behind the ring, the heat ring '45 / 30 min' (closed ring + white-gold bonus arc = 150 %); the stock tray '2 ingots + 7 bars + 3 nuggets = 273 h' on the floor between anvil and banner; the banner with medallion V and the 33-segment heat bar; two small-anvil chips for Guitar and Japanese.
- **Track:** 12 stage pictograms (I-V lit steel, VI glowing 'Normalised 500 h - 227 h to go', VII-XII blueprint), a spark at 4.092 of 11, hour labels and the chip 'True scale: 273 of 10,000 h (2.7 %)'.
- **Work-order tickets** (parchment 270x134 hung on a beam with wax seals; budget 16 + 34 + 8 + 28 + paddings = 102 of 134): 08:00 'AI > Math > Math: Basics > Exercise 4' 30 min stamped DONE; 14:00 'AI > Math > Math: Review > Exercise 3' 15 of 30 min (half-hot bar, 'Start timer'); 20:00 'Guitar > Technique > Technique: Drills > Exercise 1' 30 min planned ('Start timer'). Paths wrap to 2 lines.
- **Goal plates** (284x40 iron plates): 'Lv 17 in 16 h', 'Journeyman in 227 h', 'Three Hundred Strong 66 h'.
- **Two-second read.** Where = the rough blade on the anvil and medallion V. How far = the lit track and the countable stock. Next = the glowing VI stage and the three goal plates.

## 10. AI mastery page (Masteries active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Masterwork viewer | 112 | 96 | 428 | 336 | Large Rough blade on an anvil |
| Centre column | 556 | 96 | 304 | 336 | Level, ledger, stockpile, pace |
| Attribute plates | 876 | 96 | 388 | 336 | Six plates 190x100, 2 x 3, 8 px gaps |
| Forging Track | 112 | 440 | 1152 | 112 | See 7.3 |
| Tabs | 112 | 558 | 400 | 32 | Outline (active) / Graph / Mosaic |
| Outline | 112 | 596 | 688 | 192 | Rows 30 px, 6 visible, bottom fade, list scrolls |
| Node ticket | 820 | 558 | 444 | 230 | Two-column form |

- **Viewer:** the next stage appears as a ghost overlay on hover or focus; caption 'Rough blade - stage V of XII - Practitioner'.
- **Centre column** (budget 54 + 22 + 48 + 110 + 28 + 30 + gaps = 322 of 336): iron 'LV 16' plate with the heat bar '17 / 33 h'; '273.0 h of 10,000 h (2.7 %)'; ledger chips 'Rolled 273 h counts for rank' and 'Credited 234 h counts for Steam'; the ingot stockpile tray (2 ingots, 7 bars, 3 nuggets; third mould 73 of 100, '27 h to the third ingot'); pace line 'Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace'.
- **Attribute plates** (icon, 'name Lv', hours, vertical heat fill to the next level, hours to go): Math Lv 7 51.8 h (19 %, 12.2 h to Lv 8); Programming Lv 6 41.8 h (45 %, 7.2 h; a chalk flag along the bottom 'Checkpoint 51.8 h - 4 Nov 2026', tooltip 'Next checkpoint 41.8 of 51.8 h by 4 Nov 2026, about 20 min a day'); Machine learning Lv 7 58.6 h (64 %, 5.4 h); Deep learning Lv 6 47.3 h (87 %, 1.7 h); Data Lv 6 39.9 h (30 %, 9.1 h); Research Lv 5 33.6 h (78 %, 2.4 h).
- **Outline** (work-order list, 6 visible): Artificial Intelligence 273.0 / 10,000 h Lv 16; Math Lv 7 51.8 / 1,000 h; Math: Basics Lv 4 19.4 / 200 h; Math: Drills Lv 3 9.0 / 200 h; Math: Projects Lv 3 10.1 / 200 h; Math: Review Lv 3 13.3 / 200 h; Programming Lv 6 41.8 / 1,000 h follows in the scroll.
- **Node ticket** (parchment, two columns of 206 px, budget 160 and 144 of 206): left 'Mastery name', 'Why (optional)', colour chips with shape glyphs (2 rows of 4); right 'Allocation' hatched bar '6,000 h planned, 4,000 h unplanned', 'Fill unplanned' and 'Distribute evenly' stacked, 'Plan'.
- **Graph tab:** a blueprint schematic on a blue-grid sheet (nodes as rivets, pipe thickness = sqrt(hours)). **Mosaic tab:** a brick wall of 100 bricks per course with the first 2 courses and 73 bricks laid in branch colours plus relief patterns.

## 11. Achievements page: the guild hall wall (Achievements active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header | 112 | 96 | 1152 | 92 | Plaque, frieze, recently struck, Next strike |
| Rack 1 Hours | 112 | 194 | 1152 | 124 | 12 slots at 88 px pitch |
| Rack 2 Water | 112 | 322 | 1152 | 124 | Barrel + 12 name plates |
| Rack 3 Streak | 112 | 450 | 1152 | 124 | 13 braziers at 86 px pitch |
| Lower band | 112 | 580 | 1152 | 208 | Days and specials |

- **Header:** plaque x 112-420 '34 of 111 marks' (Big Shoulders Display 800 56 px) with 'How credit works, on the honest page'; frieze x 432-870 (y 100-142) of 111 small medal slots in 3 rows of 37 (34 struck); under it 'Recently struck: One Full Week, Rain or Shine' with a 'new' tag (y 148-186); 'Next strike' spotlight x 882-1264 (382x84): Three Hundred Strong medal blank on a small anvil, half hot, ring 78 %, 'Three Hundred Strong - 234 of 300 credited h - 66 h to go'; 'Show as list' toggle (sortable table with 'Sent to Steam' tags).
- **Rack 1 'Ore ingots - Hours on a single mastery 5 of 12'** (title row 20, medals 64 px, names 11 px in 2 lines, date line 11 px): five struck medals The First Hour (bronze, 'Earned 4/3/2025*'), Warming Up (silver, '4/9/2025*'), Getting Serious (silver, '6/2/2025*'), The First Percent (gold, '9/14/2025*'), Rain or Shine (gold, 'Earned 10/5/2026'); slot 6 Three Hundred Strong a glowing half-forged bar '234 of 300 credited h - 66 h to go' (78 %); six cold blueprint slots 500, 1,000, 2,500, 5,000, 7,500, 10,000 h (Half a Thousand, Four Digits, Quarter-Master, Halfway Up the Mountain, The Last Stretch, I Wanna Be A Master).
- **Rack 2 'Quench barrel - Total hours 6 of 12':** a barrel at x 124-224 with 12 numbered hoop tabs (6 lit); to its right 12 name plates 150x50 in 2 rows of 6 (x 236-1136): A Drop in the Ocean, Drop by Drop, Little by Little (bronze), A Small Stream, Steady Flow, Rising Water (silver) lit; A Strong Current 500 h next (dashed), Deep Water, Open Water, 'All Rivers, One Sea', Riding the Tide, The Whole Ocean cold.
- **Rack 3 'Braziers - Streak 12 of 65':** 12 lit braziers (First Spark, Back to Back, Three in a Row, 4-Day Chain, High Five, 6-Day Chain, One Full Week (silver, 'new'), 8-Day Chain, 9-Day Chain, Double Digits (silver), 15-Day Chain, 20-Day Chain), a brass plate 'Best 24' in the title row, a 13th brazier at 25 days (cold).
- **Lower band 'Bellows and maker's marks - Days and specials 11 of 22'** (title row 22; two rows of 11 cells at 102 px pitch from x 124; stamp 40 px + name 11 px in 2 lines): row 1 struck Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Your Own Yardstick, Benchmark Beaten, A Solid Hour, Deep Dive; row 2 cold A Month of Practice, A Hundred Practice Days, A Year of Practice (bellows slots), Every Hour Accounted For, Milestone Maker, Rest Is Part of the Plan (outlines), and five leather patches '???'. Tier key line: 'round bronze 1 notch, hexagon silver 2, shield gold 3, star-burst gilded + vermilion rim'.

## 12. Progress features

- Forging Track: 12 stages, spark at 4.092 of 11; 'Journeyman (Normalised) at 500 h, 227 h to go' with the hour labels and a 2.7 % true-scale chip.
- Place-value stockpile: 273 h = 2 ingots + 7 bars + 3 nuggets (12 objects instead of 273); third mould 73 of 100, 27 h to the third ingot; 492 h all time = 4 ingots + 9 bars + 2 nuggets + 0.3.
- Hot bar: 33 segments, 17 glowing = Lv 16 at 51.5 %, 16 h to Lv 17; under it the next five bars (35, 37, 39, 41, 43 h) leading to the Journeyman die (227 h in all).
- Six attribute plates with vertical heat fills to the next level (Math 19 %, Programming 45 %, Machine learning 64 %, Deep learning 87 %, Data 30 %, Research 78 %).
- Forge fire: tier by streak, 7 coals lit, 17 ghost coals to the best of 24; banked coals 1 of 3; heat-gauge ring 45 of 30 min with a second lap.
- Racks: Hours 5/12 as ingot slots, Total hours 6/12 as a 12-hoop barrel, Streak 12/65 as braziers; counter 34 of 111 (30.6 %).
- Equivalents plate: 273 h = 11.4 days nonstop = 6.8 forty-hour weeks; 10,000 h = 100 ingots = 250 weeks.
- Shift planner (what-ifs): 1, 2, 3, 4 and 6 h shifts = 26.6, 13.3, 8.9, 6.7, 4.4 years, labelled 'explore a pace'.

## 13. Feel-strong mechanics

- Mass and heat: 2 ingots + 7 bars + 3 nuggets beside a lit hearth; strength shown as stock you can count.
- A masterwork you watch improve at each of 12 ranks, with the finished piece ghosted behind it.
- Struck medals with weight (bevel, specular highlight, hammered texture) in four metals on racks.
- Rank-up (after practice): an anvil strike, at most 2 spark bursts per second, the next stage's billet swaps in; Reduce Motion shows it at once.
- Practice-only cosmetics: anvil finishes (iron, bronze at rank 3, steel at 6, gilded at 9), fire palettes at streaks 7, 100 and 1,000, banner trims by rank band.

## 14. Motion and Reduce Motion

One furnace glow breathes (opacity 0.9 to 1.0 over 5 s) and 8 ember particles drift (transform only), both paused on visibilitychange and removed under Reduce Motion; the scene is otherwise static. Strike and spark effects play only on Results or rank-up, at most 2 bursts per second.

## 15. Accessibility

Table toggle for the forging track (stage, hours, status), stockpile (denomination, count, hours), racks and plates; tier by rim notches + medal shape (round, hexagon, shield, star-burst) not colour; blueprint outlines 6.6:1; text 9.5:1 or better on dark; hot bar segments have text '17 / 33 h'; keyboard: Tab through plaques, tickets and slots, Enter opens; Reduce Motion static; no more than 2 spark flashes per second.

## 16. i18n

Plaque and ticket labels wrap to 2 lines; Zilla Slab headings fall back to Noto Serif SC 900 in zh; stage names have zh equivalents (section 3); the zh rank 炉火纯青 (rank 8) is a forge idiom, so the Blued stage doubles as a wink; Big Shoulders numerals stay Latin; tickets and plates grow in height for English +30 %.

## 17. Cost and risks

- **Cost L (about 6-7 weeks).** AnvilScene SVG with the stage-parametric blade generator, FurnaceFire (tier colours reuse `flameLevel`), ForgingTrack, IngotStockpile, medal presses (reuse `medal.ts` tiers) and an iron-plate CSS kit with rivet patterns; Outline, node ticket and Graph logic unchanged. The 12 billet stages need a one-day drawing spike.
- **Risks.** Dark and heavy may feel less welcoming to cozy players, so brass and ember stay generous; 12 convincing billet stages by code need the spike (fallback: 4 silhouettes tinted by stage); strike sparks stay under 3 flashes a second; ingots could be mistaken for currency, so the legend says they are only a picture of hours and no shop or trade ever exists.

## 18. Kept from v1, graftable

- **Kept:** medal metals and tiers (bronze, silver, gold, gilded) as struck medals, flame tiers as fire colour, node panel as the ticket, Outline and Graph logic.
- **Graftable:** the place-value stockpile (1/10/100/1,000 h), the 33-segment hot level bar, the forging track of 12 stages with an hour ruler, banked-coals Rest Tokens and the struck-medal rack can move to any direction.
