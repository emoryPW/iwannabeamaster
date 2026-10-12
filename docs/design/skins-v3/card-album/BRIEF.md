# Card Album skin (`card-album`, 卡册) production brief (lead, 2026-10-11)

Approved look: this folder's `index.html`, `style.css`, `art.js`, `shots/` (zh.png, en.png, flashy.png, *-full.png).
Rules: `../BUILD-PLAN.md`. Art direction: `../SKIN-LINEUP.zh-CN.md` section 4; the older detailed spec
`docs/design/v2-proposals/specs/E-card-album.md` may be consulted for card geometry, but the v3 mockup's colours win.

## Palette (from the mockup's style.css; dark felt page, cream cards; SKN-12 gates)
felt `#0F3D35` (page), felt-deep `#0A2B26`, felt-page `#124A3F`, cream card `#F4ECDA`, cream-dim `#E4D9BC`, cream-low
`#D8CDB0`, ink `#25201A`, ink-soft `#5B5240`, coral `#F06A5A`, lemon `#F3C53A`, mint `#46B890`, lavender `#B09DEE`, orange
`#F08A2C`, mist `#BFD8CB`, gold edge `#C79A3A`. Candy accents on cream; text on candy fills must pass 4.5:1 (use ink on
lemon/mint/lavender, white only where it passes).

## Fonts
Cinzel (headings), Alegreya Sans (body), Teko (numbers), Noto Sans SC / Noto Serif SC (subset) for Chinese. Licences shipped.

## Parts
- **ShellFrame**: felt table; HUD row of cream cards with rounded corners and candy tags (Lv chips); left menu as stacked
  cards with candy icon squares; bottom bar of card buttons (Start in lemon).
- **Panel**: a cream card on felt (rounded 8 px corners allowed in this smooth skin), title strip, soft drop shadow.
- **Icon**: rounded flat icons in candy squares.
- **HomeScene**: the sunset camp card (purple-to-orange sky gradient, sun, hills, fire = chain, adventurer, orange tent,
  signpost tag).
- **RankTrack**: the 12 rank cards in a row (or a fan at wide widths): earned cards coloured, current card raised with a
  "当前" tab, the next with "下一张", locked cards face-down on felt with a lock; real names and hours; horizon bars; table.
- **StreakEmblem**: a flame card; **RestTokens**: gem tokens; **DayRing**: a ring meter; **MasteryPortrait**: a hero card
  portrait with a foil frame by rank band.
- **AchievementItem / AchievementWall**: collectible cards in four rarities by grade (bronze, silver, gold, red-gold foil
  frames; this is a frame colour only, never a rarity mechanic), locked = card back; album pages for the wall with the
  contract ids.
- **MaterialBadge**: the 11 materials as card foils (silver foil, gold foil, diamond prism foil, obsidian black foil with
  red veins, crystal violet, starfield, red-gold master, ivory-gold grand master, phoenix flame foil, jade foil, holographic
  rainbow for eternal) on a mini card with the emblem plate; idle = a slow foil shimmer while visible; promotion = card flip
  revealing the new foil + holo burst.
- **Data pictures**: Mosaic as sticker slots filling an album page, Graph as cards on a red string board, Heatmap as candy
  tiles by continuous heat, Bars as candy bars.
- **CelebrationArt**: card flip, holo burst, confetti in candy colours; master = a full-art gold card.
- **Flashy**: the holographic rainbow foil rim on every card (the most visible of the four skins), sweep as a holo band
  (transform only).

## Copy
`skin-card-album` namespace: card labels (当前 / 下一张 / 已收集) as additions; real rank names stay visible.
