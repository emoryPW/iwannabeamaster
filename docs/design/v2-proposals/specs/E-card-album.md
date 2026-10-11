# E - Card Album / 卡册

Build three static 1280x800 mockups (`home.html`, `mastery.html`, `achievements.html`) from this file plus `BRIEF.md`. Where this file and BRIEF differ, this file wins (see section 1).

**Pitch (EN).** Achievements become 111 collectible cards sitting in a binder as silhouettes from day one and turning to metal as you earn them; every mastery is a hero card with Lv 16 and six stat gems, the ranks are a fan of 12 cards, and today's plan is a hand of three. Deterministic: no packs, no random draws, nothing for sale.

**Pitch (ZH).** 把成就变成可收集的卡牌：111 张卡片从第一天起就以剪影的形式摆在卡册里，练到哪一档，哪一张就翻面点亮；每个目标是一张带六颗属性宝石的英雄卡，十二个段位是一排渐渐翻开的卡牌，今天的计划是手里的三张牌。没有抽卡、没有随机，一切都由小时和天数决定。适合收集控和成就猎人。

## 1. Data rules (read first; they correct BRIEF where it differs)

- **Names** come from `src/shared/achievementData.ts`. Specials (BRIEF section 4 is outdated): Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Every Hour Accounted For, Your Own Yardstick, Benchmark Beaten, Milestone Maker, A Solid Hour, Deep Dive, Rest Is Part of the Plan, plus five hidden ones shown as "???". The 5,000 h water rung is "All Rivers, One Sea". Streak days 4, 6, 8, 9, 15 and 20 are "4-Day Chain", "6-Day Chain" ... (zh 连续 N 天).
- **Tiers (this decides every card frame).** Hours ladder: T1 (1 h), T2 (10, 50 h), T3 (100 to 7,500 h), T4 (10,000 h). Water ladder = hours tier minus 1, minimum 1: T1 (1, 10, 50 h), T2 (100 to 7,500 h), T3 (10,000 h), so the six earned water cards are three bronze (T1) and three silver (T2) and none is gold. Streak: First Spark, Back to Back, Three in a Row, High Five and the N-Day Chains are T1; One Full Week and Double Digits are T2. Specials: Just as Planned, Sub-goal Cleared, Every Hour Accounted For, Milestone Maker, A Month of Practice are T2; A Hundred Practice Days and A Year of Practice are T3; every other special is T1.
- **Earned (34 of 111).** Hours 5 of 12 (1, 10, 50, 100, 200 h); water 6 of 12 (1 to 300 h); streak 12 of 65 (days 1-10, 15, 20; best 24); days, plan and specials 11 of 22 (the 11 listed in section 11). Dates: Rain or Shine and One Full Week read "Earned 10/5/2026" (what the app shows); The First Hour 4/3/2025*, Warming Up 4/9/2025*, Getting Serious 6/2/2025*, The First Percent 9/14/2025* are mockup dates (keep the asterisk in notes.md). No other card shows a date.
- **Pace.** "Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace" is this mastery's own 30-day average (about 24 min a day); the 53 min tile on Stats counts all masteries. Print the sentence, never the rate.
- **Levels.** Level = floor(sqrt(hours)); level L spans 2L + 1 h. AI Lv 16 = 256 h to 289 h (17 of 33 h, 51.5 %, 16 h to Lv 17). Guitar Lv 14 (Lv 15 at 225 h), Japanese Lv 3. Branch levels Math 7, Programming 6, Machine learning 7, Deep learning 6, Data 6, Research 5 (skill total 37); progress to the next level 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 % (rounded 19, 45, 64, 87, 30, 78 on gems). Practice Level (all time 492 h 17 min) = Lv 22, 18.4 % to Lv 23 (36.7 h away).
- **Words.** No banned word of BRIEF 6.1 appears anywhere. The third demo benchmark is titled "Earlier target" with "Past target date. Pick a new one whenever you like."

## 2. Metaphor and number rules

A collection, not a counter. Deterministic: no packs, no random draws, nothing for sale, no rarity percentages.

- **Mastery = a hero card** (frame metal by rank band: ranks 0-2 bronze, 3-5 silver, 6-8 gold, 9-11 prismatic; AI rank 4 = silver) with Lv 16, six stat gems (the six branches, each filling to its own next level) and the next rank as a half-revealed ghost.
- **Achievements = 111 cards** in a binder: every card is on the page from day one as a silhouette with its exact requirement and fills with metal when practice earns it.
- **Ranks = a fan of 12 rank cards** (0-4 face up, 5 half revealed at 9.2 %, 6-11 backs with their hours printed), numbered I-XII (Newcomer I, Practitioner V, Master XII). **Level** = floor(sqrt(hours)).
- **Streak = a streak card** with 7 gems and 17 ghost sockets (best 24). **Rest Tokens = 3 sockets** (1 filled). **Plan blocks = today's hand of three cards** (done, in progress, planned). **Benchmarks = ribbon bookmarks** with a date. **Sub-goals = the deck:** branch cards fan out into their child cards. Completing a set unlocks a cosmetic card back only.

## 3. Rank presentation

A fan of 12 rank cards on an arc: Roman numerals I-XII, the existing sigil, rank name and hours (Newcomer I 0 h, Explorer II 10, Learner III 50, Apprentice IV 100, Practitioner V 250, Journeyman VI 500, Adept VII 1,000, Specialist VIII 2,500, Expert IX 5,000, Virtuoso X 7,500, Luminary XI 9,000, Master XII 10,000). Cards I-V face up; card VI half-revealed (art uncovered from the bottom by 9.2 %, '227 h to go'); cards VII-XII are backs with their hour threshold in gold and the metal still to come on the rim. Frame metal by band (bronze I-III, silver IV-VI, gold VII-IX, prismatic X-XII) with 0-3 corner flourishes so the band is never colour only. The AI hero card carries the Practitioner sigil at 128 px in a silver frame and the type line 'Mastery - Practitioner - rank V of XII'. zh: the card shows the idiom (初出茅庐 ... 大师) under the sigil.

## 4. Palette

| Name | Hex | Use and contrast |
|---|---|---|
| Felt | #0D3B36 | Table, to #082A27 with a weave; text #F6F0E0 10.9:1, muted #A9C7BE 6.8:1 |
| Card stock | #F4ECDA | Card faces and the active binder tab; ink #1B1530 14.9:1, red text #9B2230 6.7:1, teal text #0F6B5E 5.4:1 |
| Navy chrome | #17223B | Title bars and card backs; gold #F2C14E 9.4:1, cream 13.9:1 |
| Gold | #F2C14E | Start button (ink #1B1530 10.5:1), gold frames (7.4:1 on felt) |
| Bronze | #D99A63 | Bronze frames on felt (5.2:1); the darker #CD8B4F fails text at 4.4:1 |
| Silver | #C3CCD8 | Silver frames (7.6:1 on felt) |
| Platinum | #BDEBFF | Platinum and T4 accents (9.7:1 on felt) |
| Prismatic | #8FA0FF | T4 and rank X-XII frame: conic #FF8FB1 / #F2C14E / #7CE0C3 / #8FA0FF (5.1:1 on felt) |
| Leather | #3A1D1D | Binder cover with brass #C9A14A corners; cream on leather 13.4:1; brass lattice on navy 6.5:1 |
| Felt line | #5E9A8C | Silhouette outlines and dividers (3.8:1 on felt) |
| Silhouette fill | #0B2E2A | Locked card face; requirement text #A9C7BE on it 8.1:1 |
| Mint | #7CE0C3 | Steam gem dot and set-complete glow (7.8:1 on felt) |

## 5. Fonts

Cinzel 700 (card titles and rank names), Alegreya Sans 500/700 (descriptions), Teko 600 (numerals and stats), Noto Serif SC 700 (zh titles) + Noto Sans SC 400/500 (zh body).
Google Fonts query: `Cinzel:wght@600;700`, `Alegreya+Sans:wght@400;500;700`, `Teko:wght@500;600`, `Noto+Serif+SC:wght@600;700`, `Noto+Sans+SC:wght@400;500`.

## 6. Icons

All under `/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/` (CC BY 3.0; list every icon in notes.md).

| Use | Full path |
|---|---|
| Binder tab Home | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/house.svg |
| Binder tab Plan | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/calendar.svg |
| Binder tab Masteries | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/faithtoken/card-draw.svg |
| Binder tab Achievements | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/trophy.svg |
| Binder tab Stats | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/chart.svg |
| Binder tab Benchmarks | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/flag-objective.svg |
| Binder tab Log | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/scroll-unfurled.svg |
| Binder tab Settings | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/cog.svg |
| Card art: hours, Start practice, mode | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/stopwatch.svg |
| Card art: total hours, mode | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/hourglass.svg |
| Card art: streak, streak chip | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/carl-olsen/flame.svg |
| Card art: practice days | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/sun-radiations.svg |
| Card art: specials | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/key.svg |
| Card art: hidden | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/padlock.svg |
| Chrome: laurels trophy | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/laurels-trophy.svg |
| Chrome: trophy cup | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/trophy-cup.svg |
| Chrome: medal | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/medal.svg |
| Chrome: ribbon medal | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/ribbon-medal.svg |
| Chrome: star medal | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/star-medal.svg |
| Chrome: winged emblem | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/winged-emblem.svg |
| Rest sockets | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/gems.svg |
| Chrome: diamond | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/diamond-hard.svg |
| Chrome: crown | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/crown.svg |
| Chrome: laurels | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/laurels.svg |
| Chrome: podium | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/podium.svg |
| Chrome: banner | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/knight-banner.svg |
| Chrome: eagle | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/eagle-emblem.svg |
| Set reward | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/skoll/open-treasure-chest.svg |
| Hand | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/quoting/card-play.svg |
| Deck | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/faithtoken/card-pick.svg |
| Card back mark | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/aussiesim/card-ace-spades.svg |
| Gem: Math | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/abacus.svg |
| Gem: Programming | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/cpu.svg |
| Gem: Machine learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lorc/brain.svg |
| Gem: Deep learning | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/mesh-network.svg |
| Gem: Data | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/delapouite/database.svg |
| Gem: Research | /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/lord-berandas/microscope.svg |

Procedural (code): the 12 rank sigils (`sigil.ts`), frames, flourishes, foil, felt, leather.

## 7. Signature pictures (drawing steps)

**7.1 The Hero Card** (SVG viewBox 340x476; Home shows it at 300x420, scale 0.882, so author every text at 12.5 units or more: it then prints at 11 px or more).
1. Frame: rounded rect rx22 with a metal gradient at 135 degrees (silver #F2F6FA / #B9C4D0 / #6F7C8C for bands 3-5; bronze #E0A06A / #B87333 / #6E4020 for 0-2; gold #FFE08A / #E7B23C / #9A6A12 for 6-8; prismatic conic #FF8FB1 / #F2C14E / #7CE0C3 / #8FA0FF for 9-11); inner rim inset 8, stroke #17223B 2 px; corner flourishes = band index 0-3 (0 none, 1 four corner studs, 2 studs + quarter arcs, 3 studs + arcs + diamonds). Face: inset 14, rx12, #F4ECDA with 4 % paper grain.
2. Title bar x 24-316, y 22-68 #17223B: 'Artificial Intelligence' in Cinzel 700, auto-shrunk with textLength to fit 232 px (17 px two-line fallback), colour #F6F0E0. Lv gem top-right: hexagon r24 gold #F2C14E centred (298,45) with '16' in Teko 600 28 px ink.
3. Art window x 24-316, y 72-300 (292x228): fill #17223B with 24 alternating wedge rays (#26335A / #1C2748) around (170,186); the rank sigil enlarged to 128 px in gold and paper (`sigil.ts`); six hexagon gems (r20) on a 92 px orbit at -90, -30, 30, 90, 150, 210 degrees (Math, Programming, Machine learning, Deep learning, Data, Research), so every gem sits inside the window; each gem has its 16 px branch icon and a fill rising from the bottom to the progress to that branch's next level (19, 45, 64, 87, 30, 78 %), outline pattern per branch (plain, dotted, dashed, double, notched, starred).
4. Type line y 306-326 'Mastery - Practitioner - rank V of XII' (Alegreya Sans 14); rules box y 332-392 'Next: Journeyman at 500 h. 227 h to go.' and 'Lv 17 in 16 h' (14); stat row y 400-440 Hours 273 | Streak 7 | Best 24 (Teko 600 28, labels 12.5); footer y 446-466 'Credited 234 h - Rolled 273 h' (12.5).
5. Foil: a 115 degree linear-gradient sheen (white .35) over the card whose background-position follows pointer or focus through CSS variables; at rest a static sheen at 20 % opacity; no idle animation; none on locked cards.

**7.2 Rank fan** (mastery page; 12 mini cards 88x123 rotated about their centres). Formula: t = -1 + 2 i / 11; x = 587 + 500 t; y = base - cos(1.2 t) x 40 + |t| x 30; rotation = 14 degrees x t. Use this table (centre x, centre y, rotation; card IV Practitioner is raised 14 px):

| i | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| x | 87 | 178 | 269 | 360 | 451 | 542 | 633 | 723 | 814 | 905 | 996 | 1087 |
| y | 720 | 707 | 694 | 684 | 661 | 667 | 667 | 675 | 684 | 694 | 707 | 720 |
| rot | -14 | -11.5 | -8.9 | -6.4 | -3.8 | -1.3 | 1.3 | 3.8 | 6.4 | 8.9 | 11.5 | 14 |

The fan fills x 29-1145 and y 596-790. Cards I-V face up; card VI a ghost at 45 % opacity with the art revealed from the bottom by 9.2 % (clip-path); cards VII-XII backs (#17223B with a 40 px #C9A14A diamond lattice, hours in gold, future metal on the rim).

**7.3 Felt table and binder.** Table = linear-gradient #0D3B36 to #082A27 + an 8 px feTurbulence weave at 6 % + a 40 % vignette; binder cover = #3A1D1D leather (feTurbulence baseFrequency .04, 3 octaves, diffuse lighting) with brass #C9A14A corner plates and a stitched edge (dasharray 6 4); pockets = rounded rects with a 1 px inner shadow; silhouette cards = the card face in #0B2E2A with a dashed #5E9A8C outline, the requirement in #A9C7BE and the icon at 25 % opacity (no foil, no glow), plus the future tier as 1-3 dim pips.

**7.4 Achievement cards** 112x157: tier frame (T1 bronze, T2 silver, T3 gold, T4 prismatic) + flourish count 0-3, art window with the ladder icon, name (Cinzel 700 11 px, 2 lines), requirement (Alegreya Sans 11 px, 3 lines of about 20 characters), a mint gem at the foot when sent to Steam.

**7.5 Streak card:** 24 sockets in 3 rows of 8 (30 px gems, 34 px pitch); 7 lit gems (flame icon, #F2C14E glow), 17 hollow ghost sockets (#5E9A8C) to the best of 24.

## 8. Shell (every screen)

Right-edge binder tabs: 8 tabs 104 px wide (x 1176-1280), 56 px tall at 62 px pitch from y 120 (Home 120-176 ... Settings 554-610), protruding from a leather spine strip (x 1160-1176); each tab has a 24 px icon and a 12 px label (Home, Plan, Masteries, Achievements, Stats, Benchmarks, Log, Settings); the active tab is card stock #F4ECDA and shifted 12 px left.

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Top bar | 24 | 12 | 1136 | 60 | Items below |
| ~Node chip | 24 | 18 | 280 | 48 | 'AI > Math > Math: Review > Exercise 3' |
| ~Mode switch | 312 | 22 | 88 | 40 | Stopwatch / hourglass |
| ~Elapsed | 408 | 22 | 72 | 40 | '00:00' Teko 600 30 px |
| ~Start practice | 488 | 16 | 220 | 48 | Gold button (#F2C14E, ink text, stopwatch icon); on every screen |
| ~Pause, Stop | 716 | 22 | 96 | 40 | Two 40 px buttons |
| ~Streak chip | 828 | 22 | 132 | 40 | Flame icon + '7' + 'best 24' |
| ~Rest sockets | 970 | 24 | 80 | 36 | 3 gem sockets (22 px), 1 filled; tooltip 'Rest Tokens 1 of 3' |
| ~Practice Lv bubble | 1062 | 14 | 56 | 56 | 'Lv 22' with a gold ring per 10 levels |
| ~Steam gem dot | 1132 | 38 | 8 | 8 | 8 px mint dot |
| Spine | 1160 | 0 | 16 | 800 | Leather strip |
| Tab column | 1176 | 120 | 104 | 490 | 8 tabs |

## 9. Home (felt table)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Guitar card | 24 | 96 | 150 | 210 | Small card |
| Japanese card | 24 | 318 | 150 | 210 | Small card |
| Hero card | 210 | 92 | 300 | 420 | Rotated -2 degrees |
| ~Ghost card | 544 | 120 | 240 | 336 | 55 % opacity, rotated +3 degrees, behind the hero |
| Streak card | 800 | 96 | 350 | 190 | 24 sockets |
| Rest sockets card | 800 | 296 | 350 | 56 | 3 sockets |
| Day ring card | 800 | 362 | 350 | 150 | Ring and caption |
| Goal tags | 210 | 526 | 940 | 30 | Three tags and a strip |
| Today's hand | 210 | 566 | 560 | 210 | Three cards 150x210, fanned +-5 degrees |
| Continue and recently earned | 800 | 566 | 350 | 210 | Chip and two small cards |

- **Small cards:** Guitar (silver band, Lv 14, 206.8 h, '43.2 h to Practitioner'); Japanese (bronze band, Lv 3, 12.5 h, face-down with an 'Archived' band).
- **Hero card:** silver frame, Practitioner sigil at 128 px in a conic burst, six hexagon gems (Math 19 %, Programming 45 %, Machine learning 64 %, Deep learning 87 %, Data 30 %, Research 78 %), title 'Artificial Intelligence', Lv gem 16, type line 'Mastery - Practitioner - rank V of XII', rules 'Next: Journeyman at 500 h. 227 h to go.', stats Hours 273 / Streak 7 / Best 24, footer 'Credited 234 h - Rolled 273 h'.
- **Ghost card:** Journeyman VI '227 h to go'.
- **Right column:** streak card (7 lit gems, 17 ghost sockets, 'Best 24'); 'Rest Tokens 1 of 3' with three sockets (1 filled); day ring '45 / 30 min' (closed ring + gold second lap = 150 %, 'Daily target met. Anything more is a bonus.').
- **Goal tags (13 px, one line):** 'Lv 17 in 16 h', 'Journeyman 227 h', 'Three Hundred Strong 66 h', plus a thin strip 'Master 9,727 h - 273 of 10,000 h = 2.7 % true scale'.
- **Today's hand:** 08:00 'Math: Basics, Exercise 4' stamped DONE; 14:00 'Math: Review, Exercise 3' ring 15 of 30 min with 'Start timer'; 20:00 'Technique: Drills, Exercise 1' (Guitar) planned and dim with 'Start timer' (full paths 'AI > Math > Math: Basics > Exercise 4' etc. in tooltips).
- **Continue chip** 'AI > Math > Math: Review > Exercise 3'; 'Recently earned' two small cards One Full Week and Rain or Shine with a 'new' ribbon and '34 of 111'.
- **Two-second read.** Where = the hero card, Lv 16, silver frame. How far = the fan and the half-revealed ghost card. Next = 'Journeyman 227 h', 'Lv 17 in 16 h'.

## 10. AI mastery page (Masteries tab active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Hero card | 24 | 84 | 340 | 476 | Full size, with a flip button (back = table of six branches: hours, level, %) |
| True-scale strip | 24 | 566 | 340 | 24 | Hairline 340 px = 10,000 h with a 9 px tick, '273 of 10,000 h (2.7 %)' |
| Tabs | 390 | 84 | 760 | 38 | Outline (active) / Graph / Mosaic with small card icons |
| Deck row | 390 | 130 | 744 | 157 | Six branch cards 112x157 at 124 px pitch |
| Child row | 390 | 298 | 484 | 157 | Four child cards under Math |
| Ledger chips | 390 | 466 | 484 | 94 | 2 x 2 chips, 238x44 |
| Card editor | 880 | 298 | 270 | 262 | Form |
| Rank fan | 24 | 596 | 1126 | 194 | See 7.2 |

- **Deck:** Math Lv 7 51.8 h (selected, lifted 14 px), Programming Lv 6 41.8 h (carries a ribbon bookmark 'by 4 Nov 2026'; tooltip 'Next checkpoint 41.8 of 51.8 h, about 20 min a day'), Machine learning Lv 7 58.6 h, Deep learning Lv 6 47.3 h, Data Lv 6 39.9 h, Research Lv 5 33.6 h, each with its gem fill.
- **Children under Math:** Math: Basics Lv 4 19.4 h, Math: Drills Lv 3 9.0 h, Math: Projects Lv 3 10.1 h, Math: Review Lv 3 13.3 h.
- **Ledger chips:** 'Rolled 273 h counts for rank'; 'Credited 234 h counts for Steam'; '273 h = 11.4 days nonstop = 6.8 forty-hour weeks'; 'Journeyman in about 18 months, around 19 Apr 2028 at your 30-day pace'.
- **Card editor** (budget 42 + 36 + 40 + 62 + 30 + 4 gaps of 6 = 234 of 246): 'Mastery name' and 'Why (optional)' side by side (124 px inputs); 8 colour chips with shapes in one row; 'Allocation' hatched bar '6,000 h planned, 4,000 h unplanned'; 'Fill unplanned' and 'Distribute evenly' stacked; 'Plan'.
- **Rank fan:** Newcomer I 0 h, Explorer II 10, Learner III 50, Apprentice IV 100, Practitioner V 250 (face up, raised), Journeyman VI 500 (half revealed 9.2 %, '227 h to go'), Adept VII 1,000, Specialist VIII 2,500, Expert IX 5,000, Virtuoso X 7,500, Luminary XI 9,000, Master XII 10,000.
- **Graph tab:** cards as nodes joined by red string. **Mosaic tab:** a 100 x 100 sheet of stickers with 273 stuck (16 x 16 + 17) and a pattern per branch.

## 11. Achievements page: the Binder (Achievements tab active)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Binder cover | 24 | 84 | 1126 | 706 | Leather cover, brass corners |
| ~Ribbon and counter | 40 | 92 | 600 | 40 | Ribbon bookmark '34 of 111 cards' (30.6 %) + link |
| ~Left page | 44 | 140 | 520 | 510 | Hours set, 4 x 3 cards of 112x157, 14 px gaps |
| ~Right page | 590 | 140 | 520 | 510 | Total hours (water) set, 4 x 3 |
| ~Set tabs | 44 | 658 | 1066 | 36 | Hours 5/12 (active), Water 6/12, Flame 12/65, Days and specials 11/22 |
| ~Reward and recently earned | 44 | 702 | 1066 | 80 | Set reward preview + Recently earned |

- **Ribbon and counter:** '34 of 111 cards'; link 'How credit works, on the honest page'; 'Show as list' toggle (sortable list with 'Sent to Steam' badges).
- **Left page (Hours):** row 1 The First Hour (bronze T1, 'Earned 4/3/2025*'), Warming Up (silver T2, '4/9/2025*'), Getting Serious (silver T2, '6/2/2025*'), The First Percent (gold T3, '9/14/2025*'); row 2 Rain or Shine (gold T3, 'Earned 10/5/2026'), Three Hundred Strong half-slid with a ring '234 of 300 credited h - 78 % - 66 h to go', then silhouettes Half a Thousand 500 h, Four Digits 1,000 h; row 3 silhouettes Quarter-Master 2,500 h, Halfway Up the Mountain 5,000 h, The Last Stretch 7,500 h, I Wanna Be A Master 10,000 h. Earned cards have stopwatch art, name, requirement ('Practice 200 hours on a single mastery') and a Steam gem.
- **Right page (Water):** row 1 A Drop in the Ocean, Drop by Drop, Little by Little (all bronze T1), A Small Stream (silver T2); row 2 Steady Flow, Rising Water (silver T2) with hourglass art, then silhouettes A Strong Current 500 h (next), Deep Water 1,000 h; row 3 silhouettes Open Water 2,500 h, 'All Rivers, One Sea' 5,000 h, Riding the Tide 7,500 h, The Whole Ocean 10,000 h. No water card is gold.
- **Other set pages (tabs):** Flame page: 12 face-up cards for days 1-10, 15, 20 (First Spark, Back to Back, Three in a Row, 4-Day Chain, High Five, 6-Day Chain, One Full Week (T2, 'new'), 8-Day Chain, 9-Day Chain, Double Digits (T2), 15-Day Chain, 20-Day Chain), 'Best 24'. Days and specials page: 11 earned (Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Your Own Yardstick, Benchmark Beaten, A Solid Hour, Deep Dive), silhouettes for Every Hour Accounted For, Milestone Maker, Rest Is Part of the Plan, A Month of Practice, A Hundred Practice Days, A Year of Practice, and five card backs '???'.
- **Reward and recently earned:** 'Set reward preview: complete the Hours set to unlock the card back Summit' with the open-treasure-chest icon; 'Recently earned' One Full Week and Rain or Shine with a 'new' ribbon.

## 12. Progress features

- Hero card gems: six per-branch fills to the next level (19, 45, 64, 87, 30, 78 %) and a Lv 16 gem; next rank as a half-revealed ghost card (9.2 %, 227 h to go).
- Rank fan: 12 cards, 5 face up, the 6th half revealed, 6 backs with their hours; a true-scale strip 273 of 10,000 h (2.7 %).
- Collection ring and set bars: 34 of 111 (30.6 %); Hours 5/12 (41.7 %), Water 6/12 (50 %), Flame 12/65 (18.5 %), Days and specials 11/22 (50 %).
- Next-card pull-out: Three Hundred Strong half-slid with a ring 234 of 300 credited h (78 %, 66 h to go).
- Today's hand: three cards (Done stamp, 15 of 30 min ring, planned) and a day ring 45 of 30 min with a gold second lap.
- Practice Level bubble: floor(sqrt(492.3)) = Lv 22, 18.4 % to Lv 23 (36.7 h away), a gold ring per 10 levels.
- Streak card: 7 gems + 17 ghost sockets (best 24); the 371-day calendar as a sheet of stickers with a table.
- Pace cards (what-ifs): 1, 2, 3, 4 and 6 h a day = 26.6, 13.3, 8.9, 6.7, 4.4 years, labelled 'explore a pace'.

## 13. Feel-strong mechanics

- Foil, metal and ornament: 34 shiny cards with dated deeds; prismatic reserved for T4 and the Master rank.
- All 111 cards are visible from day one as silhouettes with exact requirements, so the collection feels finite and winnable.
- Showcase: pick three cards for a profile banner and export the hero card as a PNG (local file only; nothing is posted for you).
- Set complete = a cosmetic card back unlocked (Hours set = Summit).
- Results (after practice): the earned card slides out of the binder with its date; no randomness at all.

## 14. Motion and Reduce Motion

No idle animation. Foil and tilt happen only on pointer or keyboard focus (CSS variables from pointermove); card slide-in only on Results after practice and static under Reduce Motion; hover foil never repeats more than 3 flashes a second.

## 15. Accessibility

Cards are buttons with full text alternatives; tier carried by frame metal + flourish count (0-3) + a text label, not colour; locked cards state their requirement in text; Table / list toggle for the binder, rank fan and hero gems; keyboard: arrow keys move across the grid, Enter flips, Esc closes; 11 px minimum on cards at 100 % and cards scale to 200 %; text 4.5:1 or better (bronze text uses #D99A63); no flashes.

## 16. i18n

Card titles are Cinzel with auto-shrink (SVG textLength or clamp) to 2 lines; zh titles in Noto Serif SC 700 wrap to 2 lines of 4-8 characters; descriptions about 70 characters with the full text in the side panel; tabs wrap; Teko numerals stay Latin.

## 17. Cost and risks

- **Cost M (about 4 weeks).** One Card component (SVG + CSS) with frame metals, flourishes and gems; BinderPage grid; RankFan; hand layout; foil through CSS variables. Reuses `sigil.ts` as card art, `medal.ts` glyph families and tiers as card art and frames, flame levels for the streak gems, `mosaic.ts` for the sticker sheet. No scenery to draw.
- **Risks.** Cards can read as gacha: never show packs, rarity percentages, shine on locked cards or the word 'trading' (Steam Trading Cards); dense text at card size, so descriptions stay near 70 characters; the hero art depends on frame craft because it enlarges the existing sigil; 111 silhouettes need the keyboard grid pattern and the list fallback.

## 18. Kept from v1, graftable

- **Kept:** the sigil as card art, medal glyph families and tiers as card frames, flame levels as streak gems, mosaic data as the sticker sheet, node panel fields as the card editor.
- **Graftable:** card frames by tier and rank band, the half-revealed next card, set-complete cosmetic backs, the 12-card rank fan and the hand of three for Today's plan can move to any direction.
