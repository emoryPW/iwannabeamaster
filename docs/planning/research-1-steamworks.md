# Research 1: Steamworks integration and Steam publishing (state as of 2026-10-04)

**Method.** Valve docs fetched raw on 2026-10-04; npm registry, npm download API, GitHub API and Steam `appdetails` queried live; the tarballs of `steamworks.js@0.4.0` and `@pipelab/steamworks.js@0.12.2` were unpacked and inspected with `lipo`, `codesign` and `nm`. Claims I could not confirm from a primary source are tagged **[unverified]** and collected in section 7.

## 0. Executive summary

1. **Electron binding:** the established prebuilt N-API (ABI-stable) option covering Windows x64 plus macOS arm64/x64 is the `steamworks.js` family. Upstream is effectively unmaintained (last npm release 2024-08-06, last `main` commit 2025-09-07) yet is still the default (about 18.9k downloads/week). Active alternatives: the Pipelab fork and `steamworks-ffi-node`; newer entrants (`steam-bridge`, `steamwand.js`) are unproven.
2. **Overlay:** Steam's overlay cannot hook a Chromium window by itself. It works on Windows only through hacks, and not reliably on macOS. Plan v1 without it (in-app toasts); achievements still unlock and appear on the Steam profile.
3. **SDK 1.61+ removed `RequestCurrentStats`.** Flow is init, set, `StoreStats` (rate-limited to "minutes", not seconds).
4. **Category:** Valve is "primarily accepting games". A plain tracker is not in its accepted non-game list, so ship as type **Game** with real game systems. All 10 comparable productivity products I checked are `type=game`.
5. **Achievement cap is 100** until the app passes the profile-features threshold. A "every 100 h" ladder to 10,000 h would consume the entire quota.
6. **Cloud:** Auto-Cloud, one Windows root plus a macOS override; Electron's `appData` maps exactly onto Valve's roots.
7. **macOS shipping:** 64-bit, universal, hardened runtime plus two Valve-listed entitlements, no App Sandbox; upload the macOS depot with `steamcmd` from a Mac (Windows/GUI uploads break framework symlinks).
8. **Timeline:** $100 per app; 21-day (Onboarding doc) or 30-day (landing page) wait; 2 weeks "coming soon"; store and build reviews 3-5 business days each. **Start Steamworks onboarding now**: a real App ID is needed to test our own achievements.

## 1. A. Bindings by stack

### 1.1 Electron / Node (deep)

| Candidate | Cadence / health | SDK bundled | Platforms | API coverage | Verdict |
|---|---|---|---|---|---|
| [`steamworks.js` 0.4.0](https://github.com/ceifa/steamworks.js) (ceifa), MIT | npm 2024-08-06; `main` last commit 2025-09-07; 631 stars; 14 open PRs, 52 issues; ~18.9k dl/wk | Valve dylib signed 2024-06-17 (consistent with SDK 1.60, released [2024-06-26](https://store.steampowered.com/news/group/4145017/view/6489204638529587038)); Rust layer pinned to a steamworks-rs rev between 0.11 (SDK 1.58a) and 0.12 | win32-x64, darwin-arm64, darwin-x64, linux-x64; `libsteam_api.dylib` is fat (i386, x86_64, arm64) | achievements only `activate/isActivated/clear` (activate = Set+Store); stats INT only (`getInt/setInt/store/resetAll`); cloud string files; `localplayer.setRichPresence`; callbacks; no `IndicateAchievementProgress`, no FLOAT/AVGRATE | Default, but stale |
| [`@pipelab/steamworks.js` 0.12.2](https://github.com/CynToolkit/steamworks.js) | Fork of upstream; 10 releases 2025-12 to 2026-06-02, npm provenance; 3 stars, ~337 dl/wk; maintained by Pipelab | dylib signed 2025-03-13 (SDK 1.62 era; imports `UserStats_v013`, `Friends_v018`) | same four targets; dylib fat (x86_64, arm64) | same 3-function achievement API; adds `GameOverlayActivated` callback and merged PRs | Best "same API, still alive" fallback |
| [`steamworks-ffi-node` 0.11.3](https://github.com/ArtyProf/steamworks-ffi-node) (Artur Khutak), MIT | created 2025-10-10; 51 npm versions, latest 2026-09-24; 82 stars; 19 open issues; ~6.8k dl/wk; one author wrote 269 of ~275 commits | **None bundled**: you supply the SDK redistributables (README targets SDK 1.64; since 0.11.3 resolves versioned accessors dynamically after [issue #83](https://github.com/ArtyProf/steamworks-ffi-node/issues/83), where SDK 1.65 broke `init()`) | Win, macOS, Linux; uses [koffi](https://koffi.dev) (4.4M dl/wk, prebuilt per-OS/arch package, no compiler); Node >= 22 | Broadest: 16 managers (achievements 20 fns incl. progress, stats 14 incl. float/avgrate, rich presence, cloud 17, overlay, leaderboards, workshop...) | Strong alternative; more moving parts to package |
| `steam-bridge` 0.4.10 ([jstroh](https://github.com/jstroh/steam-bridge)) | created 2026-07-16, 33 releases, 2 stars, ~786 dl/wk | bundles Valve libs | Win x64, macOS **Apple Silicon only** ("Intel macOS, Rosetta, universal macOS packages are not supported") | typed API plus native overlay hosts | Too new; no universal mac |
| `steamwand.js` 0.6.0, `steamworks-node-addon`, `@node-3d/steam-api` | each < 3 months to 1 year old, tiny adoption | varies | varies | steamwand generates 807 fns from Valve's `steam_api.json` via koffi | Watch list only |

**steamworks.js maintenance facts.** Issue [#199](https://github.com/ceifa/steamworks.js/issues/199) ("We need a official fork or new owners please!", 2025-09) and [#193](https://github.com/ceifa/steamworks.js/issues/193) ("Which fork is active?") are open; the maintainer said [2025-02-26](https://github.com/ceifa/steamworks.js/issues/176) the project "is not abandoned" but has no time; PRs for leaderboards, cloud timestamps and overlay detection sit unmerged; [#183](https://github.com/ceifa/steamworks.js/issues/183) notes the npm package differs from GitHub (`achievement.names()` exists only on `main`). Community forks: Pipelab (above), MikalDev (20 commits ahead as of 2026-01), liana-p, `@jdeffner/steamworks.js` 0.6.0 (2026-08-30), `cozy-steamworks`.

**ABI.** `Cargo.toml` uses `napi 2.16.8` with feature `napi6`, so it is Node-API v6: no rebuild per Electron version. The `.node` files are linker-signed ad hoc, so they must be re-signed with our Developer ID.

**Matched-pair hazard (verified with `nm`).** The darwin-arm64 `.node` imports `_SteamAPI_SteamUserStats_v012`, `_SteamFriends_v017`, `_SteamUtils_v010` and so on, exported by the bundled dylib. Later SDKs export `SteamUserStats_v013` and `SteamFriends_v018` (seen in the 1.62-era Pipelab dylib and in the current [flat header](https://github.com/rlabrecque/Steamworks.NET/blob/master/CodeGen/steam/steam_api_flat.h)), and 1.65 moved `SteamUtils` to `_v011`. **Never drop a newer `libsteam_api` under a prebuilt `.node`.** GodotSteam's docs say the same. Valve states older SDK builds [keep working](https://store.steampowered.com/news/group/4145017/view/678504885369439020), so pinning is acceptable.

**How the bindings find `libsteam_api`.** steamworks.js: the `.node` links `@loader_path/libsteam_api.dylib` (checked with `otool -L`), so the Valve library must sit **beside the `.node`** (both ship in `dist/osx/`, `dist/win64/`). `steamworks-ffi-node`: searches `steamworks_sdk/redistributable_bin/<platform>` in the project root by default; `setSdkPath()` overrides it (call it before `restartAppIfNecessary`/`init`); `init({appId})` exports `SteamAppId`, so no `steam_appid.txt` is needed; koffi 3.x's native binary is a separate `@koromix/koffi-<os>-<arch>` package (a sibling in `node_modules`) so a universal macOS build needs its `steamworks-fetch-universal-koffi` helper plus `asarUnpack` for `koffi/**` and `@koromix/**` ([packaging notes](https://github.com/ArtyProf/steamworks-ffi-node/blob/main/docs/STEAM_OVERLAY_INTEGRATION.md)).

**Roll-your-own.** Wrapping about 15 flat-API calls (`SteamAPI_InitFlat`, `RestartAppIfNecessary`, `RunCallbacks`, `SteamUserStats_v013()` accessor, `Set/GetAchievement`, `Set/GetStatInt32`, `StoreStats`, `SetRichPresence`) through koffi or a small `node-addon-api` addon is feasible. Cost: a 3-target prebuild CI matrix and accessor-version churn each SDK release. Not worth it for v1; the adapter boundary (section 8) keeps the option open.

**Overlay inside Electron.**
- Valve: the overlay hooks DirectX 7-12, OpenGL, Metal and Vulkan, requires `SteamAPI_Init` **before** the graphics device exists, and states "web browsers do not support this model"; its workaround is a native graphics window hosting the embedded Chromium ([overlay doc](https://partner.steamgames.com/doc/features/overlay)). Overlay is **disabled by default for type Software**.
- steamworks.js `electronEnableSteamOverlay()` appends `in-process-gpu` (+ `disable-direct-composition` in upstream) and forces `webContents.invalidate()` at 60 Hz. Users confirm it works on Windows/Linux. On macOS it has never worked ([#50](https://github.com/ceifa/steamworks.js/issues/50), open since 2022, last report 2025-05). The Pipelab fork removed `disable-direct-composition` on 2026-06-02.
- `steamworks-ffi-node` `addElectronSteamOverlay()` mirrors Electron frames into a second native Metal/GL window; labelled **experimental**. Open bugs: halved frame rate ([#64](https://github.com/ArtyProf/steamworks-ffi-node/issues/64)), overlay not drawing ([#86](https://github.com/ArtyProf/steamworks-ffi-node/issues/86)), stutter and lingering process ([#57](https://github.com/ArtyProf/steamworks-ffi-node/issues/57)). A shipped-game template, [steam-electron-build](https://github.com/alexanderthurn/steam-electron-build) (tested 2026-08-16), calls the macOS mirror "probe only" and ships programmatic overlay calls instead.
- Electron 35 broke the overlay on SteamOS and the report was [closed without a fix](https://github.com/electron/electron/issues/47662): the hack is fragile across Chromium upgrades.
- Required macOS entitlements for overlay injection are in section 6.

### 1.2 Other stacks (brief)

| Stack | Library | State | Notes |
|---|---|---|---|
| Tauri / Rust | [steamworks-rs](https://github.com/Noxime/steamworks-rs) 0.13.1 (2026-05-05) | SDK 1.64, MSRV 1.80; 483 stars; loads redistributables dynamically | Tauri plugins exist but are brand new (`tauri-plugin-steamworks` 0.1.0, 2026-07). WebView2/WKWebView share Chromium's overlay problem; community "decoy swapchain window" plugin `tauri-plugin-steam-overlay-surface` 0.1.3. |
| Godot 4 | [GodotSteam](https://github.com/GodotSteam/GodotSteam) 4.22.1 (2026-09-04) | SDK 1.65; GDExtension and engine-module builds; 3.7k stars; releases every 2-4 weeks | Godot owns the swapchain, so overlay and toasts work natively. [Mac export notes](https://godotsteam.com/tutorials/mac_export/). |
| Unity | [Steamworks.NET](https://github.com/rlabrecque/Steamworks.NET/releases) 2025.164.1 (2026-08-02, SDK 1.64); [Facepunch.Steamworks](https://github.com/Facepunch/Facepunch.Steamworks/releases) 2.5.2 (2026-04-23) | both maintained | Same native-overlay advantage. |

## 2. B. Achievements and stats semantics (SDK 1.65 era)

SDK timeline from Valve announcements: 1.59 (2024-02) added `SteamAPI_InitFlat`; 1.60 2024-06-26; **1.61 2024-11-08**; 1.62 2025-03-14; 1.63 2025-11-19; 1.64 2026-03-11; **1.65 2026-07-24** (re-released 07-27 and 07-31; removes `IsRunningOnSteamDeck`).

- **Init.** [`steam_api.h`](https://github.com/rlabrecque/Steamworks.NET/blob/master/CodeGen/steam/steam_api.h): `SteamAPI_InitEx(&errMsg)` (inline, verifies interface versions) for C++; **`SteamAPI_InitFlat(&errMsg)`** is the DLL export for dynamic loaders and FFI. Both return `ESteamAPIInitResult` (OK, FailedGeneric, NoSteamClient, VersionMismatch). Failure causes ([doc](https://partner.steamgames.com/doc/api/steam_api)): Steam not running; App ID unknown (`steam_appid.txt` in the **current working directory**, "nothing else"); different OS user or elevation; no license for the App ID; app not fully set up.
- **`SteamAPI_RestartAppIfNecessary(appId)`** first. `true` means exit immediately: Steam relaunches via `steam://run/<AppId>` **from the library install folder**, not your exe. It returns `false` whenever `steam_appid.txt` exists, so never ship that file in a depot.
- **`RunCallbacks`** at more than 10 Hz.
- **`RequestCurrentStats`**: removed in 1.61 ("no longer necessary... The Steam Client will synchronize this data before your game launches"); the [doc](https://partner.steamgames.com/doc/api/ISteamUserStats) marks it deprecated. Bindings built on <= 1.60 interfaces (steamworks.js calls it inside `init`) still work, since Valve says older builds keep working.
- **Write path.** `SetAchievement`/`SetStat` change memory only (cheap). `StoreStats` uploads: "can be rate limited. Call frequency should be on the order of minutes, rather than seconds", retried by Steam on exit, and **required to show the unlock notification**. Stats and achievements must exist in App Admin **and be published**, or the calls return false.
- **`IndicateAchievementProgress(name, cur, max)`** only shows a popup; the game must still `SetStat`. It returns false if already unlocked or `cur >= max`.
- **Stat types:** INT (32-bit signed), FLOAT, AVGRATE (sliding window). **Options:** Increment Only, Max Change (per `SetStat` call), Min/Max, Default, Aggregated ([doc](https://partner.steamgames.com/doc/features/achievements)).
- **Achievement fields:** API name, localizable name/description, **Hidden** (absent from the Community page until earned), achieved/unachieved icon, and **Progress Stat** (Community progress bar; the achievement also **auto-unlocks when the stat reaches the target**).
- **Localization** is entered per language in Steamworks; API codes include `schinese`, `tchinese`, `english`, `japanese`, `koreana` (31 full-platform languages, [list](https://partner.steamgames.com/doc/store/localization/languages)). `GetAchievementDisplayAttribute("name"|"desc")` returns the user's language.
- **Icons.** Two per achievement. Steamworks accepts up to 256x256 and Valve recommends it ([announcement](https://steamcommunity.com/groups/steamworks/announcements/detail/1706232080103449103), via search snippet). Names and icons must be all-ages.
- **Count limit.** "By default, games are limited to 100 achievements at first" until the app reaches the Profile Features threshold ([achievements doc](https://partner.steamgames.com/doc/features/achievements); threshold defined in the [profile doc](https://partner.steamgames.com/doc/marketing/profile)).
- **Revocation.** Nothing automatic is documented. Only the app (`ClearAchievement`, `ResetAllStats`) or the dev console (`achievement_clear <appid> <name>`, `reset_all_stats <appid>`) removes them; there is no global wipe, hence Valve's "Version stat" pattern.
- **Offline/multi-machine.** Steam caches locally and syncs later; achievements merge, and for stats Steam picks "the set... that has had more progress". Valve says **do not keep your own on-disk stats cache**: conflicts look like reverted progress.
- **Testing.** Before release the Community page shows nothing; the app must display its own unlocks. **App ID 480 (Spacewar)** only has its own four achievements (`ACH_WIN_ONE_GAME`, `ACH_WIN_100_GAMES`, `ACH_TRAVEL_FAR_ACCUM`, `ACH_TRAVEL_FAR_SINGLE`) and stats: enough to smoke-test the plumbing, not our definitions. Our own App ID is required for real tests.

## 3. C. Valve policy for a gamified time-tracking product

- **Game vs Software.** Set in App Admin; Software covers audio production, design and photo editing ([doc](https://partner.steamgames.com/doc/store/application)). Onboarding rule: "We are primarily accepting games for distribution on Steam. Non-game software may be accepted for distribution if it fits into one of the following categories": Animation & Modeling, Audio/Video Production, Design & Illustration, Photo Editing, Educational & Tutorials, Finance & Accounting, Player Tools, SteamVR Tools ([onboarding](https://partner.steamgames.com/doc/gettingstarted/onboarding)). A practice tracker fits none cleanly. Valve's docs do not forbid achievements for Software, but profile features and trading cards are described only for "games" **[unverified for Software]**.
- **Evidence from the store** (Steam `appdetails`, 2026-10-04): every comparable is `type=game`: Spirit City: Lofi Sessions (Win+Mac, 15,284 recommendations, 34 achievements, Trading Cards, Cloud, Stats), FocusFlow Field (25 achievements), Hocus Focus (25), PacaPomo (22, F2P), Cozy Time (15), Habit Puzzles (13, Win+Mac), HABITKING RPG; even bare timers tagged "Utilities" (Unity Pomodoro, Pomodoro: Focus Timer) are `type=game`. Most are Windows-only, so Mac support differentiates. A [market study](https://opgamemarketing.substack.com/p/the-rise-of-productivity-games-on) found 34 such titles, 9 with 500+ reviews, 3 above $1M.
- **Achievement spam.** The 100 cap and profile gating exist to stop achievement-farming apps ([Kotaku 2018](https://kotaku.com/valve-adds-limits-to-steam-achievements-to-fight-rise-o-1826873740)). "Steam is learning about this game" is the older label for the same **Profile Features** gate: sales + engagement metrics, rechecked several times a day, excluding reviews, wishlists and playtime. It does not affect store visibility. Below it, achievements do not count toward players' totals and cannot be showcased; trading cards unlock after it.
- **Review triggers** ([review doc](https://partner.steamgames.com/doc/store/review_process)). Store: only features present at launch; capsules need a readable title/logo; at least 5 gameplay-only screenshots (1920x1080+), no marketing text; detailed description with no external links. Build: must launch on **every OS ticked**; **every Steam feature ticked must work**; in-game purchases must use Steam Wallet. Prohibited list includes advertising-based business models and content you do not own.
- **Fees/timeline.** [$100 per app](https://partner.steamgames.com/doc/gettingstarted/appfee), non-refundable, recouped after $1,000 adjusted gross revenue. Onboarding: identity, bank, tax (third-party check, 10-15 business days). Wait after payment: **21 days** per the [Onboarding doc](https://partner.steamgames.com/doc/gettingstarted/onboarding) vs **30 days** on the [Steam Direct page](https://partner.steamgames.com/steamdirect). Coming-soon page public for at least 2 weeks. Store and build reviews 3-5 business days each (plan 7); store page first; "review once, update any time".
- **AI disclosure.** The [content survey](https://partner.steamgames.com/doc/gettingstarted/contentsurvey) targets AI content "that ships with your game, and is consumed by players... artwork, sound, narrative, **localization**". AI efficiency tools are "not the focus of this section" (press dates the clarification to January 2026), so AI-assisted coding needs no disclosure; shipped AI art, audio or translated strings do.
- **Refunds/playtime.** [14 days and under 2 hours played](https://store.steampowered.com/steam_refunds/), software included. Steam counts the time the launched app is running **[unverified detail]**, so a timer app left open burns the refund window.
- **Naming.** No store title matches "I Wanna Be A Master" today, but "I Wanna Be..." is an established fangame genre and the search is noisy ([results](https://store.steampowered.com/api/storesearch/?term=I%20Wanna%20Be)).

## 4. D. Steam Cloud

- **Auto-Cloud** needs no code ([doc](https://partner.steamgames.com/doc/features/cloud)). A root path has Root, Subdirectory, Pattern (`*.json`), OS and Recursive. Roots: WinAppDataRoaming (`%USERPROFILE%\AppData\Roaming`), **MacAppSupport** (`~/Library/Application Support`), WinAppDataLocal/LocalLow, WinMyDocuments, MacHome/MacDocuments, Linux roots. `{64BitSteamID}` and `{Steam3AccountID}` substitute into subdirectories.
- **Cross-platform sync needs overrides.** Defaults sync per-OS only. Define **one Windows root plus Root Overrides** for macOS. Electron's `appData` is `%APPDATA%` on Windows and `~/Library/Application Support` on macOS ([Electron](https://www.electronjs.org/docs/latest/api/app)), a perfect fit.
- **Quotas** (per user per game): set byte quota and file count in Cloud Settings, then **Save and Publish**. Single write max 100 MiB; 256 MB degrades performance. Filenames up to 260 chars, valid on all OSes ([ISteamRemoteStorage](https://partner.steamgames.com/doc/api/ISteamRemoteStorage)).
- **Timing:** Steam syncs before launch and after exit; "smaller files work better"; split frequently changing from stable state so unchanged files are not re-uploaded.
- **API vs Auto-Cloud.** The API (`FileWrite/FileRead`, synchronous, blocks the SteamAPI) gives control over what is cloud-stored; Auto-Cloud suffices for plain files and needs no binding support.
- **Conflicts.** The Valve doc is silent. Observed behaviour: a client dialog with local vs cloud timestamps and sizes, user picks "Upload" or "Download" for the file set **[unverified]**. Design to avoid it.
- **Two machines.** Safe pattern: one **writer per file** (per-device, month-sharded append-only logs) merged in-app; avoid single-file JSON edited on both machines. Do not point the root at Chromium's `userData` (caches, LevelDB, lock files).
- Testing console commands: `testappcloudpaths <AppId>`; log in `<Steam>\logs\cloud_log.txt`; a developers-only mode exists for pre-release.

## 5. E. Rich Presence and toasts

- `SetRichPresence(key, value)`: up to **20 keys**, key <= 64 chars, value <= **256**; empty value deletes ([doc](https://partner.steamgames.com/doc/api/ISteamFriends)). `status` shows in "View Game Info"; `steam_display` names a localization token for the friends list and chat, and **if it is not a valid token nothing is displayed**. Missing token falls back to `english`, else nothing; a `%key%` substitution whose key is unset also hides the line.
- Token file (`"lang" { "english" { "tokens" { "#Status_Practicing" "Mastery: %hours% / 10,000 h" } } }`; the Enhanced Rich Presence page shows an equivalent `"Language"`/`"Tokens"` layout) is uploaded in Steamworks (Edit Steamworks Settings, Community, Rich Presence); several languages may share one upload and only the languages present are overwritten. Test at `steamcommunity.com/dev/testrichpresence` ([guide](https://partner.steamgames.com/doc/features/enhancedrichpresence)). One line only; long text truncates.
- steamworks.js exposes only `localplayer.setRichPresence` (no clear).
- **Toasts.** Unlock toasts (and `IndicateAchievementProgress`) are drawn by the overlay, so they will **not** appear where the overlay cannot hook (Electron on macOS). `SetOverlayNotificationPosition` defaults to bottom-right. Build our own in-app toast and treat Steam's as a bonus.

## 6. F. Shipping

- **SteamPipe.** Install the SDK's ContentBuilder; `steamcmd` for macOS lives in `builder_osx` (`chmod +x steamcmd; bash ./steamcmd.sh`, [uploading doc](https://partner.steamgames.com/doc/sdk/uploading)). One `app_build_<AppID>.vdf` (`AppID`, `Desc`, `ContentRoot`, `BuildOutput`, `SetLive`, `Depots`) references per-depot VDFs with `FileMapping`/`FileExclusion`. `SetLive` cannot target `default`. Use a dedicated build account with only "Edit App Metadata" and "Publish App Changes To Steam". CI: [game-ci/steam-deploy](https://github.com/game-ci/steam-deploy).
- **Depots.** One OS-specific depot each for Windows and macOS; the architecture selector is **32/64-bit only**, so macOS needs one **universal** depot **[unverified for 2026]**.
- **Launch options** (Installation, General): Windows `IWannaBeAMaster.exe`; macOS the bundle `X.app` ("app bundle format should be preferred").
- **macOS requirements.** [Platforms doc](https://partner.steamgames.com/doc/store/application/platforms): since 2019-10-14 new apps must be **64-bit and notarized**; tick "64 Bit Binaries Included" and "App Bundles Are Notarized" only once true. The [2019 announcement](https://steamcommunity.com/groups/steamworks/announcements/detail/3632639303428097613) only "suggests" notarization (conflict; notarize anyway). Entitlements: `com.apple.security.cs.disable-library-validation` and `com.apple.security.cs.allow-dyld-environment-variables`; **App Sandbox is incompatible**. Electron adds `allow-jit` and `allow-unsigned-executable-memory`. GodotSteam's (Aug 2026) [Mac guide](https://godotsteam.com/tutorials/mac_export/) says users still need these entitlements beyond Catalina, and that signing and notarization are "not strictly necessary as Steam essentially takes responsibility for the app it runs" **[unverified for current Gatekeeper]**. Steam not quarantining downloads is likewise **[unverified]**. Steam client needs macOS 12+ since 2025-10-15 ([MacRumors](https://www.macrumors.com/2025/08/06/steam-client-requires-macos-12-october-15/)); **Electron 44 (2026-08-25) needs macOS 13+** ([Electron 44](https://www.electronjs.org/blog/electron-44-0)).
- **Windows.** No signing requirement from Valve. SmartScreen reputation applies to files carrying Mark-of-the-Web, which Steam-delivered files are not known to carry **[unverified]**. Sign anyway (also reduces Defender false positives for Electron apps).
- **Linux/Steam Deck:** optional; Electron needs `--no-sandbox` under the Steam Runtime; skip v1.
- **Store assets** ([standard](https://partner.steamgames.com/doc/store/assets/standard), [library](https://partner.steamgames.com/doc/store/assets/libraryassets), [community](https://partner.steamgames.com/doc/store/assets/community)): header 920x430, small 462x174, main 1232x706, vertical 748x896, page background 1438x810 (optional), 5+ screenshots 1920x1080 (16:9; mark 4 all-ages), library capsule 600x900, library header 920x430, hero 3840x1240 (safe area 860x380, no text), logo 1280 w or 720 h transparent PNG, shortcut icon 256/512 ICO/PNG plus **Mac ICNS**, app icon 184x184 JPG, 5+ tags (up to 20), content survey, trailer (optional).
- **Release checklist:** pay fee, paperwork, create app, depots, packages and launch options; achievements/stats/cloud/rich presence published; store page, "Mark as ready for review"; build on `default`, ready for review; coming soon 2 weeks; green **Release App** button.

## 7. Unverified or conflicting items

- 21-day vs 30-day pre-release wait (Valve's own pages disagree).
- Notarization "required" (Platforms doc) vs "suggest" (2019 announcement); whether Steam sets `com.apple.quarantine` (secondary sources only).
- Cloud conflict dialog details (not in partner docs).
- Achievement icon formats and the 256x256 limit (announcement seen only via search snippet).
- SDK 1.59 date (2024-02-09) and its `InitFlat` attribution come from a search summary of Valve's post; `InitFlat` itself is verified in `steam_api.h`.
- The Kotaku 2018 article and the January 2026 AI-disclosure clarification date were read only via search snippets/press; Valve's own content-survey text was read directly.
- Steam playtime equals launched-process runtime (standard behaviour; the refund page only says "all time spent playing").
- Which exact SDK version `steamworks.js` 0.4.0 ships: inferred from the dylib signing date (2024-06-17) and interface versions, not stated by the package.
- Whether `SteamAPI_RestartAppIfNecessary` also returns false when the `SteamAppId` env var is set (ffi-node and steamworks-rs rely on it).
- Whether a separate arm64 macOS depot can be targeted in 2026 (docs show 32/64-bit only).
- Whether stat-driven auto-unlocks (Progress Stat) trigger the toast without `SetAchievement`.
- Whether `SteamAPI_Shutdown` ends the "in-game" status/playtime counting (needs a test).
- SmartScreen and Steam: no Valve statement; Steam-delivered files likely lack Mark-of-the-Web.
- Whether `steamcmd` on Apple Silicon (Rosetta) works for uploads on this Mac, and whether Linux `steamcmd` preserves macOS symlinks.

## 8. Recommendations for this project

1. **Positioning:** type **Game**; genres Casual/Simulation/Idle with RPG progression; the store page must show real game systems. Do not mark it Software.
2. **Start onboarding this week.** Critical path is about 6-8 weeks (tax check 10-15 business days, 21-30 day wait, 2 weeks coming soon). Develop against App ID 480 and a mock until our App ID exists.
3. **Steam port:** define a `SteamAdapter` interface (`init`, `isAvailable`, `unlock(id)`, `setStatInt(name, v)`, `storeStats`, `setRichPresence`, `language`, `shutdown`). Ship `MockSteamAdapter` (default for dev/CI/tests, persists to a JSON file) and `RealSteamAdapter`, loaded lazily, wrapped in try/catch, main process only, exposed to the renderer via IPC with `contextIsolation: true`.
4. **Real binding:** pin `steamworks.js@0.4.0` or `@pipelab/steamworks.js@0.12.2` (identical API; decide in the spike by testing `init(480)`, `activate`, and packaged arm64+x64 builds on Electron 44). Keep `steamworks-ffi-node` as the escape hatch if we need `IndicateAchievementProgress`, FLOAT stats or SDK 1.65 features. Vendor the exact tarball hash.
5. **Overlay:** off in v1. Optionally add a Windows-only experimental flag later (`in-process-gpu`; mind constant repaint CPU cost).
6. **Achievement set (<= ~60, under the 100 cap).** Hours ladder: 1, 10, 25, 50, 100, 250, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000 (these are any-skill totals). Streak ladder: 3, 7, 14, 30, 60, 100, 200, 300, 365, 500, 730, 1000. Plus per-skill "any single skill reaches N h", sub-goal completion, custom-benchmark counts. **User-defined benchmarks cannot map 1:1** to Steam achievements (they are fixed in Steamworks): use generic ones such as "complete your 1st/10th/50th custom benchmark".
7. **Stats:** `TOTAL_MINUTES` (INT, Increment Only), `BEST_STREAK_DAYS` (INT, Increment Only), `MAX_SKILL_MINUTES`, `CUSTOM_BENCHMARKS_DONE`; set **Progress Stat** on hour/streak achievements so Steam auto-unlocks. 10,000 h = 600,000 min fits INT. Derive stats from an append-only lifetime counter, never from live goal data (users delete goals).
8. **`StoreStats` cadence:** immediately on milestone (toast needs it); otherwise at session end, at most every 5 minutes, and at quit.
9. **Cloud:** Auto-Cloud; `app.setPath('userData', <appData>/IWannaBeAMaster)` frozen identically on both OSes; saves under `userData/cloud/*.json`; Root = WinAppDataRoaming, Subdirectory `IWannaBeAMaster/cloud`, Pattern `*.json`, Override macOS = MacAppSupport; per-device month-sharded session logs; quota about 100 MB and 1000 files.
10. **Rich Presence:** opt-in; show category and hours, not free-text skill names; tokens in `english` and `schinese` at minimum.
11. **Build/ship:** electron-builder, Windows x64 + macOS **universal**, `asarUnpack` for `*.node` and `libsteam_api.*`; hardened runtime, entitlements in both `entitlements` and `entitlementsInherit` plists; Developer ID sign and notarize; build and upload the macOS depot **on macOS** via `steamcmd`; no updater in Steam builds. Minimum macOS 13.
12. **Compliance:** declare AI-generated art/audio/**machine-translated UI strings** in the content survey; keep store claims equal to implemented features.

Example build script (one app, two depots):

```
"AppBuild" { "AppID" "<APPID>" "Desc" "ci" "ContentRoot" "../content/" "BuildOutput" "../output/"
  "SetLive" "beta"
  "Depots" { "<DEPOT_WIN>" { "FileMapping" { "LocalPath" "win/*" "DepotPath" "." "recursive" "1" } }
             "<DEPOT_MAC>" { "FileMapping" { "LocalPath" "mac/*" "DepotPath" "." "recursive" "1" } } } }
```

## 9. Gotchas implementers must know

1. `.node` and `libsteam_api` are a **matched pair**; do not mix SDK versions.
2. Native files cannot load from `app.asar`: unpack `.node` and dylib/DLL (and `koffi` + `@koromix/**` if using ffi-node).
3. Every Mach-O in the bundle (`.node`, `.dylib`, helpers) must be Developer-ID signed with hardened runtime; the bundled `.node` is only ad hoc signed. Helper processes need the same entitlements (`entitlementsInherit`) or Steam init or overlay injection fails ([#123](https://github.com/ceifa/steamworks.js/issues/123): Apple Silicon fails without `disable-library-validation`).
4. **Never upload the macOS build from Windows or the GUI tool**: framework symlinks become tiny files and the app dies with "Library not loaded: @rpath/Electron Framework" ([#194](https://github.com/ceifa/steamworks.js/issues/194), [electron-builder #5767](https://github.com/electron-userland/electron-builder/issues/5767)). Use `steamcmd`; unzip with macOS tools; verify by installing a beta-branch build on a Mac.
5. Call `RestartAppIfNecessary` before any window or graphics device; skip it when unpackaged or when `steam_appid.txt` is present. Do not ship `steam_appid.txt`.
6. Run Steam and the app as the **same OS user**, not elevated.
7. Achievements and stats are fixed per App ID, must be **published** before API calls return true, and cannot be created at runtime.
8. Increment-only stats may only grow (Valve does not document what happens to a lower write): read the current value before writing.
9. Never wire a user-facing "reset progress" button to `ResetAllStats`/`ClearAchievement`.
10. `StoreStats` is rate-limited; batch; Steam retries at exit.
11. A 100-hour-step ladder alone equals the 100-achievement cap.
12. No Steam overlay toast in Electron on macOS: keep in-app toasts, and do not advertise overlay support.
13. Steam counts the launched process's runtime as playtime (standard behaviour, see section 7). macOS Electron apps stay alive after the last window closes by default; quit on `window-all-closed` (or show a tray deliberately). Explain on the store page that Steam hours are not practice hours.
14. Cloud syncs only before launch and after exit; never put Chromium caches under the Cloud root; the `steam_autocloud.vdf` file in the synced folder is Steam's, not ours.
15. Rich Presence shows nothing unless the token file is uploaded and published and `steam_display` is a valid token; friends can see it, so make it opt-in.
16. Use `currentGameLanguage()` (`schinese`, etc.) as the default UI language; localize achievement text in Steamworks too.
17. Disable `electron-updater` in Steam builds; Steam delivers updates.
18. Steam review fails builds that crash on any ticked OS or advertise unimplemented Steam features.
19. Add macOS ICNS in "Mac Icon" or shortcuts show a Steam logo.
20. The SteamCMD macOS bootstrap binary is x86_64-only (checked with `lipo`; it self-updates on first run), so Apple Silicon needs Rosetta. Rosetta is present on the dev Mac; a real upload has not been exercised.
