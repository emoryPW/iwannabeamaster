# Tabletop S7 findings (what is left)

Results (2026-10-11, machine load 1.3 to 1.6):
- `npm run typecheck`, `npm run lint`, `npm run check:i18n`, `npm run build`, `npm run selftest`: pass.
- `npm test` twice: 308 files, 4318 passed, 4 skipped, both runs.
- `node tests/a11y/run-axe.mjs --skins tabletop` (en and zh-CN, 13 routes and the key states): 0 violations after the fixes below
  (first run had 4: selected tree row and the onboarding ghost name). Default pixel run: 0 violations.
- `node tests/a11y/run-target-sweep.mjs --skin tabletop`: 144 pages, 0 failures.
- `node scripts/measure-idle.mjs --skin tabletop --scenarios home,route:home?demo=1,flashy`: home 0.45 %, route:home?demo=1 0.52 %,
  flashy 1.39 % (load 1.3 to 1.6). Budget 3 %: all pass.
- `npm run test:e2e` (full, with the new `e2e/skin-tabletop.spec.ts`): 64 passed after updating `e2e/skin.spec.ts`
  (tabletop is now `available`, card-album stays `soon`).

## Changed in S7
- New `css/meters.css`: every ProgressBar variant (blocks, pips, strip, alloc) was invisible on pages (Plan rows, masteries cards).
- `fonts.css`: `--font-read` follows the serif body (the ported page CSS used the sans for paragraphs, which mixed two families);
  Readable text still switches to the sans stack.
- Plan day-group heading sits on walnut as parchment lettering over a brass rule; archived mastery portrait is a faded
  (grey + sepia) picture, not a dither; ghost buttons in leather title bands are parchment tabs; empty window bodies collapse
  (onboarding options while folded); selected tree row and onboarding ghost name pass contrast.
- `tests/a11y/run-axe.mjs`, `run-target-sweep.mjs`: accept tabletop (dark theme, hud-more at 1000 wide). `e2e/skin-tabletop.spec.ts` added.

## Open
1. **axe `incomplete` list is long** (1718 nodes for the tabletop run, 251 "below the need" by the tool's palette guess). They are
   text over leather bands and pictures where axe cannot decide; the guessed pair (parchment on parchment) is wrong because the
   real band is dark leather. Spot checks by eye are fine, but no tool proof exists for them.
2. **Home at 800 high** scrolls: the map window's three meters sit under the fold (the mockup fits them). At 640 high the camp fills
   the page and the plan and map windows are below it.
3. **Page CSS is still mostly a port of the pixel page CSS** (2 px art units). Plan, Log, Settings, Benchmarks, Honest, About and
   Onboarding got colour, font, meter and heading fixes, not a per-page layout rewrite (benchmark percentages sit on their own
   line, Settings section list is a narrow window, About hero is a plain row).
4. **Skill, class and item glyphs** still reuse the generic line shapes (S2 finding).
5. **Results** was only seen empty (no finished session in the demo world), so `page-results.css` is unchecked by eye; the
   celebration ceremonies, d20 roll and idle glints are tested but not seen in motion.
6. **Host copy that names the pixel skin** shows under tabletop (Settings theme hint was already skin-aware; the UI-scale hint
   "80% and 90% use the compact layout" is fine, About credits say icons were redrawn per skin). Not changed.
7. **Mosaic** tab shows the finished tiles small in the top-left of a large empty field in the 10,000 h space; that is the host data scale.
