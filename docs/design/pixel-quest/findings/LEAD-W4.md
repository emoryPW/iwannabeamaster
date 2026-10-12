# Lead findings for R9 (wave 4), collected 2026-10-11 from waves 1-2

Source: worker reports ("not done" and requests), reviewer low findings, and the lead's own screenshot review.
Severity: H = visible defect on a main screen; M = spec item missing or a state looks wrong; L = polish.

## Visible defects
1. (M) Achievements: the page has a plain text heading 成就 above the windows, while every other page starts with
   window title bars. Follow screens/achievements.md (sr-only h2 or a window title) and make it consistent.
2. (M) Practice badges: 守约日 (plan-day) uses a calendar emblem too close to 练习日's. Use a check, checklist or
   plan-tick icon so all six emblems differ at a glance.
3. (M) Mastery outline: on the selected root row in zh-CN the unit 小时 is clipped next to the mini meter
   (R6d; min-width 68 art px is not enough).
4. (M) Graph tab (en): node titles are truncated at the right edge ("Program"), and the map is cut by the page.
5. (M) Home Today's plan (en): compact rows truncate "30 min planned" to "30 min pl..." on In progress rows.
6. (M) Settings: the section navigator may not stay in view after scrolling to Data. R7b saw this, but the misc fixer
   could not reproduce it. Verify at 1280x800 and 960x640, and fix if it is real.
7. (L) Benchmarks: the overdue sprite lost its slight dim when opacity was removed (SKN-15). Use a dimmer
   token or dither instead.

## Spec items not done
8. (M) Responsive tiers: several pages implement only Full and Medium. Missing:
   - Home: the Wide lower row side by side, and Medium 26-px road tiles.
   - Masteries: Wide, Compact and Tight reflow (6-block bar, merged rank line, icon-only buttons at Tight).
   - Mastery: Wide sheet/skills widths, Compact hides, and Tight icon-only tabs (the Tabs icon slot exists but
     Workspace.tsx does not pass it).
   - Stats: Tight "Show the full year" (26 weeks by default).
   - Benchmarks: Compact 24-px sprite and chip under the title.
   Check each page at 960x640, `--grain 2` and Tight sizes.
9. (M) Celebrations: light-beat art (16 px toast icon, 24 px banner icon item frames) is not drawn; toasts and
   banners are text only.
10. (M) The material promotion beat (MaterialBadge with emblem) has never been seen on screen. Capture it, or
    trigger it with a test hook, and judge the look at 1280x800.
11. (L) Home:
    - The empty-profile camp art (cloth silhouette, unlit pit) is missing.
    - The "+15 min extra" cyan line is missing (needs a key).
12. (L) Benchmarks:
    - The percent text right of the meter is missing.
    - The editor dialog has no pixel-specific styling beyond the pressed chips.
13. (L) Plan editor: the repeat chips lack the spec's tick pixel.
14. (L) Mosaic: hover on a legend row should highlight its region (needs painter support).
15. (L) Onboarding:
    - The `templates.pick` accessible name for clipped template buttons is not wired.
    - The dialog mode is not flattened (that needs a Dialog.tsx change).
16. (L) Graph: Tight icon-only tabs (see 8).

## Verification gaps
17. Several pages were checked only at 1280x800 Full: run the standard shot set (spec section 7) for all 17
    screens, en and zh-CN, 960x640, and grain 2, and read them.
18. Axe was run only in jsdom with en for many pages; R8b covers the real-app axe in both languages.

## Lead review at 960x640 (Medium), after wave 3
19. (H) HUD Practice window: in plain (non-readable) mode at 960x640 the all-time figure "492 h 17 min" is followed by a
    clipped ring glyph; with R8a 1 (zh clip at 960x640) the Practice window must never cut a glyph in any tier/mode.
20. (M) Stats totals cards (Today, This week, ... ) print their numbers in small body text; use the pixel figures family at
    the size the screen spec gives (like the HUD figures).
21. (M) Stats road at Medium cuts the last tile ("5,00"); see 8 (Medium 26 px tiles) and make the scroll affordance obvious.
22. (L) Practice badges at Medium: six tall cards push the wall below the fold; consider a compact card (art left, text right)
    at Medium and below.
