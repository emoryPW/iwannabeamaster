# B - Summit / 登顶

Build three static 1280x800 mockups (`home.html`, `mastery.html`, `achievements.html`) from this file plus `BRIEF.md`. Where this file and BRIEF differ, this file wins (see section 1).

**Pitch (EN).** Every mastery is a mountain. Twelve rank camps climb a switchback route to a summit at 10,000 h (0.8849 m per hour, so exactly the 8,849 m of Everest); your climber stands between Camp 4 and Camp 5 with five lit camps below and the cloud sea and snowline ahead. A glass HUD sits over a full-bleed golden-hour panorama.

**Pitch (ZH).** 每个目标都是一座山：十二个营地对应十二个段位，旅人沿着盘山路向上，身后是五个已经点亮的营地，前方是云海和雪线，山顶就是一万小时。海拔按 1 小时 = 0.8849 米计算，一万小时正好是珠穆朗玛峰的 8,849 米。一眼就能看出：我在哪、走了多远、下一个营地还有多少小时。

## 1. Data rules (read first; they correct BRIEF where it differs)

- **Names** come from `src/shared/achievementData.ts`. Specials (BRIEF section 4 is outdated): Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Every Hour Accounted For, Your Own Yardstick, Benchmark Beaten, Milestone Maker, A Solid Hour, Deep Dive, Rest Is Part of the Plan, plus five hidden ones shown as "???". The 5,000 h water rung is "All Rivers, One Sea". Streak days 4, 6, 8, 9, 15 and 20 are "4-Day Chain", "6-Day Chain" ... (zh 连续 N 天).
- **Tiers.** Hours ladder: T1 (1 h), T2 (10, 50 h), T3 (100 to 7,500 h), T4 (10,000 h). Water ladder = hours tier minus 1, minimum 1: T1 (1, 10, 50 h), T2 (100 to 7,500 h), T3 (10,000 h), so the six earned water medals are T1, T1, T1, T2, T2, T2 and none is gold. Streak: First Spark, Back to Back, Three in a Row, High Five and the N-Day Chains are T1; One Full Week and Double Digits are T2. Specials: Just as Planned, Sub-goal Cleared, Every Hour Accounted For, Milestone Maker, A Month of Practice are T2; A Hundred Practice Days and A Year of Practice are T3; every other special is T1.
- **Earned (34 of 111).** Hours 5 of 12 (1, 10, 50, 100, 200 h); water 6 of 12 (1 to 300 h); streak 12 of 65 (days 1-10, 15, 20; best 24); days, plan and specials 11 of 22 (the 11 listed in section 11). Dates: Rain or Shine and One Full Week read "Earned 10/5/2026" (what the app shows); The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* are mockup dates (keep the asterisk in notes.md). No other flag shows a date.
- **Pace.** "Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace" is this mastery's own 30-day average (about 24 min a day); the 53 min tile on Stats counts all masteries. Print the sentence, never the rate.
- **Levels.** Level = floor(sqrt(hours)); level L spans 2L + 1 h. AI Lv 16 = 256 h to 289 h (17 of 33 h, 51.5 %, 16 h to Lv 17). Guitar Lv 14 (Lv 15 at 225 h), Japanese Lv 3. Branch levels Math 7, Programming 6, Machine learning 7, Deep learning 6, Data 6, Research 5 (skill total 37); progress to the next level 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 %.
- **Words.** No banned word of BRIEF 6.1 appears anywhere. The third demo benchmark is titled "Earlier target" with "Past target date. Pick a new one whenever you like."

## 2. Metaphor and number rules

Each mastery is a mountain you climb. Weather and sky follow the local hour and are cosmetic; nothing ever turns bad.

- **Altitude = 0.8849 m x hours**, stated on the altimeter. Tenths of a metre = round(h x 8.849); show one decimal below 1,000 m and whole metres above (so 500 h = 442.5 m, 5,000 h = 4,425 m). AI 273.0 h = 241.6 m; 10,000 h = 8,849 m.
- **Ranks = 12 camps** (Camp 0 = Base Camp ... Camp 11 = Summit) on one switchback route, equally spaced by arc length so the picture stays readable. Climber at camp index + (h - from) / (next - from) = 4 + 23/250 = 4.092 of 11 = 37.2 % of the route.
- **Level = pack badge** (floor(sqrt(hours)); Lv 16, XP bar 17 of 33 h).
- **Six branches = six ridge flags** (shapes: circle, square, triangle, diamond, pentagon, star) with their own levels.
- **Streak = a trail of boot prints**: one print per day, 7 gold lit prints and 17 ghost prints to the best of 24. **Rest Tokens = 3 rope coils** (1 coiled and ready, 2 outline): a fixed rope holds your place on a rest day. (The campfire belongs to Pixel Quest, not here.)
- **Plan blocks = three pitches** on a rope. **Benchmarks = flags** planted on a node with a date plate.
- **Achievements = pennants:** hours = peaks, total hours = terraced pools, streak = waymark posts, practice days = suns, specials = embroidered patches. **Other masteries = other peaks of the same range** (Guitar behind; Japanese small and snowed in = archived).

## 3. Rank presentation

12 camps numbered 0-11 on one route, equally spaced by arc length and labelled 'camps equally spaced, hours are not'. Each camp is a tent icon with a number badge and a pennant whose cloth shape follows the rank band (0-2 triangle, 3-5 swallowtail, 6-8 notched, 9-11 double-tail: the same four shapes as medal tiers T1-T4). The real rank names are the camp names: Camp 0 Newcomer (Base Camp), Camp 1 Explorer, Camp 2 Learner, Camp 3 Apprentice, Camp 4 Practitioner (221.2 m), Camp 5 Journeyman (442.5 m), Camp 6 Adept, Camp 7 Specialist, Camp 8 Expert, Camp 9 Virtuoso, Camp 10 Luminary, Camp 11 Master = summit (8,849 m). Camps 0-4 are amber and lit; camps ahead are pale and dashed. zh: 大本营, 一号营地 ... 十一号营地 (峰顶), each beside the rank name (初出茅庐 ... 大师).

## 4. Palette

| Name | Hex | Use and contrast |
|---|---|---|
| Sky top | #2D5FA8 | Upper sky (scene only) |
| Sky mid | #7FB4E2 | Mid sky, cloud shadows |
| Horizon | #F3D9B0 | Golden-hour horizon; glow #F9C9A0, sun glow #FFD48A |
| Far ridges | #C6D3EE | Ridges far to near #C6D3EE, #A9BCE3, #8AA3D3, #6A88C0 (haze toward the horizon colour) |
| Hero peak lit | #46629D | Lit flank; route #FFF4D8 5.5:1, amber camp #FFB94D 3.5:1, gold climber disc 3.9:1 |
| Hero peak shade | #2E4678 | Shaded flank (route 8.5:1, amber 5.4:1) |
| Snow | #FFFFFF | Snow cap gradient to #D7E3F7; label text #14213D 16:1 |
| Glass plate | #0E1838 | All HUD plates at 86 % opacity (worst case over white sky = #303854): cream #FFF8EC 10.9:1, muted #C9D3F0 7.7:1, gold #FFC83D 7.5:1, teal #7FE0D0 7.4:1 |
| CTA orange | #F26B3A | Start practice with navy #14213D text 5.3:1; 3.8:1 vs glass |
| Gold | #FFC83D | Numerals, climber disc, XP fill, lit boot prints |
| Amber | #FFB94D | Lit camps, rope coil; navy numeral on it 9.4:1 |
| Teal light | #7FE0D0 | Done states and Steam dot on glass |
| Snowfield | #E6EEF9 | Lower page background on the mastery page (faint contour lines #C9D6EE) |
| Cream chip | #FFF4D8 | Scene callout chips; navy text 14.6:1 |

## 5. Fonts

Barlow Condensed 600/700 (headings, numerals, signage), Barlow 400/500 (body), Noto Sans SC 500/700 (zh).
Google Fonts query: `Barlow+Condensed:wght@600;700`, `Barlow:wght@400;500;600`, `Noto+Sans+SC:wght@400;500;700`.

## 6. Icons

All under `/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/` (CC BY 3.0; list every icon in notes.md).

| Use | Full path |
|---|---|
| Rail logo | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/mid-summit.svg |
| Rail Home | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/hut.svg |
| Rail Plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/treasure-map.svg |
| Rail Masteries | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/mountains.svg |
| Rail Achievements | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/medal.svg |
| Rail Stats | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/binoculars.svg |
| Rail Benchmarks | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/level-end-flag.svg |
| Rail Log | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/notebook.svg |
| Rail Settings | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/cog.svg |
| Climber | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/caro-asercion/mountain-climbing.svg |
| Camps | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/camping-tent.svg |
| Streak boot print | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/footprint.svg |
| Rest Tokens (rope coil) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/rope-coil.svg |
| Start practice | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/compass.svg |
| Mode: stopwatch | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/stopwatch.svg |
| Mode: hourglass | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/hourglass.svg |
| Level goal chip | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/stairs-goal.svg |
| Pack badge | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/backpack.svg |
| Benchmark flag | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/tower-flag.svg |
| Benchmark flag (alt) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/flying-flag.svg |
| Sun ring dawn | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/sunrise.svg |
| Summit | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/mountaintop.svg |
| Peaks band | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/summits.svg |
| Foreground pines | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/pine-tree.svg |
| Summit crest | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/eagle-emblem.svg |
| Water ladder | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/river.svg |
| Water ladder (alt) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/waterfall.svg |
| Yardstick (Great Pyramid) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/great-pyramid.svg |
| Patch: practice days | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/sun-radiations.svg |
| Patch: specials | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/key.svg |
| Patch: hidden | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/padlock.svg |
| Patch: plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/calendar.svg |

Procedural (code): mountain, ridges, route, camps' number badges, pennants, bunting, altimeter, branch flag shapes, footprint trail layout, waymark posts.

## 7. Signature pictures (drawing steps)

**7.1 The Route Panorama** (one inline SVG 1280x800 on Home; the same function crops to 1136x300 on the mastery page; drawn once, redrawn only when the sky preset changes by local hour).
1. Sky: linearGradient #2D5FA8 0 %, #7FB4E2 38 %, #F3D9B0 62 %, #F9C9A0 82 %; radial sun glow at (1040,455) r260 #FFD48A .55 to 0 and a #FFFBE6 disc r36; 3 % feTurbulence grain on top (baseFrequency .8, 2 octaves, static).
2. Clouds: 6 white ellipses rx 90-160 ry 18-26 at opacity .35-.65 with feGaussianBlur 9; two drift 20 px over 120 s (CSS transform, paused on visibilitychange, off under Reduce Motion).
3. Four far ridges from 1-D midpoint displacement (mulberry32, seed = hash('ai') + layer; 8 subdivisions; roughness .52; amplitude 150/130/110/80; baselines y 470/520/570/610; x from -20 to 1300), each filled with a vertical gradient from the ridge colour (+18 % white) to the horizon colour (55 % mix): #C6D3EE, #A9BCE3, #8AA3D3, #6A88C0.
4. Hero peak: polygon with base (300,650) and (1190,650) and apex (790,118), each flank 38 steps with +-17 px seeded jitter; lit #46629D; shade = right of the line apex to (860,650), clipped to the peak, #1D2F5A at .55.
5. Snow cap: the peak clipped above the snowline y 278 with a jagged lower edge (14 steps, +-10 px noise), fill white to #D7E3F7.
6. Route: one path of 11 switchbacks from (420,640) to (790,118) that stays inside the peak, e.g. (420,640) (600,612) (470,560) (640,520) (520,470) (690,430) (580,380) (730,340) (650,290) (760,240) (700,190) (790,118) as quadratic joins; pathLength=1000; stroke #FFF4D8 4 px round over a #14213D .5 casing 7 px; walked part solid via stroke-dasharray '372 1000' (372 = 4.092 / 11 x 1000), the rest dashed '2 8' at .8 opacity. Draw the route only over the hero peak so contrast holds.
7. Camps: 12 points at `path.getPointAtLength(L x i / 11)`: a 22 px tent icon (lit #FFB94D for i 0-4, pale #E8E2F4 for i 5-11), a 16 px navy number badge with a cream numeral, a pennant in the rank-band shape, and for camps 0, 4, 5 and 11 only a cream chip (#FFF4D8, navy text 13 px) with the rank name; a Table button lists all 12.
8. Climber at 372/1000: gold disc r15 (#FFC83D, navy 2 px outline, cream halo r20) with the mountain-climbing icon in navy and a chip '241.6 m'.
9. Cloud-sea teaser: a pale cloud band across the peak at camp 6 height labelled 'Cloud sea at Camp 6 (1,000 h)' and a dotted star band above camp 10 (ahead, not yet lit).
10. Foreground: two dark ridges (#3B5A8F, #243C68) at y 700/740 with 9 seeded pine icons. Guitar peak = a smaller peak at x 190-420 (apex y 400, base y 650) with a flag and a camp-3 marker. Japanese peak = a 72 px snow-white peak at x 1190-1262 (apex y 556, base y 620; archived, no flag), chip above it at x 1110-1262, y 528-550.
11. Biomes by camp (stated in the legend): meadow and pines below camp 3, bare alpine rock around camps 4-6, cloud sea from camp 6, stars from camp 10.

**7.2 True-scale altimeter** (mastery page, ruler 60 px wide, 276 px tall = 8,849 m).
1. Vertical ruler; amber fill 2.7 % = 7.5 px; 12 camp ticks at true scale fanned with leader lines to labels (0, 8.8, 44.2, 88.5, 221.2, 442.5, 884.9, 2,212, 4,425, 6,637, 7,964, 8,849 m; the first five ticks sit within 14 px, so fan them to 18 px spacing).
2. Yardstick silhouettes: Great Pyramid about 139 m (passed at 157 h), Eiffel Tower 330 m (373 h, 100 h away), Burj Khalifa 828 m (936 h). Verify heights before shipping.
3. Caption: '1 h = 0.8849 m. 273.0 h = 241.6 m = 2.7 % of the way to 8,849 m'.

**7.3 Seven ledges** (card 548x224): 7 stair treads rising from the climber (241.6 m) to Camp 5 (442.5 m), tread width proportional to hours; labels right of the stairs, one row each (19 px): '+16 h Level 17 255.7 m', '+35 h Level 18 286.7 m', '+37 h Level 19 319.4 m', '+39 h Level 20 354.0 m', '+41 h Level 21 390.2 m', '+43 h Level 22 428.3 m', '+16 h Camp 5 Journeyman 442.5 m' (sum 227 h); under it a bar 'Camp 4 to Camp 5: 23 of 250 h, 9.2 % of this leg'.

**7.4 Boot-print trail, rope coils and bunting.**
1. Trail (Home streak plate 264x88): 24 boot prints (the footprint icon at 18 px, alternating left and right by mirroring) at 9 px pitch along a gentle S path (216 px); the first 7 are gold #FFC83D fill, the other 17 are ghosts (outline only, #C9D3F0 at .45). Caption 'Streak 7 days - best 24'.
2. Rope coils: three rope-coil icons at 22 px; one filled amber #FFB94D, two outline; caption 'Rest Tokens 1 of 3'.
3. Bunting (achievements): a catenary path across x 128-1264 with a 14 px sag; 111 pennants every 10.2 px; the 34 earned pennants are raised and drawn 8x12 px in tier shape (triangle T1 #C98A4B, swallowtail T2 #C9CED4, notched T3 #F2C14E, double-tail T4 #BDEBFF), the 77 unearned are outline only (#C9D3F0 at .7). Order: hours 12, water 12, streak 65, days and specials 22, earned first within each family.

## 8. Shell (every screen)

Left rail: navy glass #0E1838 at 86 %, mid-summit logo at y 20-72, 8 round-rectangle buttons 64 px (radius 18) with a 28 px icon and a 13 px label at x 24, y 92 + 80 i (Home, Plan, Masteries, Achievements, Stats, Benchmarks, Log, Settings); active = cream #FFF8EC fill with navy icon.

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Rail | 0 | 0 | 112 | 800 | As above |
| Top pill | 128 | 14 | 1136 | 60 | Glass pill, items below |
| ~Node chip | 140 | 20 | 340 | 48 | Compass icon + 'Artificial Intelligence > Math > Math: Review > Exercise 3' |
| ~Mode switch | 488 | 24 | 88 | 40 | Stopwatch / hourglass segmented |
| ~Elapsed | 584 | 24 | 80 | 40 | '00:00' Barlow Condensed 700 30 px |
| ~Start practice | 672 | 22 | 150 | 44 | Orange pill, compass icon, navy text; on every screen |
| ~Pause, Stop | 830 | 22 | 96 | 44 | Two 44 px outlined circles |
| ~Streak chip | 940 | 22 | 136 | 44 | Boot-print icon + '7' (gold 24 px) + 'Best 24' |
| ~Rest coils | 1088 | 28 | 72 | 32 | 3 rope coils, 1 filled |
| ~Steam dot | 1248 | 40 | 8 | 8 | 8 px teal dot |

## 9. Home (the Route Panorama fills 1280x800 behind everything)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Left plate | 128 | 90 | 312 | 214 | Identity and altitude |
| Right plate | 1000 | 90 | 264 | 214 | Sun ring |
| Streak plate | 1000 | 312 | 264 | 88 | Boot-print trail and rope coils |
| Honest strip | 128 | 624 | 1136 | 16 | True-scale hairline |
| Pitch card 1 | 128 | 648 | 284 | 132 | 08:00 |
| Pitch card 2 | 424 | 648 | 284 | 132 | 14:00 |
| Pitch card 3 | 720 | 648 | 284 | 132 | 20:00 |
| Goal chip 1 | 1016 | 648 | 248 | 40 | Level 17 |
| Goal chip 2 | 1016 | 694 | 248 | 40 | Camp 5 |
| Goal chip 3 | 1016 | 740 | 248 | 40 | Three Hundred Strong |
| ~Scene callouts | 128 | 90 | 1136 | 534 | Cream chips over the panorama |

- **Left plate** (budget 30 + 20 + 56 + 8 + 40 + 16 = 170 of 194): 'ARTIFICIAL INTELLIGENCE' (Barlow Condensed 700 24 px); 'Camp 4 - Practitioner' with a swallowtail pennant; a 56 px navy pack badge 'LV 16' (gold numerals) beside an XP bar 'XP 17 / 33 h' (200x12, 51.5 % gold) and '16 h to Lv 17'; '241.6 m' (gold, 40 px) with '273.0 h of 10,000 h - 2.7 %'.
- **Right plate:** sunrise icon, a sun ring r56 (inner ring closed in gold = 30 min, outer white arc of 50 % = +15 min bonus), centre '45 / 30 min', caption 'Daily target met. Anything more is a bonus.'.
- **Streak plate:** 'Streak 7 days - best 24'; 24 boot prints (7 gold, 17 ghost); 'Rest Tokens 1 of 3' with 3 rope coils (1 filled).
- **Scene callouts** (cream chips #FFF4D8, navy text 13 px, max width 240, 1 px leader lines, placed on the side of the route that has room, never over a plate or card (plates occupy x 128-440 and x 1000-1264, y 90-400): at Camp 5 'Camp 5 - Journeyman at 500 h / 227 h to go / about 18 months, around 19 Apr 2028 at your 30-day pace'; beside the climber '241.6 m'; at the summit flag 'Summit - 10,000 h - 8,849 m'; at Camp 6 'Cloud sea at Camp 6 (1,000 h)'; Guitar peak chip at x 150-380, y 360-396 'Guitar - Camp 3 Apprentice - 206.8 h - 43.2 h to Camp 4'; Japanese chip 'Japanese - archived'. Clicking a peak switches the mastery.
- **Honest strip:** a 4 px hairline with a 31 px gold fill (2.7 % of 1,136) and 'True scale: 273 of 10,000 h (2.7 %). Camps are equally spaced; hours are not.'
- **Pitch cards** (glass, trail-sign notch): '08:00 AI > Math > Math: Basics > Exercise 4 - 30 min - Done' (teal check); '14:00 AI > Math > Math: Review > Exercise 3 - 15 of 30 min' (rope bar half climbed, 'Start timer' play button); '20:00 Guitar > Technique > Technique: Drills > Exercise 1 - 30 min - Planned' ('Start timer'). Path wraps to 2 lines (13 px).
- **Goal chips** (one line each, text 13 px, details in tooltips): 'Level 17 - 16 h' (stairs-goal icon), 'Camp 5 - 227 h' (flag icon), 'Three Hundred Strong - 66 h' (medal icon; tooltip '234 of 300 credited h').

**Two-second read.** Where = the climber '241.6 m' between Camps 4 and 5. How far = five lit camps (Camp 0 to Camp 4) below and the honest 2.7 % strip. Next = the three goal chips.

## 10. AI mastery page (Masteries active)

The hero crop is the panorama; below y 384 the page is the snowfield #E6EEF9 with navy glass plates on it (a 40 px mist gradient joins them).

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Hero crop | 128 | 84 | 1136 | 300 | The mountain larger, climber mid-frame |
| ~Altimeter | 140 | 96 | 90 | 276 | See 7.2 |
| ~Branch chips | 244 | 336 | 654 | 36 | Six glass chips 104x36 |
| ~Right plate | 900 | 96 | 350 | 276 | Rank, level, ledger |
| Tabs | 128 | 394 | 572 | 36 | Outline (active) / Graph / Mosaic |
| Outline | 128 | 438 | 572 | 350 | Rows 38 px, 9 visible, bottom fade, list scrolls |
| Seven ledges card | 716 | 394 | 548 | 224 | See 7.3 |
| Field notes panel | 716 | 628 | 548 | 160 | Three-column form |

- **Branch chips** (flag shape + 'Name Lv n' + hours): Math Lv 7 51.8 h, Programming Lv 6 41.8 h, Machine learning Lv 7 58.6 h, Deep learning Lv 6 47.3 h, Data Lv 6 39.9 h, Research Lv 5 33.6 h.
- **Right plate** (budget 22 + 52 + 46 + 52 + 18 + 34 = 224 + gaps 25 + padding 16 = 265 of 276): 'Camp 4 Practitioner (since 250 h)'; Lv 16 pack badge + XP '17 of 33 h'; 'Next: Camp 5 Journeyman at 500 h' with a bar '23 of 250 h - 9.2 % of this leg - 227 h to go'; two ledger chips 'Rolled 273 h counts for rank' and 'Credited 234 h counts for Steam'; one line 'Equals 11.4 days nonstop = 6.8 work weeks (40 h)'; pace 'Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace' (2 lines).
- **Outline rows** (branch flag shape, name, 'Lv', mini rope bar, 'hours / target'), 9 visible: Artificial Intelligence Lv 16 273.0 / 10,000 h; Math Lv 7 51.8 / 1,000 h (expanded); Math: Basics Lv 4 19.4 / 200 h; Math: Drills Lv 3 9.0 / 200 h; Math: Projects Lv 3 10.1 / 200 h; Math: Review Lv 3 13.3 / 200 h; Programming Lv 6 41.8 / 1,000 h with the flag 'Next checkpoint 41.8 of 51.8 h by 4 Nov 2026, about 20 min a day'; Machine learning Lv 7 58.6 / 1,000 h; Deep learning Lv 6 47.3 / 1,000 h; Data and Research fade below (their hours are on the chips).
- **Field notes** (three columns of 168 px, budget 140 of 160): column 1 'Mastery name' and 'Why (optional)' (2 x 44); column 2 colour chips with shapes (2 rows of 4) and 'Plan'; column 3 'Allocation' hatched bar '6,000 h planned, 4,000 h unplanned' with 'Fill unplanned' and 'Distribute evenly' stacked.
- **Graph tab:** six coloured routes up the same peak (line width = sqrt(hours), a flag at each branch's own level). **Mosaic tab:** the 100 x 100 sheet shaded as a topographic map with 273 trodden cells in growing-square order (16 x 16 + 17) and a mark per branch.

## 11. Achievements page: the Summit Register (Achievements active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Plate row | 128 | 84 | 1136 | 56 | Counter, link, Recently earned |
| Bunting | 128 | 144 | 1136 | 36 | 111 pennants, see 7.4 |
| Band 1 Peaks | 128 | 188 | 1136 | 164 | Hours on a single mastery |
| Band 2 Water | 128 | 360 | 1136 | 140 | Total hours |
| Band 3 Trail | 128 | 508 | 1136 | 120 | Streak |
| Band 4 Days and specials | 128 | 636 | 1136 | 152 | Suns and patches |

- **Plate row:** left glass plate '34 of 111' (Barlow Condensed 700 40 px gold) with the link 'How credit works, on the honest page'; right 'Recently earned: One Full Week, Rain or Shine' with a 'new' tag; 'List' button (table with 'Sent to Steam' tags).
- **Band 1 'Hours on a single mastery 5 of 12'** (ridge of 12 peaks of rising height, x 140-1244, pitch 92; flag per peak; name 11 px in 2 lines and hours under each): The First Hour 1 h (T1, 'Earned 4/3/2025*'), Warming Up 10 h (T2, '4/9/2025*'), Getting Serious 50 h (T2, '6/2/2025*'), The First Percent 100 h (T3, '9/14/2025*'), Rain or Shine 200 h (T3, 'Earned 10/5/2026'); Three Hundred Strong 300 h half hoisted (rope drawn 78 %, '234 of 300 credited h - 66 h to go'); six furled flags Half a Thousand 500, Four Digits 1,000, Quarter-Master 2,500, Halfway Up the Mountain 5,000, The Last Stretch 7,500, I Wanna Be A Master 10,000 h.
- **Band 2 'Total hours 6 of 12'** (12 terraced pools stepping down a valley): A Drop in the Ocean, Drop by Drop, Little by Little (T1 triangle, bronze); A Small Stream, Steady Flow, Rising Water (T2 swallowtail, silver); A Strong Current 500 h next with a dashed ring; Deep Water, Open Water, 'All Rivers, One Sea', Riding the Tide, The Whole Ocean.
- **Band 3 'Streak 12 of 65'** (12 waymark posts topped with a tier pennant and a boot-print plate, 13 slots at 84 px pitch): First Spark, Back to Back, Three in a Row, 4-Day Chain, High Five, 6-Day Chain, One Full Week (T2, 'new'), 8-Day Chain, 9-Day Chain, Double Digits (T2), 15-Day Chain, 20-Day Chain; a gold flag 'Best 24'; a dashed post at 25 days; link 'Show all 65 rungs'.
- **Band 4 'Days and specials 11 of 22':** left block x 140-420, three outline suns (A Month of Practice 30, A Hundred Practice Days 100, A Year of Practice 365); right block x 440-1250, 19 round embroidered patches (stitched border dasharray 3 2) in two rows of 10 and 9 at 81 px pitch, name 11 px in 2 lines under each: row 1 earned Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Your Own Yardstick, Benchmark Beaten, A Solid Hour; row 2 earned Deep Dive, outline patches Every Hour Accounted For, Milestone Maker, Rest Is Part of the Plan, and five grey patches '???'.
- Tier = pennant and patch shape plus metal.

## 12. Progress features

- The Route: 12 camps equally spaced (stated), solid route walked, dashed ahead, climber at 4.092 of 11; ledge bar 'Camp 4 to Camp 5: 23 of 250 h, 9.2 % of this leg'.
- True-scale altimeter and honest strip: 241.6 m of 8,849 m = 2.7 %, always on screen next to the rank-space picture, with yardsticks (Great Pyramid about 139 m passed at 157 h; Eiffel Tower 330 m at 373 h).
- Seven ledges: the 227 h to Camp 5 split by levels: +16, +35, +37, +39, +41, +43, +16 h with altitudes 255.7, 286.7, 319.4, 354.0, 390.2, 428.3, 442.5 m.
- Pack badge and XP bar: Lv 16, 17 of 33 h, 16 h to Lv 17.
- Boot-print trail: 7 gold prints, 17 ghost prints to the best of 24; 3 rope coils (1 filled); sun ring 45 of 30 min with a bonus arc.
- Six ridge flags (Outline, chips and Graph): Math Lv 7 51.8 h, Programming Lv 6 41.8 h, Machine learning Lv 7 58.6 h, Deep learning Lv 6 47.3 h, Data Lv 6 39.9 h, Research Lv 5 33.6 h with next-level rings 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 %.
- Bunting of 111 pennants, 34 raised; ladder counters 5/12, 6/12, 12/65, 11/22.
- Year as a mountain range: the 371 days as a ridge (height = minutes, best day 3 h 05 min tallest, rest days are valleys); pace what-ifs as five rope lines (26.6, 13.3, 8.9, 6.7, 4.4 years) labelled 'explore a pace'.

## 13. Feel-strong mechanics

- Looking down: five lit camps (Camp 0 to Camp 4) and a valley below you, the summit flag always above; 241.6 m is higher than the Great Pyramid and the Eiffel Tower is only about 100 h away.
- Seven ledges turn 227 h into a staircase of 16-43 h steps you can see.
- Camp ceremony at rank-up (after practice): the new tent is pitched, the pennant raised, the bunting extends; static final frame under Reduce Motion.
- 111 pennants on one line with 34 flying.
- Practice-only cosmetics: tent colours per camp band, summit flag designs at 1,000, 5,000 and 10,000 h, bunting trims per tier.

## 14. Motion and Reduce Motion

Two clouds drift 20 px over 120 s (transform only), paused on visibilitychange and static under Reduce Motion; nothing else moves at idle. Replay of the climb is an on-demand date scrubber (no animation under Reduce Motion). The sky preset by local hour is applied once at launch.

## 15. Accessibility

Table button lists all 12 camps (camp, hours, altitude, status) and the ledges; pennants and patches differ by shape per tier; branch flags by shape; plates carry every word at 7.4:1 or better so contrast never depends on the sky; route drawn only over the dark peak; focus ring cream 2 px + navy 2 px; Reduce Motion static; no flashes; UI scale 80-200 %: the scene crops by viewBox and plates stack, text never scales with the scene.

## 16. i18n

Labels are HTML on glass plates with leader lines; camp names wrap to 2 lines; rail labels allow 2 lines; Noto Sans SC 500/700 for zh; plates grow vertically, the scene crops instead of shrinking text.

## 17. Cost and risks

- **Cost L (about 6-7 weeks).** One parametric RoutePanorama SVG component (seeded ridges, camps by `getPointAtLength`, climber, bunting) reused on Home, Masteries and the store capsule; the glass HUD is plain CSS; new AltimeterStrip, SevenLedges, BootTrail and Bunting components; Outline, node panel and Graph logic unchanged (Graph gets a six-route skin). Reuses `svg.ts` hash32/rng, flame levels for the trail length and medal tiers for pennant shapes.
- **Risks.** Equal camp spacing reads as linear progress unless the honest strip stays on every screen; 0.8849 m per hour is arbitrary but stated; yardstick heights must be verified; the hero costs height at 960x640 (the viewBox crops, plates stack); every mastery is a mountain, so the peak shape is seeded by mastery id and the summit flag carries the player's icon; glass needs the 86 % alpha to hold AA over the bright horizon.

## 18. Kept from v1, graftable

- **Kept:** flame levels (trail length tiers), medal tiers (pennant shapes), Outline / Graph / Mosaic data and the node panel, seeded RNG utilities (`svg.ts` hash32 and rng), the 100x100 hour order (relief sheet).
- **Graftable:** Seven ledges and the true-scale altimeter work with any ladder; the 111-pennant bunting is a counter for any direction; the cloud-sea and biome-by-rank idea suits Hour Isle or Pixel Quest.
