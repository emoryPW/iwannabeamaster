# Steamworks configuration (PLAN 7.8)

## 1. Account and app

$100 fee and onboarding (10 to 15 business days for tax checks). Create the app (type Game). Allow 21 to 30 days before release plus 2 weeks of Coming Soon. Put the App ID in `steam/app-ids.json` (`full`; `demo` later). Run `npm run steam:smoke` with Steam open.

## 2. Stats and achievements

With `RULES` final (published names and texts cannot be removed after release):

```
npm run steam:export
```

writes `dist-steam/achievements.csv` and `.json` (93 rows by default: API name, English and `schinese` name and description, hidden flag, bound stat and its target value, icon file names) and `dist-steam/stats.csv` and `.json` (5 stats). It prints for example `93 achievements, 18 in-game only, cap 100; 5 stats`. If the rows exceed `RULES.steamAchievementCap` it writes nothing and exits non-zero.

1. Create the 5 stats exactly as listed: type INT, Increment Only, no Max Change, default 0.
2. Create the achievements (there is no bulk import: plan most of a day). Upload `steam/art/achievements/<icon>` and `<icon_locked>` from the sheet (256x256); bind each progress stat; mark the hidden rows hidden.
3. **Publish.** Unpublished definitions make every call return false.

## 3. Cloud, redistributables, depots

- Cloud: enable Steam Cloud, then Auto-Cloud: Root `WinAppDataRoaming`, subdirectory `IWannaBeAMaster/saves`, pattern `save-*.json`, not recursive; Root Override for macOS: `MacAppSupport`, same subdirectory. Quota 100 MB and 50 files. Verify with `testappcloudpaths <AppId>` and `cloud_log.txt`.
- Redistributables: tick Visual C++ 2015-2022 (the Windows `.node` needs `VCRUNTIME140.dll`).
- Depots: Windows (64-bit) and one macOS depot (universal). Depot IDs default to App ID + 1 and + 2 in `steam/*.vdf.tmpl`; set `STEAM_DEPOT_WIN` and `STEAM_DEPOT_MAC` if yours differ.
- Launch options: `I Wanna Be A Master.exe` (Windows) and `I Wanna Be A Master.app` (macOS). Upload the Mac icon. Tick "App Bundles Are Notarized" only once true.
- Upload with `scripts/release/upload-mac.sh` from a Mac (docs/dev/PACKAGING.md), to `beta` first. `default` cannot be set live by script.

## 4. Lifting the 100-achievement cap later

Do this once Valve's Profile Features threshold allows more than 100 achievements. Today `steamStreakMaxDays` is 1000, so the 18 STREAK rungs from 1,500 to 10,000 days (steps of 500) are in-game only: evaluated, kept in the ledger, celebrated, never sent to Steam.

1. **Code.** The only two code changes: in `src/shared/constants.ts` set `RULES.steamStreakMaxDays` to `10000` and `RULES.steamAchievementCap` to the new limit. While the cap literal still says 100, `steam:export` and the count test refuse 111 rows; that is the guard working. Update the counts in PLAN 7.4 and the store text.
2. **Rehearse** before touching Steamworks:
   ```
   npm run steam:export -- --streak-max 10000 --cap <n>
   ```
   `--streak-max` makes it a rehearsal: it writes only under `dist-steam/rehearsal/`, exits 0, and prints `REHEARSAL: 111 rows exceed cap 100` (with `--cap 200`: `REHEARSAL: 111 rows within cap 200`). Compare `dist-steam/rehearsal/achievements.csv` with the live sheet.
3. **Enter.** After the code change `npm run steam:export` lists 111 rows. Enter the 18 new ones (`STREAK_1500` to `STREAK_10000`), upload their icons, bind `STAT_BEST_STREAK_DAYS`, and **Publish**.
4. **Ship** the update only after publishing (an earlier build merely logs "not published?" and retries every 5 minutes). The ledger already holds the in-game unlocks with `steamSyncedAt = null`, so SteamService queues them (throttled) and the high-water stat lets Steam confirm them; players who earned a rung should get it with no action [unverified on a real client].
