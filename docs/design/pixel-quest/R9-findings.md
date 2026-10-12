# Findings deferred to R9 (fix and polish)

The orchestrator adds review findings here when they do not block the next wave. R9 reads this file with the owner's
checkpoint notes. Full texts are in the wave results; each line names the file and the fix.

## From R1, R1x, R1y

- `tests/skins/fonts.test.ts` is 415 lines (rule 5 says 400): split the SKN-14c block into `tests/skins/fonts.readable.test.ts`.
- `src/core/progress/levels.ts` line 21, the upward correction in `levelOfSec`, is unreachable (sqrt is correctly rounded, so the floor never undershoots): delete it or mark it with a coverage-ignore comment.
- Icons: `set.*`, `log.*`, `nav.benchmarks`, `empty.fire` are hand-drawn at every size but stay kind `gi` in `ICON_REFS` and PLAN; make them whole-name hand entries (`scripts/lib/pixel-icon-plan.mjs`, `K/icons.ts`, `tests/scripts/pixel-icons.test.ts`).
- `src/renderer/src/styles/tokens.css`: `--goal-8` is `#b8b8b8` in all three blocks (correct for the dark-only pixel skin) while `PAPER_PALETTE.goals` keeps `#4a4a4a`; record the decision or align the classic palette when `classic` returns.
- `docs/release/zh-CN-review.csv` still carries the old streak description ("can cover one missed day"); R8a regenerates it with `npm run export:copy` after the last copy wave.
- `scripts/check-scope.mjs`: CSS paths make G1 fail because ESLint warns "File ignored" and `--max-warnings 0` counts it; let check-scope skip non-lintable extensions.
- Frames: secondary, ghost and danger buttons do not invert the bevel when pressed (R2f note); wire the pressed frames from R1x5.
- Heatmap day formatting (`dayLabel`, `dayText`) exists twice; move one copy to `@shared` (R2e1 request).

## From R2, R2x

- `S/SkinProvider.tsx`: `version` also bumps when the same definition is set again (first mount loads `pixel` over the already-present default), causing one extra re-render and canvas repaint at startup; bump only when the definition object changes.
- `S/registry.ts`: the eager glob hard-codes `./pixel/index.ts` (derive it from `DEFAULT_SKIN`), its JSDoc still says the default skin is statically imported, and the path also matches the lazy glob (possible Vite chunk warning).
- `F/celebrations/beatText.ts`: resolved by R7g (2026-10-11): the `levelUp` case uses `celebrations:level.title` and `level.detail` and is covered by CEL-07 in `celebrations.level.test.tsx`.
- `S/SkinProvider.test.tsx`: remove the old weak "keeps the previous parts while another skin loads" test.
- `P/css/controls.css`: the switch ON check is 2 x 2 art px; DS 5.4 says 3 x 3. Either draw 3 x 3 or record the deviation in DS 5.4.
- `S/_fallback/achievements.i18n.test.tsx`: the "no raw key text" checks cover only part of the rendered output.
- `R/ui/overlays.pixel.test.tsx`: the reduce-motion CSS test only checks a substring; assert each of the four `animation: none` rules.
- `P/css/overlays.css`: not Prettier-clean (already at the R2 base); the pixel `box-shadow: none` declarations are now redundant.
- TimerBar still has its own Space-key guard; switch it to `app/keyGuards.ts` (R4j owns `features/timer`).
- UI primitives: the classic `.fade-in` and shadow now come from scoped classes; check the classic look when `classic` returns.

## From R3

- `tests/smoke.test.ts`: the in-process selftest takes about 5 s alone (it hit the 5 s default under load after R3); the test now has a 30 s timeout. R8c should profile `runSelfTest` and compare with the pre-redesign baseline (snapshot `80f732dd`), in case a new view runs on every store change.
- `_fallback/CelebrationArt.tsx` and `_fallback/MosaicPainter.tsx` imported the `@renderer/visuals` barrel, which re-exports `TreeGraph`, which now imports skin parts: an import cycle left `CelebrationArt` as the placeholder. The orchestrator switched both to direct paths; R8b should add a test that no file under `skins/` imports the `@renderer/visuals` barrel.

## From R3x (art polish candidates; schedule one art pass after R4, before CP2)

- `P/sprites/bust/portrait.ts`: the tier-3 halo repaints the cap's top outline and top row instead of floating above the cap (DS 6.3: a ring with a gap above the helm), and the arc is lopsided (two cells thick on the right, one on the left); the ramp-letter test only checks that some `b` exists. Busts also lack the light-to-shade edges of the hero outfits; the tier-3 trim reads cream; the tier-2 plume has little contrast.
- `P/sprites/hero/gear.ts`: `closeOutline` paints every edge cell K, so outlines become two cells thick and colour detail turns into black chunks (GEAR[2].body rows 1-3 and 9-13, GEAR[2].head row 13, GEAR[0].head highlights); the crown notch in GEAR[3].head rows 1-2 is still there. The HERO-02 test is true by construction.
- `P/sprites/world/terrain.ts`: the disc test leaves one-pixel nubs at the N, S, E, W tips of every patch.
- `R/visuals/treeGraph.test.tsx` / `P/graph/grid.test.tsx`: the GRF-04 integer test's fixture does not produce half-unit positions without the fix, so it does not pin the bug; pick a tree that does. (The orchestrator moved GRF-04 into `P/graph/grid.test.tsx` because a test outside the skin imported `skins/pixel/graph/metrics`, which SKN-11b forbids.)
- `S/_fallback/{HeatmapPainter,BarsPainter}.tsx`: the new `labels` handling has no test; write the `ChartLabels` contract line (R3x7 request) and make sure R6g passes the translated words and units.

## From R4x

- `P/sprites/bust/portrait.ts`: the halo ends still drop to the cap's top-outline row and touch the helm outline diagonally (reads as a hood); the token halo has no visible dither; the tier-3 bust body is a b/s checker that reads orange-crimson instead of the hero's flat gold plate. BUST-02 allows W and C in body rows.
- `P/sprites/hero/gear.ts`: the hand-drawn crown has 2x2 outline valleys (rows 1-2) hidden by the test exemption; a stray K at GEAR[2].head (14,2).
- `P/camp/Fire.tsx`: the `+N` overflow chip (`camp-log-more`) is read bare by screen readers and mixes lit and ghost logs; put the overflow on the emblem as the card says, or give it an accessible label; the region tests feed the chain length as the lit count.
- `P/celebration/Stage.tsx`: the planted kind still calls `campSetupFrame(step, 7)`; use `p.seed ?? 7` and test two seeds (R7e passes `hash32(name)`).
- `P/items/Detail.tsx`: the Next state lacks the "66 h to go" line (scr/achievements 3); `P/css/items.css` `.pq-item-body` font rule ties in specificity with another file (rule 6, order independence).
- `scripts/check-scope.mjs`: `splitLintable` decides by extname only, so a directory with a dot in its name is treated as unlintable.
- `P/assets/game-icons/NOTES.md`: record that the D22 else branch was taken (36 px tiles; Medium and Compact scroll) and drop the "26 art px provisionally" line.
- `P/parts/MosaicPainter.pixel.test.tsx` was created outside the R4x5 Owns (needed for G2); keep it.
