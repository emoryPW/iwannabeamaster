# Ukiyo-e skin (`ukiyoe`) production brief (lead, 2026-10-11)

Approved look: this folder's `index.html`, `style.css`, `art.js` and `shots/` (zh-home.png, en-home.png, zh-full.png,
zh-flashy-*.png). Rules: `../BUILD-PLAN.md`. Art direction: `../SKIN-LINEUP.zh-CN.md` section 1.

## Palette (tokens.css; check SKN-12 gates, adjust only to pass)
washi `#F3E9D2` (page), window face `#FBF5E6`, inset `#E8DBB9`, ink `#1E1A17`, ink-soft `#5A4E43`, vermilion art `#C8432B`,
vermilion text/fill under white `#A83420`, ochre `#C99A3B`, pine `#3F6B4A`, sakura `#E7A9A2`, prussian `#2B4C7E` (sea,
route title, stopwatch only: never the dominant colour), sand `#E3C98A`. Theme light only (`themes: ['light']`).
Map the standard token names (--paper, --paper-raised, --ink, --accent, --jade, --vermilion, --gold, --focus, --goal-1..8 ...)
to these; `--focus` must pass 3:1 on washi (use ink or vermilion, not a light colour).

## Fonts
Headings and numbers: Shippori Mincho / Zen Old Mincho (OFL); Chinese: Noto Serif SC (subset to used characters); reading:
Noto Serif SC / a sans fallback. Vendor via @fontsource where available, licence files shipped (pack-verify).

## Parts (what each looks like; derive from the mockup)
- **ShellFrame**: mockup layout. HUD row of cartouche windows (题签 title plates on the top-left edge of each window), left menu
  window with vermilion active item and small woodblock-cut icons, bottom timer bar with the big vermilion Start, and the
  multicolour block border strip at the bottom edge (the mockup's 色块 band). Publishes `--frame-*`.
- **Panel**: washi window, ink 2 px key line, title in a cartouche (a small rectangle tab in vermilion with white text, or
  ink on ochre for secondary windows), corner hanko optional.
- **Icon**: game-icons restyled as woodblock cuts (solid ink fills, simple shapes); the 8 nav icons plus glyphs.
- **HomeScene**: the teahouse by the seigaiha waves with red Fuji, kasumi bands, pine, traveller with sedge hat, lanterns =
  the chain (lit count from the view), signpost with next rank and hours. Seeded and static; no idle loop except at most
  one slow wave shimmer that respects hidden/Reduce Motion (prefer none).
- **RankTrack**: the "Tokaido" route: 12 stations as tiles along a road (house, signpost, bridge, torii, inn, pine, boat,
  rice fields, castle, lantern, cloud, Fuji summit), current with a traveller marker, real rank names and hours under each,
  the three horizon bars below as in the mockup; table alternative.
- **StreakEmblem / RestTokens / DayRing**: a lantern for the streak (lit when today counts), rest tokens as round hanko
  seals, the day ring as an ink brush circle (enso) filled by progress.
- **MasteryPortrait**: the traveller bust in sedge hat (use the cosmetics look where possible: face/hair/skin variables), a
  framed print.
- **AchievementItem / AchievementWall**: seals by grade: round (bronze-ish ochre), square (silver), gourd (gold), gold seal
  (red-gold); locked = blind-embossed paper (karazuri) outline; the wall contract ids.
- **MaterialBadge**: each of the 11 materials as a seal or lacquer token in its own finish (silver leaf, gold leaf, mother-
  of-pearl for diamond, black lacquer with red cracks for obsidian, purple crystal, starry indigo for starlight, vermilion
  lacquer with gold rim for master, ivory and gold for grand master, phoenix-red for legend, jade for myth, iridescent pearl
  for eternal), with the emblem plate; idle = a slow glint only when visible; promotion = gold leaf flakes falling + seal
  stamp press (finite).
- **Data pictures**: Mosaic as a woodblock tile pattern (asanoha / seigaiha cells filled by hours), Graph nodes as small
  cartouches on ink paths, BranchMark as a colour chip, Heatmap as a sumi-ink wash grid (continuous heat), Bars as ink bars.
- **CelebrationArt**: falling sakura petals and gold leaf; rank up = the traveller arrives at the next station (stamp of the
  station seal); master = Fuji sunrise; light toast/banner = small seals.
- **Flashy (html[data-flashy])**: gold-leaf ring on windows/HUD/badges (static metallic gradient + flecks), sweep on
  `[data-sheen]` (transform only).

## Copy
`skin-ukiyoe` namespace: themed station names and teahouse lines as additions (zh and en), never replacing real rank names.
