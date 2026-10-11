# Tabletop skin (`tabletop`, 冒险手册) production brief (lead, 2026-10-11)

Approved look: this folder's `index.html`, `style.css`, `app.js`, `shots/` (zh.png, en.png, flashy.png, full.png).
Rules: `../BUILD-PLAN.md`. Art direction: `../SKIN-LINEUP.zh-CN.md` section 3. Generic tabletop fantasy: never use the
names "Dungeons & Dragons", "D&D" or any proprietary creature or setting name anywhere (copy, code comments, assets).

## Palette (from the mockup's style.css; dark theme only: parchment windows on a walnut table; SKN-12 gates)
walnut `#2A1D14` (page), walnut2 `#1E140D`, parchment `#EAD9B5` (window face), paper-mute `#D6C49C`, paper-dk `#C9B089`,
ink `#2B1E16`, ink2 `#4A3626`, oxblood `#7E1F1F`, wax `#A3242A`, forest `#2F5D3A` (text on parchment `#1D4528`), leather
`#6B4428` (dark `#3B2616`), brass `#C79A3A` (light `#E3BF68`), amber `#D98A4A`, plum `#3B2440` (night sky only).
Note the theme is "dark" (the page is walnut) while windows are light parchment: text tokens differ per surface; map
`--paper-raised` to parchment and `--ink` to the ink on parchment; HUD/frame text on walnut uses parchment-coloured text.

## Fonts
Headings: Cinzel (OFL) for Latin, Noto Serif SC (subset) for Chinese; body Alegreya (OFL) / Noto Serif SC; numbers: Alegreya
lining or Cinzel. Licences shipped.

## Parts
- **ShellFrame**: walnut table frame; HUD row of parchment cards with leather edges; left menu as a book's table of contents
  with a red ribbon bookmark on the active item (the mockup's ribbon); bottom bar like a leather strap with brass buttons.
- **Panel**: parchment window with a leather title band (brass lozenge mark, parchment text), torn/deckled edge optional
  (static SVG), ink rule lines.
- **Icon**: ink-drawn icons (tent, calendar, flag, rosette, chart, signpost, open book, cog and glyphs).
- **HomeScene**: night camp: crescent moon, pines, campfire = the chain (+N logs), the adventurer (MasteryPortrait
  look/cosmetics), red tent, banner pole, a d20 and a compass rose drawn on the scene, the signpost card with next rank.
- **RankTrack**: the dungeon map: 12 rooms/levels as icon tiles joined by a dotted path (camp, torch, door, anvil, current
  level highlighted in brass with the hero token, stairs, chest, skull-free monster mask, pickaxe, crown, star, trophy),
  real rank names and hours, horizon bars, table toggle.
- **StreakEmblem**: a torch; **RestTokens**: triangular camp tokens (the mockup); **DayRing**: a compass dial filled by
  progress; **MasteryPortrait**: the adventurer in a framed character-sheet portrait.
- **AchievementItem / AchievementWall**: wax seals and coins by grade (copper coin, silver coin, gold coin, red wax seal with
  gold); locked = blank parchment circle; wall contract ids.
- **MaterialBadge**: the 11 materials as tabletop treasures: silver coin, gold coin, cut gem, obsidian shard with ember
  cracks, crystal geode, star chart, red-gold master seal, winged grand-master crest, phoenix feather (legend), jade dragon
  figurine (myth), prismatic astrolabe (eternal); emblem plate; idle glint; promotion = a d20 roll that lands on 20 + sparks.
- **Data pictures**: Mosaic as dungeon floor tiles filled by hours, Graph as rooms on a map with corridors, Heatmap as a
  parchment grid inked by continuous heat, Bars as ink tally bars.
- **CelebrationArt**: d20 roll (nat 20) and sparks; rank up = the hero token moves to the next room; level up = a brass
  stamp; master = a crown on the map; light beats = coins.
- **Flashy**: gold-foil emboss rims on parchment cards; the sweep is a foil glint (transform only).

## Copy
`skin-tabletop` namespace: themed room names and scene lines as additions; real rank names stay visible.
