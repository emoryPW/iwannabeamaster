# Ukiyo-e S7 findings (what is left)

Results of the checks (2026-10-11, machine load 1.5 to 2.5):
- `npm run typecheck`, `npm run lint`, `npm run check:i18n`, `npm run build`, `npm run selftest`: pass. `npm test`: 273 files, 3697 passed, 6 skipped.
- `node tests/a11y/run-axe.mjs --skins ukiyoe` (en and zh-CN, 13 routes and the key states): 0 violations.
- `node tests/a11y/run-target-sweep.mjs --skin ukiyoe`: 144 pages, 0 failures.
- `node scripts/measure-idle.mjs --skin ukiyoe`: home 0.45 %, mastery-graph 0.49 %, results 0.45 %, hidden 0.42 %,
  `route:home?demo=1` 0.52 %, flashy 1.78 % (second run 1.90 %, baseline 0.34 %). Budget 3 %: all pass.

## Open

1. **Flashy idle cost is above the +0.5 target.** Flashy is +1.3 to +1.5 over its matched baseline (GPU about 1.0 %,
   renderer 0.7 %), still under 3 %. With animations frozen it is +0.55, so the static gold ring layers cost about half
   and the 1 s sweep the rest. Removing the panel `clip-path` and the ring mask did not change the number, so the cost is
   compositing the ring pseudo-elements, not those two. Pixel flashy is +0.8 over its baseline. Next idea: fewer ring layers
   (ring only on the window in view), or a border-image ring.
2. **Host copy that names the pixel skin shows under ukiyoe** (outside the skin folder, contract change needed):
   Settings > General theme hint "Pixel Quest is a night look ... theme stays fixed" and the UI-scale hint "The pixel skin
   draws at 1x, 2x or 3x"; About credits "icons were redrawn in pixel style"; the Home invitation line says the "flame"
   is lit while the art shows lanterns. The theme select is also enabled under ukiyoe although the skin is light only.
3. **Celebration light toast icon (S6 finding 3):** `BeatViews.tsx` gates `withIcon` on `skinId === 'pixel'`, so
   LightSeal is unreachable in the app. Needs a contract change.
4. **Page layout is a port of the pixel page CSS** (`css/page-*.css`, generated from `skins/pixel/css/page-*.css`,
   `quest-row.css`, `empty.css` with `--px` = 2 px and the tier selectors mapped to `.uk-shell--medium/--full`). It works
   and passes axe and the sweep, but it keeps pixel proportions (8 px gaps scaled to 16 px only on page roots,
   dense two-line rows). A hand-tuned pass per page would look more like the mockup (Plan rows, Log rows, Settings cards).
5. **Home at 800 high is tight**: the print scales with the window height (`100dvh - 550px`), so the camp is smaller than
   in the mockup (about 500 px wide) and the plan window shows two of three blocks before scrolling. At 640 high the page scrolls.
6. **Not seen in a still:** gold-leaf fall, stamp press, idle glints (covered by tests and CSS only); the legend, myth and
   eternal material finishes are unit-tested but not captured.
7. **Readable text** shots were not taken for ukiyoe (not in the S7 list); axe passes with Readable on (state `readable`).
8. **Mosaic legend** items are hover-only now (the host hides the print with `aria-hidden`; focusable items inside
   it failed axe `aria-hidden-focus`). Keyboard users get the same numbers from the table.
9. **One flaky test seen once**: `skins/ukiyoe/shell/shell.test.tsx` (SHELL-02) failed once in a combined
   `vitest run src/renderer/src/skins tests/skins tests/a11y` and passed on every rerun (alone, repeated combined, and in `npm test`).

## Changed outside the skin folder (tools and tests)
- `tests/a11y/run-axe.mjs`: accepts `--skins ukiyoe` (light theme, states run; `bar-options` is pixel only, `hud-more` shot at 1000 wide).
- `tests/a11y/run-target-sweep.mjs`: new `--skin pixel|ukiyoe` (light theme and any-colour 2 px focus ring for ukiyoe).
- `scripts/measure-idle.mjs`: new `--skin <id>` (appends `&skin=<id>` to the start hash).
- `e2e/skin.spec.ts` (ukiyoe is no longer a "soon" card), new `e2e/skin-ukiyoe.spec.ts` (pick the skin, visit every route, relaunch).
