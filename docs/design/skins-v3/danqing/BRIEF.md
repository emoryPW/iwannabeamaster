# Danqing skin (`danqing`) production brief (lead, 2026-10-11)

Approved look: this folder's `index.html`, `style.css`, `art.js` and `shots/` (zh.png, en.png, flashy.png, full.png).
Rules: `../BUILD-PLAN.md`. Art direction: `../SKIN-LINEUP.zh-CN.md` section 2 (东方漆器与青绿山水, dark lacquer).

## Palette (from the mockup's style.css; tokens.css under skinTokenSelectors('danqing'), dark theme only; SKN-12 gates)
lacquer page `#1A1210`, deep `#150E0C`, panel `#241713`, panel2 `#2E1D18`, moon-white text `#EAE2CF`, mute `#B8AC94`,
cinnabar `#C2412D` (fill `#A3301E`, text-on-dark `#EE8A74`), mineral green / jade `#3E9C7A` (text `#62C9A0`), azurite
`#2F6F8F` (fill `#285F7B`, text `#86BCD6`), ochre `#B8742E` (text `#D8924A`), gilt `#D9B45A`. Warm, not blue-dominated:
azurite and jade appear in the mountains and accents only; cinnabar and gilt carry the frame.
Map standard tokens (--paper, --paper-raised, --ink, --ink-soft, --accent (gilt), --vermilion (cinnabar), --jade, --gold,
--focus (gilt or moon, 3:1 on lacquer), --goal-1..8) to these.

## Fonts
Headings: LXGW WenKai (霞鹜文楷, OFL) subset to the used characters; body: Noto Serif SC (subset); numbers and Latin: a
serif with lining figures (e.g. Noto Serif or EB Garamond, OFL). Licences shipped (pack-verify).

## Parts
- **ShellFrame**: lacquer frame with cinnabar rims and gilt corner diamonds (the mockup's window title rows with the gilt
  lozenge mark), HUD row of lacquer plaques, left menu with a cinnabar active bar and gilt line icons, the bottom timer bar
  with the cinnabar Start. 回纹 (meander) border segments on the frame edges, used sparingly.
- **Panel**: dark lacquer window, 1 px gilt inner line, title row with a gilt lozenge and moon-white title.
- **Icon**: gilt line icons (pavilion, calendar, mountain, medallion, chart, flag, scroll, gear and glyphs).
- **HomeScene**: the mockup's mountain pavilion at night: blue-green layered mountains (青绿山水), moon, auspicious clouds
  (祥云) in gilt line, a pavilion, lanterns along a rope = the chain lit count (lit lanterns glow), the scholar figure
  (MasteryPortrait look/cosmetics), the signpost tablet with next rank and hours. Static.
- **RankTrack**: the mountain road with 12 mountain gates (paifang) climbing a blue-green ridge; current gate marked "你在此",
  real rank names and hours under each, the three horizon bars, table toggle.
- **StreakEmblem**: a lantern; **RestTokens**: jade/bronze tokens (the mockup's 休息令牌); **DayRing**: a lotus/caisson
  (藻井) ring filled by progress; **MasteryPortrait**: the scholar bust in a round moon-gate frame.
- **AchievementItem / AchievementWall**: grades as bronze coin (铜钱), silver token, jade bi disc (玉璧), gilt jade pendant
  (玉佩); locked = unlit lacquer silhouette; wall contract ids.
- **MaterialBadge**: the 11 materials as Eastern objects in their finish: silver ingot, gold, diamond-cut crystal, obsidian
  lacquer with red cracks, purple crystal, star map (星图), cinnabar-and-gold seal (master), gilt jade (grand master),
  phoenix (凤) for legend, jade dragon (玉龙) for myth, the prismatic armillary (浑天仪) for eternal; the emblem plate;
  idle glint while visible; promotion = gilt ribbons (飞天 ribbons) and a bell-like flash, finite.
- **Data pictures**: Mosaic as a 藻井 lattice filled by hours, Graph nodes as small lacquer plaques on gilt paths, Heatmap as
  a cinnabar-to-gilt ink wash grid (continuous heat), Bars as gilt bars on lacquer.
- **CelebrationArt**: flying ribbons (飞天飘带), lanterns rising, petals; rank up = a new mountain gate lights up; master =
  the summit pavilion at dawn; light beats = small coins/seals.
- **Flashy**: gilt-tracery (描金) metallic rims; the sweep is a gilt glint along a window edge (transform only).

## Copy
`skin-danqing` namespace: themed gate names and scene lines as additions; real rank names stay visible.
