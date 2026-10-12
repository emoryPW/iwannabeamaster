# A - Ink Garden / 墨园 (the low-risk evolution)

Build three static 1280x800 mockups (`home.html`, `mastery.html`, `achievements.html`) from this file plus `BRIEF.md`. Where this file and BRIEF differ, this file wins (see section 1).

**Pitch (EN).** The safe evolution. Same warm paper, sidebar and header, but every page now opens on a big illustrated plate: a 332 px bonsai in a moon gate with a gold ghost of the 10,000 h tree behind it, a 96 px vermilion rank seal, 12 hanko seals pressed one by one on a rail, brush-stroke Level and Zoom Ladder bars, an enso daily ring and a cedar curio shelf of medals.

**Pitch (ZH).** 最稳妥的升级：保留熟悉的纸墨风格、侧边栏和顶栏，但每一页都先给你一幅大画。月洞门里是 332 像素高的盆景，身后叠着一万小时之后的金色影子；左上角是一枚 96 像素的朱红段位大印；十二个段位变成十二枚印章，一枚一枚盖上；等级、经验和今日目标变成毛笔画的进度条；成就陈列在雪松博古架上。改动最小，却已经明显像一款游戏。

## 1. Data rules (read first; they correct BRIEF where it differs)

- **Names** come from `src/shared/achievementData.ts`. Specials (BRIEF section 4 is outdated): Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Every Hour Accounted For, Your Own Yardstick, Benchmark Beaten, Milestone Maker, A Solid Hour, Deep Dive, Rest Is Part of the Plan, plus five hidden ones shown as "???". The 5,000 h water rung is "All Rivers, One Sea". Streak days 4, 6, 8, 9, 15 and 20 are "4-Day Chain", "6-Day Chain" ... (zh 连续 N 天).
- **Tiers.** Hours ladder: T1 (1 h), T2 (10, 50 h), T3 (100 to 7,500 h), T4 (10,000 h). Water ladder = hours tier minus 1, minimum 1: T1 (1, 10, 50 h), T2 (100 to 7,500 h), T3 (10,000 h), so the six earned water medals are T1, T1, T1, T2, T2, T2 and none is gold. Streak: First Spark, Back to Back, Three in a Row, High Five and the N-Day Chains are T1; One Full Week and Double Digits are T2. Specials: Just as Planned, Sub-goal Cleared, Every Hour Accounted For, Milestone Maker, A Month of Practice are T2; A Hundred Practice Days and A Year of Practice are T3; every other special is T1.
- **Earned (34 of 111).** Hours 5 of 12 (1, 10, 50, 100, 200 h); water 6 of 12 (1 to 300 h); streak 12 of 65 (days 1-10, 15, 20; best 24); days, plan and specials 11 of 22 (the 11 listed in section 11). Dates: Rain or Shine and One Full Week read "Earned 10/5/2026" (what the app shows); The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* are mockup dates (keep the asterisk in notes.md). No other card shows a date.
- **Pace.** "Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace" is this mastery's own 30-day average (about 24 min a day); the 53 min tile on Stats counts all masteries. Print the sentence, never the rate.
- **Levels.** Level = floor(sqrt(hours)); level L spans 2L + 1 h. AI Lv 16 = 256 h to 289 h (17 of 33 h, 51.5 %, 16 h to Lv 17). Guitar Lv 14 (Lv 15 at 225 h), Japanese Lv 3. Branch levels Math 7, Programming 6, Machine learning 7, Deep learning 6, Data 6, Research 5 (skill total 37); progress to the next level 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 %. Practice Level (all time 492 h 17 min) = Lv 22, 18.4 % to Lv 23.
- **Words.** No banned word of BRIEF 6.1 appears anywhere. The third demo benchmark is titled "Earlier target" with "Past target date. Pick a new one whenever you like."

## 2. Metaphor and number rules

A scholar's garden you tend for 10,000 hours. Nothing ever wilts or fades.

- **Mastery = a bonsai.** v1 rules kept: trunk height = log10(1 + h) / log10(10001), gold at 10,000 h. The coordinates in section 7 are the 273 h instance; in the app the same generator runs on live hours.
- **Branches and pads.** Top-level goals = six branches; one leaf pad = 10 h of that branch, so pads can be counted: AI = 24 pads + 6 buds = 24 x 10 + 33.0 h = 273.0 h. Sub-goals = leaf clusters on a pad.
- **Ranks = 12 hanko seals** pressed on a seal rail. **Level** = Lv 16 on a brush bar (17 of 33 h).
- **Streak = paper lanterns** on a bough (7 lit, 17 faint ghosts to the best of 24). **Rest Tokens = 3 tea cups** (Home: 3 river stones), 1 full.
- **Daily target = enso**, a brush circle that closes at 100 % and grows a gold outer arc for the bonus.
- **Plan blocks = hanging ema plaques. Benchmarks = vermilion flags.** **Achievements = medals on a cedar curio shelf. Other masteries = small pots on a shelf.**
- The gold ghost tree is a shape cue ("taller, later"), not a measure. The honest measures are the pad count and the true-scale hairline.

## 3. Rank presentation

12 square hanko seals, 52 px at 58 px pitch, each rotated by a seeded +-1.5 degrees, carved with the existing procedural sigil in paper colour (petals = 3 + ceil(rank x 0.75), rings = 1 + floor(rank / 4), gems from rank 8).

- Seals 0-4 (Newcomer, Explorer, Learner, Apprentice, Practitioner) are stamped solid. The current seal (Practitioner, 250 h) is 64 px with a wet-ink highlight.
- Seal 5 Journeyman (500 h) is a dashed outline inked from the bottom to 9.2 % (23 of 250 h).
- Seals 6-11 are dotted outlines at 1,000 (Adept), 2,500 (Specialist), 5,000 (Expert), 7,500 (Virtuoso), 9,000 (Luminary), 10,000 h (Master).
- zh: the seal carries the 4-character idiom in a 2 x 2 carved layout (初出茅庐, 初窥门径, 渐入佳境, 小有所成, 登堂入室, 驾轻就熟, 得心应手, 融会贯通, 炉火纯青, 登峰造极, 出神入化; Master 大师 on two lines). en: the sigil fills the seal and the English name sits on a plate (current and next only).
- The Home rank emblem is the current seal at 96 px (same glyph) with a jade Level medallion.

## 4. Palette

Light theme is the default; the dark theme (moonlit ink) uses the same tokens.

| Name | Hex | Use and contrast |
|---|---|---|
| Paper | #F6F1E7 | Page; ink 15.2:1, soft ink 6.8:1 |
| Raised paper | #FBF8F1 | Cards, plate, header; ink 16.1:1, soft ink 7.3:1 |
| Silk mount | #E4D6B4 | Wall of the moon gate, bed of the road scroll; ink 11.9:1 |
| Ink / soft ink | #1F1B16 / #5A5247 | Text, outlines, trunk / secondary text |
| Seal vermilion | #C8402B | Seals, bars, big shapes (4.7:1 vs raised; paper glyph on it 4.4:1, large shapes only). Small red text #B33A25 (5.3:1 on paper); button fill #B63A26 with #FFFAF0 text (5.6:1) |
| Jade | #2F7D6B | Pads, Level and Rank bars (4.6:1 vs raised); jade text #276B5B (5.6:1) |
| Gold leaf | #C9A227 | Ghost tree, ring arcs, brass plates (decoration only, 2.1:1); gold text #7F620D (5.1:1); ink on brass 7.1:1 |
| Cedar | #8A5A35 | Moon-gate ring (4.1:1 vs silk), shelf boards; dark cedar #4B2E1A back panel with cream #FBF8F1 text 11.6:1 and locked-label #D9C9A6 7.5:1 |
| Tag wood | #C9A66B | Hanging tags, board highlight; ink on it 7.5:1 |
| Clay pot | #B5683F | Pot gradient to #8A4A2A; blossom #E8A0B4 cleared nodes; celadon #8DB5A5 buds |
| Trough | #ECE5D6 | Bar troughs (decoration); jade fill on it 3.9:1 |
| Moonlit ink (dark) | #14181B | Dark page; panel #1C2226, text #E8E2D2 (13.8:1 page, 12.4:1 panel), vermilion #E0634D (4.6:1 on panel) |

## 5. Fonts

Newsreader 600/700 (English headings and big numerals, lining figures), Inter 400/500/600 (UI text, as v1), Noto Serif SC 700 (zh headings and seal characters), Noto Sans SC 400/500/700 (zh UI), Ma Shan Zheng (single brush characters on zh seals at 28 px and up).
Google Fonts query: `Newsreader:opsz,wght@6..72,500;600;700`, `Inter:wght@400;500;600`, `Noto+Serif+SC:wght@600;700`, `Noto+Sans+SC:wght@400;500;700`, `Ma+Shan+Zheng`.

## 6. Icons

All under `/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/` (CC BY 3.0, credit line in Settings > About; list every icon in notes.md).

| Use | Full path |
|---|---|
| Nav Home | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/pagoda.svg |
| Nav Plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/scroll-unfurled.svg |
| Nav Masteries | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/bonsai-tree.svg |
| Nav Achievements | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/trophy.svg |
| Nav Stats | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/abacus.svg |
| Nav Benchmarks | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/flag-objective.svg |
| Nav Log | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/quill-ink.svg |
| Nav Settings | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/cog.svg |
| Start practice | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/stamper.svg |
| Mode: stopwatch | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/stopwatch.svg |
| Mode: hourglass | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/hourglass.svg |
| Streak lantern | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/paper-lantern.svg |
| Rest stones | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/stone-pile.svg |
| Tea cup (header Rest Tokens) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/teapot.svg |
| Enso note | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/ink-swirl.svg |
| Seal frame (optional carve) | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/wax-seal.svg |
| Ema rail | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/bamboo.svg |
| Road scroll decor | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/mountains.svg |
| Road scroll decor | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/stone-path.svg |
| Branch: Math | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/abacus.svg |
| Branch: Programming | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/cpu.svg |
| Branch: Machine learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/brain.svg |
| Branch: Deep learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/mesh-network.svg |
| Branch: Data | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/database.svg |
| Branch: Research | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lord-berandas/microscope.svg |
| Medal: total hours | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/droplets.svg |
| Medal: streak | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/carl-olsen/flame.svg |
| Medal: practice days | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/sun-radiations.svg |
| Medal: plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/calendar.svg |
| Medal: specials | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/key.svg |
| Medal: hidden | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/padlock.svg |

Procedural (code): the bonsai (existing `layoutBonsai`, scaled up), 12 hanko seals (`sigil.ts`), medals (`medal.ts`; hours medals use stopwatch above), lantern chain, enso ring, brush bars, moon gate, washi week cards.

## 7. Signature pictures (drawing steps)

**7.1 Moon Gate Bonsai Plate** (one SVG, viewBox 440x400; 332 px tall on Home = scale 0.83, 250 px on the mastery page = scale 0.625).

1. Wall: rect 440x400 fill #E4D6B4 plus a 5 % feTurbulence grain (baseFrequency 0.9, 2 octaves).
2. Gate: circle c(220,196) r170 is used as a clipPath and as the cedar ring (stroke #8A5A35 14 px, inner stroke #4B2E1A 2 px at r163, 8 brass studs #C9A227 r3 at 45 degree steps).
3. Inside the clip: radial gradient #FBF8F1 to #ECE5D6; sun disc #E8C766 r24 at (300,120) opacity .85; three ink-wash ridges from seeded midpoint displacement (mulberry32, seed = hash('ai') + layer, 6 subdivisions, roughness .5, amplitude 46/34/24, baselines y 250/280/310) filled #DCE3E0 / #B8C6C4 / #8CA5A4 at opacity .55/.75/.9; a white mist band y 255-300 (white .6 to 0).
4. Gold ghost: the same bonsai at scale 1.32 about the pot centre (220,332); branches and pads as strokes #C9A227 1.4 px dashed 4 6 at .55 opacity plus pad fill #C9A227 at .08.
5. Pot: path M150 330 H290 L274 372 H166 Z with a vertical gradient #B5683F to #8A4A2A, rim rect (146,322,148,12) rx3 #8A4A2A, and a 26 px square vermilion hanko of the current rank on the front.
6. Trunk: path `M222 330 C206 296 244 268 226 228 C214 202 230 182 224 152`, stroke #1F1B16 width 16 round, plus the same path in #5A5247 width 4 shifted -3 px as highlight.
7. Six branches as quadratic curves attach -> tip, control point 24 px above the midpoint: Math (224,300)->(332,266), Programming (222,285)->(118,262), Machine learning (230,245)->(340,204), Deep learning (226,232)->(112,196), Data (226,195)->(312,150), Research (222,182)->(140,142); stroke #1F1B16, width 5 at the attach end to 2 at the tip.
8. Pads: ellipse rx17 ry9, gradient #4A9C86 to #2F7D6B, outline 1.4 px #1F1B16, rotated to the branch tangent; count per branch = floor(hours / 10) placed from the tip inward at curve parameters u = 1, .81, .62, .43, .24; a bud ellipse scaled (remainder / 10, minimum 3 px) sits just beyond the tip in #8DB5A5. AI: Math 5 pads + 1.8 h bud, Programming 4 + 1.8, Machine learning 5 + 8.6, Deep learning 4 + 7.3, Data 3 + 9.9, Research 3 + 3.6 (24 pads, 33.0 h of buds).
9. Mastery page only: hanging wooden tags (rect 58x22 #C9A66B, 1 px #4B2E1A) from each tip with the branch glyph and hours.
10. HTML overlays (never inside the SVG, so text stays 12 px or more): Home title tag, plaque under the pot, lantern bough (see section 9).

**7.2 Seal Rail** (HTML + SVG; 12 seals 52 px, pitch 58 px).
1. Rounded square rx3 rotated (rand - .5) x 3 degrees; fill #C8402B with an ink-bleed edge (feTurbulence baseFrequency .04, 2 octaves, feDisplacementMap scale 2.5); sigil in #F6F1E7 by the `sigil.ts` rule.
2. Seal 4 (current) at 64 px with a highlight stroke; seal 5 a dashed vermilion outline filled from the bottom by a clipPath of 9.2 % height; seals 6-11 dotted outlines.
3. Under each seal the hour threshold (12 px, soft ink); under the current and next seals one label 'Practitioner > Journeyman' (Inter 13 px).
4. True-scale hairline under the rail: the rail's inner width 696 px = 10,000 h, so a 19 px vermilion tick (5 px tall) = 273 h (2.7 %); caption 'True scale: 273 of 10,000 h (2.7 %)' right-aligned (11 px).

**7.3 Brush bars, enso ring and Zoom Ladder.**
1. Trough rect rx6 #ECE5D6; fill is a path of two offset curves with round caps and +-1.2 px jitter every 24 px plus one static feDisplacementMap scale 2; jade #2F7D6B for Level, Rank and Master, vermilion #C8402B for the bonus tail. Minimum visible fill 6 px (Master sliver 2.7 %).
2. Enso (150 px box, drawn at 124 px on Home): r48, stroke 9 round, dasharray 286 16 (a broken circle that closes at 100 %); outer arc r62 stroke 5 gold #C9A227 for the +50 % bonus (194.8 of 389.6); centre text '45 / 30 min'.
3. Zoom Ladder row (76 px): 22 px glyph + label line, 14 px bar (rx7), numbers line (12 px). The Today bar scales 0-150 %: jade to 100 %, vermilion tail to 150 %.

**7.4 Curio shelf.**
1. Back panel #4B2E1A with a 12 % ice-crack lattice overlay (SVG pattern of random line fragments); compartments from #8A5A35 boards with a 4 px #C9A66B top highlight; brass plates (#C9A227, text #1F1B16 12 px).
2. Medals via `medal.ts` at 60-64 px: T1 #C98A4B/#7A4A22, T2 #C9CED4/#6F7882, T3 #E0BE4A/#8F6F0E, T4 #F0D36A/#C8402B; tier also by 1-4 rim rings and rays (T3 12, T4 16). Locked = engraved inset niche with the rung number.
3. The next-goal medal (Three Hundred Strong) fills from the bottom by clipPath to 78 % (234 of 300 credited h).

**7.5 Road scroll** (mastery page, 1024x88).
1. Handscroll bed rect #E4D6B4 with two 6 px roller caps #8A5A35; a wavy ink-wash road (seeded displacement, stroke #5A5247 3 px, dashed ahead of the traveller).
2. 12 pavilion stations equally spaced (24 px pavilion glyph, hours label 11 px under each: 0, 10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, 10,000 h); stations 0-4 filled ink, 5-11 outline.
3. Traveller (a 20 px vermilion dot with a hat) at 4.092 of 11 = 37.2 % of the road; label 'You are here'.
4. Hairline under the ruler: 2.7 % tick on the full 1,024 px scale (28 px vermilion), caption 'true scale'.

## 8. Shell (every screen)

Sidebar x 0-208 (kept from v1) and header y 0-82. Sidebar: wordmark with a 20 px seal (y 12-64, wraps to 2 lines); 8 items 40 px tall at y 88 + 48 i (Home, Plan, Masteries, Achievements, Stats, Benchmarks, Log, Settings), each with a 30 px rounded-square seal tile (active = filled vermilion with paper glyph; others = ink outline glyph on raised paper) and a 15 px label. Sidebar footer (graft from Hour Isle): a 176x76 'Practice Lv 22' card, brush bar 18.4 %, '492 h 17 min all time'.

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Sidebar | 0 | 0 | 208 | 800 | Wordmark, 8 nav items, footer card at (16,704,176,76) |
| Header | 208 | 0 | 1072 | 82 | Items below |
| ~Node picker chip | 224 | 13 | 316 | 56 | Branch glyph + 'AI > Math > Math: Review > Exercise 3' |
| ~Mode switch | 552 | 21 | 88 | 40 | Two-icon segment: stopwatch (active) / hourglass |
| ~Elapsed | 652 | 21 | 88 | 40 | '00:00' Newsreader 28 |
| ~Start practice | 752 | 13 | 178 | 56 | 56 px round vermilion seal (stamper glyph) + 'Start practice' label; on every screen |
| ~Pause, Stop | 940 | 21 | 88 | 40 | Two 40 px outlined circles |
| ~Streak chip | 1044 | 21 | 118 | 40 | Lantern 24 px + '7' (Newsreader 24) + 'best 24' (12 px) |
| ~Rest cups | 1170 | 21 | 76 | 40 | 3 tea cups, 1 full |
| ~Steam dot | 1252 | 37 | 8 | 8 | 8 px dot |

## 9. Home (1280x800, no scroll). Main column x 232-1256

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| R1 plate card | 232 | 100 | 1024 | 344 | Raised paper card, three zones |
| ~R1a left zone | 232 | 100 | 260 | 344 | Emblem y 108-216, enso y 222-352, caption y 356-390, stones y 398-436 |
| ~R1b centre zone | 492 | 100 | 470 | 344 | Plate 365x332 at (545,106); overlays below |
| ~R1c Zoom Ladder | 962 | 100 | 294 | 344 | Title y 108-128, four rows of 76 px from y 136 |
| R2a Seal Rail | 232 | 452 | 720 | 124 | 12 seals, thresholds, hairline |
| R2b Masteries shelf | 964 | 452 | 292 | 124 | Two pots |
| R3 title row | 232 | 580 | 1024 | 24 | 'Today's plan' + '1 of 3 blocks done' + 'Add a block' button (104x24 at x 1152) |
| R3 plaque 1 | 232 | 606 | 330 | 94 | Done |
| R3 plaque 2 | 579 | 606 | 330 | 94 | In progress |
| R3 plaque 3 | 926 | 606 | 330 | 94 | Planned |
| R4a Continue | 232 | 708 | 380 | 70 | Continue chip |
| R4b Next medal | 622 | 708 | 634 | 70 | Next medal and Recently earned |

**R1a left zone.** Rank emblem: the Practitioner seal at 96 px (x 244-340, y 112-208); right of it 'Practitioner' (Newsreader 20), 'Rank 5 of 12' (12 px soft) and a 44 px jade Level medallion '16' with 'LV'. Enso ring 124 px with '45 / 30 min' (outer gold arc = +15 min bonus); caption 'Daily target met. Anything more is a bonus.'; three river stones (24 px, 1 lit) with 'Rest Tokens 1 of 3'.

**R1b plate overlays.** Title tag 'Artificial Intelligence' hanging top-left at x 553-723, y 112-138 (170x26, 13 px). Plaque 'Practitioner - Level 16 - 273.0 h of 10,000 h' at x 565-890, y 418-442 (12.5 px). Bough of 24 lanterns across the top of the gate: 7 lit gold, 17 faint ghosts to the best of 24 (12 px pitch); the bough is a button ('Streak 7 days, best 24').

**R1c Zoom Ladder 'Four ways to see 273 hours'** (each row: glyph, label, brush bar, numbers):
1. Enso glyph, 'Today 150 %', bar with jade to 100 % and vermilion tail, '45 of 30 min - +15 min bonus'.
2. Level medallion, 'Lv 16 to 17: 16 h', bar 51.5 %, '17 of 33 h - 51.5 %'.
3. Journeyman seal, 'Journeyman: 227 h', bar 9.2 %, '23 of 250 h - 9.2 %'.
4. Mini bonsai, 'Master: 2.7 %', bar 2.7 % (sliver), '273 of 10,000 h - 9,727 h to go'.
Tooltips add what one more hour gives: +3.0 % / +0.4 % / +0.01 %.

**R2 shelf entries** (buttons that switch mastery, 56 px pots): 'Guitar - Lv 14' / 'Apprentice - 43.2 h to Practitioner'; 'Japanese - Lv 3' / 'Explorer - archived' (grey pot).

**R3 plaques** (330x94, bamboo rail above at y 604-612, two cords per plaque): 08:00 'AI > Math > Math: Basics > Exercise 4' 30 min, red 'Done' seal, full ink bar; 14:00 'AI > Math > Math: Review > Exercise 3' ink filling 15 of 30 min, 'In progress', 'Start timer' button; 20:00 'Guitar > Technique > Technique: Drills > Exercise 1' blank plaque, 'Planned', 'Start timer'. Path wraps to 2 lines (13 px).

**R4.** Continue: label 'Continue', path 'AI > Math > Math: Review > Exercise 3', 56 px seal Start button. Next medal: 56 px Three Hundred Strong medal filling to 78 %, 'Next medal', 'Three Hundred Strong', '234 of 300 credited h - 66 h to go'; then 'Recently earned' with two 36 px pins One Full Week and Rain or Shine (vermilion 'new' tag) and '34 of 111' (Newsreader 20).

**Two-second read.** Where = big tree + the Practitioner emblem. How far = five stamped seals, the tree against its ghost, Zoom Ladder bars. Next = the half-inked 6th seal, '16 h' and '227 h'.

## 10. AI mastery page (Masteries active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Plate card | 232 | 100 | 1024 | 252 | Three zones |
| ~Bonsai zone | 232 | 100 | 280 | 252 | Plate at 250 px tall (275x250) with six hanging tags |
| ~Centre zone | 512 | 100 | 388 | 252 | Name, rank, Level, pace |
| ~Ledger zone | 900 | 100 | 356 | 252 | Ledger card |
| Road scroll | 232 | 364 | 1024 | 88 | See 7.5 |
| Tabs | 232 | 462 | 640 | 34 | Outline (active) / Graph / Mosaic |
| Outline list | 232 | 504 | 640 | 276 | Rows 38 px, 7 rows, list scrolls |
| Node panel | 888 | 462 | 368 | 318 | Form |

- **Hanging tags:** Math 51.8 h, Programming 41.8, Machine learning 58.6, Deep learning 47.3, Data 39.9, Research 33.6 (branch glyph + hours).
- **Centre zone** (budget 36 + 64 + 8 + 70 + 34 = 212 of 252): 'Artificial Intelligence' (Newsreader 30); rank row (64 px Practitioner seal, 'Practitioner', 'since 250 h'); 'Level 16' numeral 56 px with a brush bar '17 of 33 h - 16 h to Level 17'; pace line 'Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace' (13 px, 2 lines).
- **Ledger zone:** '273.0 h of 10,000 h (2.7 %)' (Newsreader 20); chips 'Rolled 273 h counts for rank' and 'Credited 234 h counts for Steam'; '273 h = 11.4 days nonstop = 6.8 forty-hour weeks' drawn as 7 washi week cards 40x52 (6 full + 1 at 83 %).
- **Outline rows** (branch glyph, name, 'Lv', brush micro bar to the next level, 'hours / target'): Artificial Intelligence Lv 16 273.0 / 10,000 h; Math Lv 7 51.8 / 1,000 h; Math: Basics Lv 4 19.4 / 200 h; Math: Drills Lv 3 9.0 / 200 h; Math: Projects Lv 3 10.1 / 200 h; Math: Review Lv 3 13.3 / 200 h; Programming Lv 6 41.8 / 1,000 h with a vermilion flag chip 'Next checkpoint 41.8 of 51.8 h by 4 Nov 2026, about 20 min a day'. Machine learning Lv 7 58.6 peeks in a faded 8th row.
- **Node panel** (inner 344x294, budget 48 + 48 + 28 + 44 + 32 + 36 + 5 gaps of 10 = 286): 'Mastery name'; 'Why (optional)'; 8 colour dots 28 px each with a glyph; 'Allocation' hatched brush strip '6,000 h planned, 4,000 h unplanned'; buttons 'Fill unplanned' and 'Distribute evenly' side by side (168x32); 'Plan' button.
- **Graph tab:** the same tree as an ink-brush diagram (stroke width = sqrt(hours), 14 px labels, level ring on every node). **Mosaic tab:** celadon tiles in growing-square order (16 x 16 block + 17 on the next layer, gold outline on the level square, one mark per branch: dot, bar, ring, cross, wave, diamond), caption '1 tile = 1 hour'.

## 11. Achievements page: the curio shelf (Achievements active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header band | 232 | 100 | 1024 | 96 | Counter, Recently earned, legend, List toggle |
| Shelf frame | 232 | 206 | 1024 | 574 | Cedar frame 8 px, interior x 240-1248, y 214-772 |
| ~Row 1 Hours | 240 | 214 | 1008 | 138 | Plate x 248-312, 12 compartments from x 322 at 77 px pitch |
| ~Row 2 Water | 240 | 356 | 1008 | 138 | Same grid |
| ~Row 3 Streak | 240 | 498 | 1008 | 118 | Plate, 13 slots at 66 px from x 322, 'Best 24' tag x 1186-1244 |
| ~Row 4 Specials | 240 | 620 | 1008 | 152 | Title strip 16 px, two sub-rows of 11 at 90 px pitch from x 253 |

- **Header band:** left a 88 px ring of 111 notches (34 inked vermilion) with '34' inside, then 'of 111 earned' (Newsreader 26) and the link 'How credit works, on the honest page'; centre (x 660-880) 'Recently earned' pins One Full Week and Rain or Shine with a vermilion 'new' tag; right (x 900-1256) the legend 'tier = metal + 1-4 rim rings' with four 24 px mini medals and a 'List' toggle 70x30 (sortable table with 'Sent to Steam' tags).
- **Row 1 'Hours on a single mastery 5 of 12'** (brass plate: stopwatch glyph, 'Hours', '5 of 12'; medals 62 px, names 11 px in 2 lines, threshold or date line): The First Hour (T1 bronze, 'Earned 4/3/2025*'), Warming Up (T2 silver, '4/9/2025*'), Getting Serious (T2 silver, '6/2/2025*'), The First Percent (T3 gold, '9/14/2025*'), Rain or Shine (T3 gold, 'Earned 10/5/2026', tiny Steam dot); compartment 6 Three Hundred Strong as a pale medal filling from the bottom to 78 % ('234 of 300 credited h'); six engraved niches Half a Thousand 500 h, Four Digits 1,000, Quarter-Master 2,500, Halfway Up the Mountain 5,000, The Last Stretch 7,500, I Wanna Be A Master 10,000.
- **Row 2 'Total hours 6 of 12'** (hourglass or droplets glyph): A Drop in the Ocean, Drop by Drop, Little by Little (all T1 bronze); A Small Stream, Steady Flow, Rising Water (T2 silver); A Strong Current 500 h next with a dashed ring; niches Deep Water, Open Water, 'All Rivers, One Sea', Riding the Tide, The Whole Ocean.
- **Row 3 'Streak 12 of 65'** (44-48 px medals, names 11 px): First Spark, Back to Back, Three in a Row, 4-Day Chain, High Five, 6-Day Chain (T1), One Full Week (T2, 'new'), 8-Day Chain, 9-Day Chain (T1), Double Digits (T2), 15-Day Chain, 20-Day Chain (T1); gold brass tag 'Best 24'; the next rung 25 days as a niche; link 'Show all 65 rungs'.
- **Row 4 'Days and specials 11 of 22'** (40 px medals, names 11 px in 2 lines): sub-row 1 earned 11: Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Your Own Yardstick, Benchmark Beaten, A Solid Hour, Deep Dive. Sub-row 2: niches Every Hour Accounted For, Milestone Maker, Rest Is Part of the Plan, A Month of Practice, A Hundred Practice Days, A Year of Practice; five sealed boxes '???'.

## 12. Progress features

- Bonsai pad unit chart with a gold ghost: 1 pad = 10 h, 24 pads + 6 buds = 273.0 h; Table toggle lists pads and bud hours per branch.
- Seal Rail: 12 seals, 5 stamped, the 6th inked 9.2 % (23 of 250 h, 227 h to go), thresholds under every seal, a true-scale 2.7 % hairline.
- Zoom Ladder: four brush bars for the same 273 h (Today 150 %, Level 51.5 %, Rank 9.2 %, Master 2.7 %).
- Level brush bar: Lv 16, 17 of 33 h, 16 h to Lv 17; formula in the tooltip.
- Road scroll: 12 pavilions equally spaced, traveller at 4.092 of 11, real-hours ruler.
- Outline micro bars: Math Lv 7 18.7 %, Programming Lv 6 44.6 %, Machine learning Lv 7 64.0 %, Deep learning Lv 6 86.9 %, Data Lv 6 30.0 %, Research Lv 5 78.2 %.
- Growing-square Mosaic in celadon tiles (16 x 16 + 17).
- Curio shelf counters 5/12, 6/12, 12/65, 11/22, the 34 of 111 notch ring, next medal filling to 78 %.
- Equivalents: 273 h = 11.4 days nonstop = 6.8 forty-hour weeks as 7 washi week cards.
- Sidebar Practice Lv 22 card (all-time 492 h 17 min, 18.4 % to Lv 23).

## 13. Feel-strong mechanics

- A 332 px bonsai beside its gold ghost: you see what you grew and what you are growing into, and 24 pads you can count.
- A 96 px vermilion Practitioner seal and five pressed seals with seven dotted ones ahead: ranks read as gates passed.
- A cedar shelf of 34 earned medals with brass plates and Steam dots; One Full Week and Rain or Shine wear a 'new' tag.
- Results (after practice only): the practised pad swells by the area of the minutes added, the Level bar moves 51.5 % to 53.8 % for 45 min, a lantern lights, and a rank-up presses a new seal.
- Practice-only cosmetics: pot glazes at ranks 3, 5, 8, 11; lantern ink at streaks 100 and 1,000.

## 14. Motion and Reduce Motion

No ambient animation by default. Optional leaf sway: two pads rotate +-1.5 degrees over 8 s (transform only), paused on visibilitychange and removed under prefers-reduced-motion. One-shot and only after practice: a seal is pressed (scale 1.15 to 1 over 300 ms with an ink bloom) on rank-up and a medal sheen sweeps once; Reduce Motion shows the final frame. Idle CPU near zero (static SVG).

## 15. Accessibility

Table button on the bonsai (pads and buds per branch), seal rail (rank, hours, status), Zoom Ladder and Mosaic. Tier by rim rings (1-4) and rays, not colour; seals stamped vs dashed (fill + outline); branches by glyph + mark pattern. Every picture is a real button or has aria text. Text on paper 5.3:1 or better (small red #B33A25, jade text #276B5B, gold text #7F620D); focus ring 2 px ink + 2 px paper; no flashes; UI scale 80-200 %: the plate collapses to two zones and the bonsai keeps a 190 px minimum.

## 16. i18n

zh seals carry the 4-character idiom (2 x 2); en shows the sigil with the name on a plate. All labels are HTML that wraps to 2 lines so English +30 % fits; hanging tags, plaques and shelf names grow in height; Noto Serif SC 700 for zh headings; dates and numbers through Intl.

## 17. Cost and risks

- **Cost S (about 2-3 weeks).** Add BonsaiPlate (reuse `bonsai.ts` layout at 250-332 px, add gold ghost and tags), SealRail (reuse `sigil.ts` in a square hanko frame), BrushBar and EnsoRing (extend ProgressBar and Ring), ZoomLadder, CurioShelf (reuse `medal.ts`), lantern from `flame.ts`, growing-square order in `mosaic.ts`. Layout, routing, `tokens.css` and every function stay. Icons bundled as an `icons.ts` map plus the CC BY credit line.
- **Risks.** Least game-like of the six: if the plate shrinks it is a nicer tool again, so the bonsai stays 250-332 px and Plan, Stats, Benchmarks and Log each get a smaller plate with the same picture language. Ink-wash backgrounds stay under opaque paper panels to hold AA. The moon gate needs a responsive crop at 960 px. Seals hold only 2-4 zh characters; English names go on plates. Home is dense: lanterns appear only in the bough and the header chip.

## 18. Kept from v1, graftable

- **Kept:** layout (208 px sidebar, 82 px header, card column), `tokens.css` light and dark palettes, Inter / Noto Sans SC UI text, the bonsai generator and its rules, the 12 sigils, medals, flame (as lantern), HourMosaic data, Outline, node panel and Graph logic.
- **Graftable:** the Moon Gate Bonsai Plate with the gold ghost tree, the Seal Rail and the Zoom Ladder can sit on any direction's Home; the Curio shelf is the template for any 12-slot ladder; the whole direction can ship as the 'Classic' skin next to a bold one.
