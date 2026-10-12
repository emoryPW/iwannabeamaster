# R8d findings (end-to-end)

Full suite with IWBAM_TASK=R8d: 59 passed, 0 failed (2.5 min). No selector needed a new id; no product code was changed.

1. `src/core/time/days.ts` (splitByDay), severity medium, already escalated. Symptom: a session that starts at a non-whole second and crosses dayStartHour yields a fractional `UnlockRecord.value`, SaveDataSchema fails and the save is quarantined. Repro: seed `near100` without the `--now` pin in `e2e/support/launch.ts`. Fix: round or floor split seconds; then remove the pin in `seed()`.
2. `src/main/timer/clock.ts` (test harness), severity low. The 60x clock starts at real now, so any 16 s spec spans about 16 app minutes. Fix suggestion: an optional `IWBAM_TIME_START` env so specs can pin the app clock to mid-day (the specs now pin `dayStartHour` instead).
3. `src/renderer/src/features/achievements/Badges.tsx` / practice-day rule, severity info. A 6 app-minute session earns no practice-day badge (needs 15 credited minutes), so the badge spec waits 17 s. Not a defect, recorded for the owner.
4. Not verified: selftest scenarios. Prefs defaults were not changed in `src/main/selftest.ts`, so it was left untouched and `npm run selftest` was not run (it builds the whole app).

## Changes (tests only)
- `e2e/support/fixture.ts`: `pinDayStart(page)` sets dayStartHour (0..6) farthest from the current local time.
- `e2e/plan.spec.ts` (E2E-09) uses it; flake within ~16 min before 04:00 is gone by construction (boundary is at least 2 h from now).
- New `e2e/skin.spec.ts`, `e2e/hud.spec.ts` (3 tests), `e2e/badges.spec.ts`.
- Day-boundary audit: only plan.spec depended on the day. hours100 already pins `--now`; timer-results, recovery, data, typing, first-run, locale, boot and smoke assert nothing day-based. badges.spec pins dayStartHour too.
