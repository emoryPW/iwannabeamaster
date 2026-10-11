# A - Ink Garden (墨园): mockup notes

Files: home.html, mastery.html (Artificial Intelligence), achievements.html and their PNGs. English only, light theme only. Everything is static inline SVG/CSS (no script, no page errors).

## What each screen shows
- **Home**: Practitioner hanko seal (96 px) with Lv 16 medallion; enso daily ring (45 / 30 min, gold bonus arc); three Rest Tokens as river stones (1 lit); 332 px moon-gate bonsai plate with gold ghost tree, 24 pads + 6 buds, 24-lantern bough (7 lit), title tag and brass plaque; Zoom Ladder (Today 150 %, Lv 16 to 17 51.5 %, Journeyman 9.2 %, Master 2.7 %); Seal Rail (5 stamped, 6th inked 9.2 %, 6 dotted, true-scale hairline); Guitar and Japanese pots; three ema plaques for Today's plan; Continue; Next medal (Three Hundred Strong 78 %), Recently earned, 34 of 111.
- **Mastery**: 250 px plate with six hanging branch tags; name, rank, Level 16 brush bar, pace sentence; ledger with 7 washi week cards; road scroll (12 pavilions, traveller at 4.092/11, true-scale hairline); Outline tab with 7 rows plus a faded 8th, Programming checkpoint flag; node panel.
- **Achievements**: 34-notch ring header, recently earned, tier legend, List toggle; cedar curio shelf with Hours 5/12, Total hours 6/12, Streak 12/65 (Best 24), Days and specials 11/22 (11 medals, 6 niches, 5 sealed boxes).

## Icons (game-icons.net, CC BY 3.0)
delapouite/pagoda, lorc/scroll-unfurled, delapouite/bonsai-tree, lorc/trophy, delapouite/abacus, delapouite/flag-objective, lorc/quill-ink, lorc/cog, delapouite/stamper, lorc/stopwatch, lorc/hourglass, lorc/paper-lantern, delapouite/stone-pile, lorc/teapot, lorc/ink-swirl, lorc/wax-seal, delapouite/bamboo, lorc/mountains, delapouite/stone-path (in sprite, not drawn), delapouite/cpu, lorc/brain, delapouite/mesh-network, delapouite/database, lord-berandas/microscope, lorc/droplets, carl-olsen/flame, lorc/sun-radiations, delapouite/calendar, lorc/key, lorc/padlock, delapouite/medieval-pavilion (road stations). Outline variants of lantern, teapot, stone-pile and pavilion are the same paths stroked.

## Fonts (Google Fonts, OFL)
Newsreader 500/600/700, Inter 400/500/600, Noto Serif SC 700 (single character 师 on the wordmark seal).

## Mockup values chosen
- Dates 4/3/2025*, 4/9/2025*, 6/2/2025*, 9/14/2025* are mockup values (* = not from the app); 10/5/2026 is app-real.
- Branch colour dots, their glyphs and the selected dot (Programming jade); node panel placeholder "Why this mastery matters to me".
- Wood tones for plaques (#E0C08A to #C9A66B, blank #EADFC4), medal gradients, lantern gold, brass gradients.
- Washi cards show "40 h" x6 and "33 h" (273 - 240).
- Outline micro-bar fills computed from level spans (Basics 37.8 %, Drills 0 % shown as the 6 px minimum, Projects 15.7 %, Review 61.4 %).
- Seeds: seal rotation per rank, ridge seed hash('ai')+n, lattice seed 8801.

## Deviations from the spec
- Separators " - " written as " · " and ">" kept in paths.
- Moon gate clip, lattice and ridges as specified; ghost dashes at .9 opacity (spec .55) for visibility at 332 px.
- Lanterns on the bough are drawn procedurally (icon was unreadable at 12 px pitch); the header chip draws the same procedural lantern at 24 px (no icon).
- Bough starts right of the title tag; to fit 24 lanterns in the remaining 170 px they are drawn at 0.62 scale on a 6.8 px pitch; ghost lanterns are solid-outline #C9A66B filled #E4D6B4 at .5; ghost-tree dashes at .6 opacity, 1.6 px.
- Mastery bonsai tags are compact (glyph + "51.8 h", 56 px) and sit in the plate corners outside the gate ring so no pad is hidden; names are not repeated (glyph identifies the branch, see outline). Outline rows are 36 px so the faded Machine learning row peeks in with a bottom fade and scrollbar thumb. Road caption sits on its own strip, right-aligned.
- Next medal: locked base is a desaturated engraved disc, gold clipped to the bottom 78 % with a gold level line and arrow tick (Home and shelf). Seal 5 is inked from the bottom 9.2 % over a paper interior. Recently earned shows pin-over-name pairs with a vermilion dot for new.
- Achievements rows 1-3 are 10 px shorter each, row 4 is 20 px taller; practice-day niches carry engraved numerals 30 / 100 / 365 inside the niche (not as a second label line); locked glyphs are #EBDDBB on #5C3A22; earned medals 44 px.
- Header Rest Tokens are teapots (lorc/teapot) while Home uses stones: the doubled symbol is intentional. A prefers-reduced-motion block is included in all files for the later motion pass.
- Three Hundred Strong caption reads "234 of 300 credited h" over 2 lines; streak "Earned" dates set on two lines for width.
- Next streak rung labelled "Next rung / 25 days" (no invented name).
- Extra icons on specials medals (hourglass, flag, mesh, bonsai) for variety.
- Engraved glyphs instead of numbers on the 40 px niches (too small for text).
- Plaques: ink text on wood throughout (soft ink fails 4.5:1 there). Plaque shape chamfer 12 px.
- Road hairline caption reads "true scale: 28 px of 1,024 = 273 h of 10,000 h".
- No dark theme, zh layout, Graph/Mosaic tab bodies, tooltips or motion are drawn.
- Level medallion has no extra caption; "Level = floor(sqrt(hours))" shown on the mastery page.
