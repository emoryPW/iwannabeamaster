# CP2 material (R5a): old page bodies inside the new pixel shell

**Latest validated material:** [R5x review guide](R5x/README.zh-CN.md) — 72 actual Electron PNG/JSON pairs, including the corrected Readable Today/sidebar layout and physical fractional-DPR images. The older flat-directory R5a captures are retained for history; use `R5x/` for the current review. Before/failure evidence is in `R5x-before/`.

All app shots: `npm run shot` with `--now 2026-10-05T14:20:00Z --tz 0`, demo world.
Names: `<route>-<window>-g<grain>-<lang>.png` for `home`, `mastery-demo-m1`, `achievements`, `settings`
at 1280x800 and 960x640, grain 1 and 2, en and zh-CN. Grain 2 at 1280x800 is the UI scale 150% case at R = 1
(m = 2: the Compact tier, 320 x 200 art px).
Whole screens at a 1280x800 window with `--dpr 1.25` (m = 1) and `--dpr 1.5` (m = 2, Medium): `home-1280x800-dpr<R>-<lang>.png`,
`achievements-1280x800-dpr<R>-<lang>.png`, shown at physical size (the PNG is window x R).
`hud-specimen-scale<s>.png`: HUD windows from `hud.gallery.tsx` at `--scale` 1, 1.25, 1.5, 2 (kit scale, not the grain engine:
non-integer scales blur the pixel type, which is why the engine picks m = 1 or 2). The bar is shown in every app shot.

Clock plumbing was corrected after the first R5a capture: `main.tsx` now passes the demo hash's shifted clock
to `CoreProvider`. New captures with the command above must show Monday 5 October 2026 and the demo's seven-day chain.
Older captures in this directory are not evidence that the current renderer still uses the real date.

R5x continuation and validation are recorded in `../../R5x-CONTINUATION.zh-CN.md`. Completing this material does not
mean the owner has approved CP2 or authorized the next page/skin phase.

Questions for the owner: are numbers and text clear now, is the pixel size right, is the Medium layout at Windows 150%
(`*-dpr1.5-*`) acceptable, does the wording of D6 (rank and level) stand?
