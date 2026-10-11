# Review log (v2 proposal samples)

Each sample was built by a Sonnet 5.5 (medium) coder, reviewed by an Opus 5.5 (medium) checker from the rendered PNGs,
fixed and re-checked. C, D and F had one more polish round. Scores are 1-10 in the order game feel, pictures and
symbols, progress clarity, feel strong, polish, spec fidelity. Only low-severity items remain; they are listed here so
an implementation can avoid them.

## A Ink Garden (墨园)

- Final verdict: pass; fix rounds: 1; scores: 8, 8, 8, 7, 8, 9 (average 8.0).
- Final review: Re-check passes. Every earlier medium issue is fixed: the header lantern, the road caption, seal 5's partial inking, row 4 legibility and the Next medal clip, which is implemented but still a little ambiguous. Every earlier low issue is fixed or reasonably handled. Five low polish items remain: the Next medal still reads close to fully earned with a stray level line, the row 4 bottom labels are tight against the frame, the bough is tiny and crosses the gate ring, the bonsai tags are not tied to their branches, and a smudge-like summit glyph sits behind the 9,000 h pavilion. There are no high or medium issues. Banned-word grep, reduce motion, credits, the Steam dot, the 8 sections and the demo data all check out.
- Coder deviations (details in notes.md): English only and light theme only; no dark theme, zh layout, Graph or Mosaic tab bodies, or motion drawn. Bough lanterns are procedural because the paper-lantern icon was unreadable at 12 px pitch. The bough runs over the wall because 24 lanterns at 12 px exceed the gate chord. The Ghost tree dashes are at .9 opacity instead of .55. Text on the wood plaques is full ink for contrast. The streak 'Next rung' niche is labelled '25 days' instead of an invented name. Separators are ' · ' instead of ' - '. Niches on the 40 px medals show engraved glyphs instead of numbers. The Three Hundred Strong caption reads '234 of 300 credited h' over two lines. Extra glyphs were added on specials medals. Full list is in notes.md.

## B Summit (登顶)

- Final verdict: pass; fix rounds: 1; scores: 8, 8, 8, 7, 8, 9 (average 8.0).
- Final review: Re-check passes. All 10 issues from the last review are verified fixed, there are no high or medium issues, and only 6 low polish items remain. Two are on Home: the '24' tick sits on the wrong end of the second print row, and the star band is still faint. Two are on Mastery: the benchmark pill uses a bar-like icon and its text omits the current hours, and Camp 0's badge is clipped by a chip next to an unlabelled Guitar marker. One is on Achievements: tight spacing between the two patch rows. One affects all screens: the rail label has no room for longer text, and two unused icons sit in the sprite. Data, constraints, reduce-motion handling and icon credits all check out. I re-rendered all three screens to /tmp/bsum: mastery and achievements are byte-identical to the committed PNGs, and home differs only by cloud drift, so none are stale. Files reviewed: /Users/qaxlaptop567423/Documents/iwannabeamaster/docs/design/v2-proposals/B-summit/{home,mastery,achievements}.html and .png, plus notes.md.
- Coder deviations (details in notes.md): All deviations are in notes.md with reasons. The main ones:
1. The route starts at y 592 instead of 640, and the foreground ridges and pines are raised. In the spec positions they would sit under the honest strip and pitch cards.
2. Route switchbacks are computed against the peak outline, because the spec's example point (700,190) falls outside the peak.
3. The honest strip is 32 px high instead of 16 px, to hold the hairline, sentence, biome legend and Table button.
4. The altimeter panel is 100 px wide (ruler 276 px as specified). The yardsticks and the "1 h = 0.8849 m" caption sit in a separate glass plate beside it, and the right plate narrows to x 912-1250.
5. The mastery hero crop is at scale 1.0, so the summit is not in the crop. Only the climber chip is drawn on it.
6. The streak band uses an 80 px pitch instead of 84, so the Best 24 banner and the dashed 25-day post both fit.
7. Camp 4's marker is shifted 15 px so the climber disc does not cover it.
8. Navigation separators use "›" instead of ">".
9. The Graph and Mosaic tabs are drawn as labels only.
10. Earned bunting pennants hang filled and coloured; unearned ones hang as outlines.
11. The seven-ledges labels read Camp 5 at the top down to Level 17 at the bottom.

## C Hour Isle (时光岛)

- Final verdict: pass; fix rounds: 1 + 1 polish round; scores: 8, 8, 8, 7, 8, 8 (average 7.8).
- Final review: Re-check passes: no high issues, one medium (a regression). All seven earlier issues are fixed or mostly fixed. The medium regression: moving the island down 8 px on Masteries pushed the top landmark pin behind the Start practice button. The remaining issues are low: tight spacing (the allocation disc clipped by the rank row, Terrace 4 row gaps, an uneven rank row margin), a credit mismatch (jewel-crown is used but not credited) and the keep ring's start hidden behind the keep. Data, banned words, Reduce Motion and the shell requirements all check out. Verdict: pass.
- Polish round: Fixed. On mastery.png, the Programming pin is now a whole pin (round icon badge plus stem) at about x 778, y 88-115, just right of the top house. It is clearly below the timer pill, which ends at about y 74, so there is no stray stem left under the Start practice button. The house roof (about y 88) is still close to the pill, but it is not covered. The island, the name ribbon, the "Next checkpoint" flag, the rank row (the Practitioner "You are here" cell), the outline and the node panel are where they were. mastery.html has no translate(730 61) left, and the pin group is now translate(778 99), which matches the fixer's report. Notes item 12 is there. home.png and achievements.png are unchanged and still render correctly: the Home island with its pins sitting above the houses, the side cards and the mini-map, and the Trophy Terrace showing 34 of 111 with its four tiers. The only new issue is a low one: the moved pin is a bit far from its house and links to it less clearly than the other pins do to theirs. There are no high or medium regressions.
  - Remaining: Low: the Programming pin (now at about x 778, y 88-115 on mastery.png) stands about 50 px right of its house, on the edge of the dark-forest sector next door. It is fully visible now, but it reads less clearly as that house's marker than the other pins, which sit directly above their houses. Moving it a little left and closer to the house, or adding a short leader line, would tie them together better.
- Coder deviations (details in notes.md): 1) Keep drawn at 1.18x the spec prism size so it reads as the focal building; island box and keep position are unchanged. 2) Added tile tint, edge highlight and an earth cliff layer under the coast for depth; tile geometry is per spec. 3) Terrace 4 uses thin paving strips and 24 px medallions on small plinths instead of a 30 px pedestal, so two rows with 2-line names fit in 150 px. 4) Terraces stand on a lawn platform with a foam rim instead of open sea, so labels and blueprints keep contrast. 5) The Next goals card shows 2.7 % in its header and the hairline has no caption, to stay within the 216 px budget. 6) Home work order 1 has no Mark done button, since the block is done. 7) Rank row prints the zh idiom as a third line instead of beside the name. 8) The Programming tile-52 flag sits on an extra dashed ghost tile. 9) Archipelago-at-true-area, Year field and pace crews (spec section 12) are not drawn, because they belong to other screens. 10) lorc/laurel-crown added for the Master goal chip; it is not in the spec icon table.

## D Pixel Quest (像素远征)

- Final verdict: pass; fix rounds: 1 + 1 polish round; scores: 8, 8, 8, 7, 7, 8 (average 7.7).
- Final review: Re-check of D Pixel Quest after fix round 1: 10 of the 11 earlier issues are fixed and one is partly fixed. The partial one is the achievements slot: the sprite still sits under the item name. That is the only medium issue left. The HOURS items are a tiny stopwatch in a field of dither dots, and those dots run under the names, so the trophies read as noise. The other six issues are low. One is a latent CSS-order bug: the .hero-bob rule comes after the reduced-motion override, so if the class were ever applied, the bob would keep running under Reduce Motion (no element uses it today). The rest are minor: the 227 H tag covers the fuji landmark and the hero covers the village landmark, the menu hand sits on the window border with 14 px labels, the Log and Stats icons are still lumpy, the overworld title bar is crowded for zh, the ghost logs merge into one ring, and the Math and Research skill icons are weak. There are no high issues and only one medium, so the verdict is pass. Crops used for checking are in /tmp/dcrop/.
- Polish round: The issue is fixed. I looked at all three screens. On the achievements screen, each earned HOURS slot now shows a bold, cleanly outlined pixel stopwatch on a solid plate in its tier colour (bronze red for The First Hour, silver for Warming Up and Getting Serious, gold for The First Percent and Rain or Shine). The loose dither dots are gone. Every name sits in a solid dark box with nothing behind the letters, and the dates sit clear of the frame rims. The slots now read as pixel trophies, not as noise with a caption. The locked slots, the Three Hundred Strong progress slot, the collection map (5/6/12/11 lit with tier fills and pips, hidden '?' slots, legend), the Next window and the selected-item panel all match the spec numbers. Home and mastery are unchanged and still strong: camp vignette, quest log, overworld road with fog and hero at Practitioner, 33-pip XP bar, character sheet and skills grid. The remaining problems are small polish items: name text crowding the top of its box, the plate running slightly under the name box, the clipped look of the 2x stopwatch in the detail panel, and a slot sprite smaller than the spec (disclosed by the fixer). None is high or medium. Files: /Users/qaxlaptop567423/Documents/iwannabeamaster/docs/design/v2-proposals/D-pixel-quest/achievements.png, /Users/qaxlaptop567423/Documents/iwannabeamaster/docs/design/v2-proposals/D-pixel-quest/home.png, /Users/qaxlaptop567423/Documents/iwannabeamaster/docs/design/v2-proposals/D-pixel-quest/mastery.png.
  - Remaining: Low (achievements): in the two-line names ('The First Hour', 'Getting Serious', 'The First Percent'), the cap height of the top line touches or slightly crosses the top border of the dark name box, so the box looks cramped. Names are about 14 px, not the 16 px in the spec.
  - Remaining: Low (achievements): the bottom edge of the tier plate runs a few pixels under the top of the name box. It is solid and reads as layering, not as a collision, but the zones are not cleanly separated.
  - Remaining: Low (achievements, detail window): the 2x stopwatch fills its plate edge to edge. Its crown and side outlines merge into the frame and look clipped, so it reads as a framed clock face rather than a whole stopwatch.
  - Remaining: Low (achievements): the 12 px sprite is smaller than the N = 16 slot art in the spec. The fixer disclosed and justified this, and it reads clearly at a glance.
- Coder deviations (details in notes.md): The main departures from the spec, with the reason for each:
- Fonts: body text and numerals use Jersey 10 at 20 px and up, not Pixelify Sans 16 px. In the render Pixelify's 5 read as S, its 2 as 8, its capital C as O, and its f looked like A. Pixelify Sans 600 is kept only for headings, menu labels and item names, in mixed case. This breaks the spec's "caps in Pixelify". Menu labels are mixed case (Home, Achievements) for the same reason.
- Icons and spacing:
  - Skill icons are N=10 over biome tiles, with per-icon alpha thresholds so the 10-12 px line icons stay recognisable.
  - The HUD windows use thin 4 px frames, which is what makes the spec's HUD y-coordinates fit. The hero HUD window is 88-492 (404 wide) so the 392 px pip bar fits inside.
  - Unlit XP pips are an ink-blue centre with silver cap rows, because an 8 px-wide pip cannot hold a 4 px outline.
  - The ring dots are placed at 1 px precision.
  - Ghost logs are 16x12 hollow outlines in silver on an arc, not #566C86 24x8 outlines. #566C86 was unreadable on the green ground.
  - The campfire is at x 392, not 330, so the arc fits.
- Overworld layout:
  - The region 4 sign is shifted left so the hero bust (y 472, on the tile top) is not covered.
  - The region 5 rank sign is the normal yellow Journeyman sign, with a separate small "227 H" plank on its tile.
  - The true-scale strip is 1,016 px wide (28 px lit), not 1,048.
- Added, not in the spec: a Today/date window in the lower-left menu column, a Camp caption plate, a rank "OUTFIT" caption, set-progress mini bars beside the map labels, and the Steam vertical label.
- Not mocked: the Graph and Mosaic tabs, the Water, Flame and Days tabs, Table dialogs, and any zh layout.
- Mockup dates for the first four hour items are printed without the asterisk; the asterisk is kept in notes.md only.
- Mockup values chosen: the "Why" text, "Build real systems", and the biome-to-branch mapping.

## E Card Album (卡册)

- Final verdict: pass; fix rounds: 1; scores: 9, 8, 8, 8, 8, 9 (average 8.3).
- Final review: Re-check passed. All 10 issues from the previous round are fixed, I found no regressions, and nothing high or medium is left. The five remaining low issues are polish: the hidden part of the next-rank card could hint at the sigil's shape and needs more contrast; the Recently earned thumbnails contain unreadable micro-text; the Programming ribbon covers its Lv badge and fan cards IV and V look almost the same; there are a few px-level spacing nits on Home; and the first line of notes.md is out of date. I checked the existing PNGs against the HTML and did not re-render, because the PNGs were written in the same minute as the HTML.
- Coder deviations (details in notes.md): The full list is in notes.md; the main ones are:
- Prismatic frames use a linear multi-stop gradient, not a conic, because SVG has no conic gradient. They appear only on the fan backs X-XII.
- Rank-fan cards are 88 px wide as the spec fixes, so a few labels sit at about 10.5 px, under the 11 px card minimum.
- Ghost cards fade only the card frame and face (50%, spec says 45% for the fan and 55% for Home), so their text stays at full strength and legible.
- Only the static 20% foil sheen is drawn; pointer-driven foil is not built. Hover lift is plain CSS and is disabled under reduced motion.
- Mastery tabs are 32 px tall pills (spec says 38) so the lifted Math card does not cover them.
- The empty right column of the shell carries a logo and a 34 / 111 card back to fill the frame.
- Binder page captions ("Hours · one mastery", "Total hours · water") are brass plates I added.
- Not drawn: the Flame and Days-and-specials binder pages, the Graph and Mosaic tab contents, the flipped hero back, and the list/table views (only their toggles).
- I chose a few extra icons for the Math child cards and a few chrome pieces (listed in notes.md).

## F Guild Forge (锻造行会)

- Final verdict: pass; fix rounds: 1 + 1 polish round; scores: 8, 8, 8, 8, 7, 8 (average 7.8).
- Final review: Re-check of F Guild Forge: pass. All ten earlier issues are fixed and there are no regressions in data, constraints or shell. One medium issue is new: the mastery screen's stockpile tray still has the old look (merged bars, dot nuggets, a mesh of 27 slots), so it does not match the fixed Home tray. Six low polish items remain:
- the Masterwork ghost tip crowds the 'Second lap' label;
- the tray legend sits about 6 px above the Forging Track;
- track pictograms stick out of their tiles, and stages X-XII shrink;
- the anvil horn is still long;
- the rank and tray legend repeat on the mastery viewer;
- notes.md is out of date.

The PNGs were newer than the HTML, so no re-render was needed.
- Polish round: The issue is fixed. The striped slab and the dotted 27-slot mesh are gone from the mastery stockpile (/Users/qaxlaptop567423/Documents/iwannabeamaster/docs/design/v2-proposals/F-guild-forge/mastery.png). It now uses the same objects as the Home tray: 2 separate bevelled ingots stamped 100, 7 separate bars with clear gaps between them, and 3 round stamped nuggets. You can count 2 / 7 / 3 at 1x without the text column, so Home and Mastery now agree. The tray fits the centre column without touching the ledger chips above or the 'Third ingot mould' caption below, and the 6 px margin keeps the legend chips off the tray. The one weak spot is the third mould: it is filled nearly solid with a dull gold, so it does not show 73 % as a partial fill and could be taken for a dim third ingot. Home shows the same mould empty. That is a low-severity follow-up, not a blocker. The Home and Achievements screens show no new overlap or clipping, and the guild-forge look stays strong and consistent across all three screens.
  - Remaining: Low: the third ingot mould on the mastery tray is filled almost edge to edge with dull olive gold. At 1x, and even in a 10x crop, it does not read as 73 % full. It reads as a dim third ingot sitting next to the two real ones, so the '73 of 100' is carried by the caption, not the picture. Home draws the same mould as an empty dashed outline, so the two trays still differ slightly.
  - Remaining: Low: at about 0.76x the '10' stamps on the bars and the '1' stamps on the nuggets can't be read at native size. You can still count the objects, and the legend chips (100 / 10 / 1) carry the denominations, so this is cosmetic.
  - Remaining: Low (pre-existing, not new): on Home the stock tray stands in front of the lower right of the heat ring, and the small grey legend line under the tray is tight against the floor beam. I saw no new overlap or clipping on Achievements, which looks unchanged.
- Coder deviations (details in notes.md): The full list with reasons is in notes.md. The main ones:
- The ghost Masterwork on Home is drawn with its hilt, so it spans x 320-743 of the scene instead of 378-702.
- Stage 0-3 lengths follow lengthFrac, not the 120/260/300 sizes.
- Track pictograms are rotated and stretched so they read at 56 px.
- The medallion face is silver with a brass ring (rank-band rule).
- The banner cloth is 322 high so the captions sit on cloth.
- The coal tally sits above the furnace, and jars stand on the floor beam.
- Rack 1 pitch is 92 px and the water plates are 162x48.
- The Equivalents plate, Shift planner, and the Graph and Mosaic tab pictures are not drawn.
- The mockup dates carry no asterisk on screen; the asterisk is kept in notes.md.
