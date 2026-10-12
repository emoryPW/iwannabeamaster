# Handoff runbook for the owner

One ordered list of everything only a human can do to ship **I Wanna Be A Master 1.0.0**. Do the steps in order; each has its inputs, the exact commands, the output to expect and a hands-on time estimate (waiting time is listed separately). `docs/release/CHECKLIST.md` is the status table of what is already done. Reference docs: STEAMWORKS.md, SIGNING.md, WINDOWS.md, `docs/dev/PACKAGING.md`, `steam/README.md`.

**Irreversible once published:** the App ID, the folder name `IWannaBeAMaster`, the Cloud path, achievement API names and (after Publish) their texts. Settle step 1 and step 6 first. Never claim a native review that did not happen.

Run all commands from the repository root on the Mac. Every packaging command writes `dist/` (about 520 MB for the universal app); delete `dist/` and `out/` when you are done.

## Overview

| #   | Step                                          | Hands-on        | Waiting                   |
| --- | --------------------------------------------- | --------------- | ------------------------- |
| 1   | Decisions and accounts (Steamworks, Apple)    | 2 h             | 10 to 15 business days    |
| 2   | Create the app, App ID into the repo          | 30 min          | none                      |
| 3   | Final legal and metadata strings              | 30 min          | none                      |
| 4   | Steamworks app setup (Cloud, depots, options) | 1 to 2 h        | none                      |
| 5   | Enter 5 stats and 93 achievements             | 6 to 8 h        | none                      |
| 6   | Native Simplified Chinese review              | reviewer's time | days                      |
| 7   | Store page, capsules, screenshots, survey     | 3 to 4 h        | review about 7 days       |
| 8   | Build and sign the macOS app                  | 1 h             | notarization 5 to 60 min  |
| 9   | Build the Windows app                         | 20 min          | none                      |
| 10  | Windows 11 smoke tests on real hardware       | 2 to 3 h        | none                      |
| 11  | IME, scaling, 1440p and 4K checks             | 1 to 2 h        | none                      |
| 12  | Quiet-machine CPU check                       | 30 min          | none                      |
| 13  | Upload to the `beta` branch and test          | 2 h             | none                      |
| 14  | Submit, Coming Soon, release                  | 1 h             | about 7 days plus 2 weeks |
| 15  | After release                                 | 1 h             | none                      |

## CI on GitHub (before merging)

`.github/workflows/ci.yml` has three jobs:

- **Checks (ubuntu):** typecheck, lint, format check, unit tests including the art freshness checks (these need the Playwright Chromium shell, which the job installs), the time-zone run, i18n, build, bundle check and Steam export.
- **Package (macOS):** selftest, arm64 and universal packages, and pack-verify.
- **Package (Windows):** selftest, the unpacked app and pack-verify.

The workflow runs on pushes to `main`, on pull requests and by hand. For PR #1 GitHub started no `pull_request` run, although the trigger is in the file on both branches and Actions are enabled. The cause is on the GitHub side. Check:

- Settings > Actions > General;
- the Actions spending limit and minutes under Billing. Private repositories use paid minutes, and macOS minutes count ten times.

Until then, start CI by hand and wait for all three jobs to pass before you merge:

```
gh workflow run CI -R emoryPW/iwannabeamaster --ref redesign/pixel-quest
gh run watch -R emoryPW/iwannabeamaster
```

## 1. Decisions and accounts

**Inputs:** a legal name or company, a bank account, tax identity, a credit card for the fee, an Apple ID.

1. Steamworks partner account (https://partner.steamgames.com): pay the **$100 app fee**, complete identity, bank and tax. Allow **10 to 15 business days**. The fee is per app and is recouped after $1,000 of sales.
2. Apple Developer Program (https://developer.apple.com/programs/, $99 a year): needed for the Developer ID certificate and notarization (SIGNING.md). Approval takes one to two days.
3. Trademark search for the name (the subtitle keeps it apart from the _I Wanna Be the Guy_ fangames). Decide the developer or company name.
4. Decide the open items listed in CHECKLIST.md "Owner decisions": price ($9.99 planned), demo timing (decide by 15 Dec; Next Fest 22 Feb to 1 Mar 2027 needs registration by 10 Jan 2027), privacy URL, merge of `redesign/pixel-quest` into `main`.
5. **Look at the art once.** The app icon, the store capsules and the 93 achievement icon pairs were regenerated in the Pixel Quest style. (The 18 in-game-only streak rungs have no icon.) Icons can be re-uploaded later; achievement texts and API names cannot.

Done when: you can log in to Steamworks, Apple shows an active membership, and the developer name is fixed.

## 2. Create the app and set the App ID

**Inputs:** Steamworks login.

1. Steamworks: Create a new app, type **Game**. Note the App ID. If you want a demo, create the demo app later.
2. Edit `steam/app-ids.json`: `{ "dev": 480, "full": <APP_ID>, "demo": 0 }`. Keep `dev` at 480. Commit it.
3. With the Steam client running and logged in:

```
npm run steam:smoke
```

Expected: a line with the init result, language and server time (App ID 480, the dev ID, unless `IWBAM_STEAM_APP_ID` is set to yours). Closed Steam prints `unavailable` and exits 0.

4. Prove the release build accepts the ID:

```
IWBAM_RELEASE=1 npm run build && npm run check:bundle -- --release && rm -rf out
```

Expected: ends with a passing bundle check and no line `release App ID for edition full is 0`. (On Windows PowerShell set `$env:IWBAM_RELEASE=1` first; this runbook assumes the Mac.)

Time: 30 min. Done when the release bundle check passes.

## 3. Final legal and metadata strings

1. `EULA.md` is a **placeholder**: replace it with final terms or Valve's standard EULA decision (see its "To finalise" list).
2. Set the real developer name: `package.json` (`author`, `homepage` to the store page URL once it exists) and `electron-builder.yml` (`copyright`). These are one-line edits.
3. Fill the contact placeholder in `docs/release/PRIVACY.md` and `PRIVACY.zh-CN.md`. If Steamworks asks for a privacy URL, host those pages and enter the link. The text matches the in-game honest page; do not change the facts without checking the game.
4. Regenerate the licence notices only if dependencies change: `node scripts/gen-third-party-notices.mjs` (the packaged app ships it).

Time: 30 min.

## 4. Steamworks app setup

Follow STEAMWORKS.md section 3. In short:

- **Cloud:** enable Steam Cloud; Auto-Cloud Root `WinAppDataRoaming`, subdirectory `IWannaBeAMaster/saves`, pattern `save-*.json`, not recursive; Root Override for macOS: `MacAppSupport`, same subdirectory. Quota 100 MB and 50 files.
- **Redistributables:** tick Visual C++ 2015-2022.
- **Depots:** one Windows 64-bit depot and one macOS (universal) depot. Defaults assumed by the templates: App ID + 1 (Windows) and + 2 (macOS). If yours differ set `STEAM_DEPOT_WIN` and `STEAM_DEPOT_MAC` in the shell for steps 8 to 13.
- **Launch options:** `I Wanna Be A Master.exe` (Windows), `I Wanna Be A Master.app` (macOS). Upload the Mac icon (the app icon, from `build/icon.png`). Tick "App Bundles Are Notarized" only after step 8 succeeds.
- Check how the depots render (no upload yet):

```
STEAM_APP_ID=<APP_ID> node scripts/release/render-vdf.mjs
```

Expected: it prints the `app_build.vdf` path under `dist-steam/vdf/`; open the three `.vdf` files and check the App ID, depot IDs and content roots (`dist/mac-universal`, `dist/win-unpacked`). The branch is never `default`. `dist-steam/` is git-ignored.

Time: 1 to 2 h.

## 5. Enter 5 stats and 93 achievements

Steamworks has no bulk import. Texts are final after Publish, so finish step 6 for the Chinese achievement texts first, or accept the AI text.

```
npm run steam:export
```

Expected output: `93 achievements, 18 in-game only, cap 100; 5 stats`. It writes `dist-steam/achievements.csv` and `.json` (API name, English and `schinese` name and description, hidden flag, bound stat, icon names) and `dist-steam/stats.csv` and `.json`.

1. Create the **5 stats** exactly as listed: type INT, Increment Only, no Max Change, default 0.
2. Create the **93 achievements** from the sheet. Upload `steam/art/achievements/<icon>.png` and `<icon>_locked.png` for each row (256x256). Bind each progress stat and mark the hidden rows hidden.
3. Read the sheet once more in both languages: no "missed day" wording; the practice badges and the 18 long-streak rungs are **not** entered.
4. **Publish.** Unpublished definitions make every call return false.

Time: **6 to 8 h** (most of a day).

## 6. Native Simplified Chinese review

**Input:** a native Simplified Chinese reader and `docs/release/zh-CN-review.csv` (1,571 rows plus the header line; columns key, EN, ZH, where used; `node scripts/export-copy.mjs --check` keeps it current).

1. They review every row; open decisions: the material name 大师 versus the rank 大师 (`docs/design/pixel-quest/MATERIAL-LADDER.zh-CN.md`, last section) and the zh-CN percent: the game now writes it without a space (`51.6%`, also in `mastery:node`, `stats` and the scale options); confirm that reads right.
2. Apply the corrections to `src/shared/locales/zh-CN/*.json`, then `npm run check:i18n` and `npm run steam:export` again.
3. Choose the bracketed AI-disclosure statements in both store pages and in the content survey. **Without a reviewer, disclose AI localization.**

Time: reviewer's days; your part 1 h.

## 7. Store page

**Inputs:** `docs/release/store-page.en.md` and `.zh-CN.md` (drafts), `docs/release/screenshots.md`, `steam/art/store/` (capsules, logo, 16 screenshots in `screenshots/`).

1. Paste the descriptions, tags, FAQ and system requirements. Keep "93" for Steam achievements (111 is the in-game total). Resolve every bracket and read the "Review reminders" at the end of each page.
2. Upload the capsules and logo (header 920x430, small 462x174, main 1232x706, vertical 748x896, library capsule 600x900, library hero 3840x1240, logo 1280 wide; the 184x184 community icon `steam/art/community-icon.jpg` goes under the community assets) and the English set of screenshots to the English page, the Chinese set to the Chinese page. Check the capsule art shows the Pixel Quest look and the title is readable at 462x174 (CHECKLIST.md, art table).
3. Optionally add a screenshot or two of the other skins; the shipped set shows only Pixel Quest.
4. Fill the **content survey** from the drafts in the store pages (all-ages, no gambling). Disclose AI localization as decided in step 6.
5. Set the price ($9.99), the AI-disclosure, the privacy URL if required.

Time: 3 to 4 h. Valve's store review takes about **7 business days** per submission, and the page must be Coming Soon for **2 weeks or more** before release.

## 8. Build and sign the macOS app

**Inputs:** Developer ID Application certificate in the login keychain, either an App Store Connect API key (`APPLE_API_KEY` path to `.p8`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`) or `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`; Rosetta installed (`softwareupdate --install-rosetta --agree-to-license`); the real App ID (step 2). Details: SIGNING.md.

```
security find-identity -v -p codesigning
export CSC_NAME="Developer ID Application: <Name> (<TEAMID>)"
export APPLE_API_KEY=/path/AuthKey_<id>.p8 APPLE_API_KEY_ID=<id> APPLE_API_ISSUER=<issuer>
node scripts/release/build-mac-release.mjs
```

Expected: the steps `build (release)`, `check:bundle (release)`, `electron-builder (universal, sign, notarize)`, `pack-verify`, `codesign --verify`, `stapler validate` and `Gatekeeper assessment` all pass, ending with `build-mac-release: ok. Upload with scripts/release/upload-mac.sh`. The result is `dist/mac-universal/`. Missing variables print `build-mac-release: missing ...`.

Do not zip or copy the app through Finder (framework symlinks get flattened). Time: 1 h hands-on, notarization waits 5 to 60 minutes.

## 9. Build the Windows app

```
npm run dist:win
npm run pack:verify -- win
```

Expected: `dist/win-unpacked/` and a `pack-verify win ok` line (the Windows selftest is skipped on a Mac). It is cross-built without wine and unsigned (Valve requires no signature; SmartScreen is normally quiet for Steam installs).

Time: 20 min.

## 10. Windows 11 smoke tests (real hardware)

**Inputs:** a Windows 11 x64 PC or VM and a copy of `dist/win-unpacked/` (copy as a zip over the network; this is fine for the Windows folder). Install the Visual C++ 2015-2022 x64 redistributable on a bare machine. WINDOWS.md has the PowerShell commands.

1. Start `I Wanna Be A Master.exe`: the window opens and shows the app (not blank).
2. Selftest from PowerShell:

```
$env:IWBAM_SELFTEST = "1"; $env:IWBAM_USER_DATA = "$env:TEMP\iwbam-st"
Start-Process -Wait -NoNewWindow ".\I Wanna Be A Master.exe" -RedirectStandardOutput st.txt
Select-String SELFTEST st.txt
```

Expected: a final line `SELFTEST {"name":"done","ok":true}`.

3. Start a timer, close the window: the process exits (Steam counts process time) and the save exists under `%APPDATA%\IWannaBeAMaster\saves`.
4. Without Steam running the game starts in offline mode.
5. In the file properties and in Task Manager the app shows the pixel hero icon (not the old bonsai).

Time: 1 h. Record the results in CHECKLIST.md.

## 11. IME, scaling and display checks

On the Windows PC (and the IME item once on the Mac with the Pinyin input source):

- **Chinese IME (Microsoft Pinyin):** in a title field type `wo xiang cheng wei da shi`; the candidate window shows at the caret, Space or a number picks a candidate, Enter while composing does not submit, Esc cancels only the composition, Backspace edits it; the saved text `我想成为大师` is shown after restart. Repeat in the note, search and manual-entry fields, with the pixel skin (Fusion Pixel: the composed text keeps its baseline) and with Readable text on.
- **Display scaling 125 % and 150 %:** walk every screen (the 13 routes: Home, Plan, Masteries, a mastery page, Benchmarks, Achievements, Stats, Log, Settings, Honest page, About, Onboarding, Results; plus the dialogs and the timer) at 960x640 and larger; nothing clipped, targets reachable, focus ring visible on the mastery-tree nodes; frames not blurred, digits aligned. At 150 % the default window is the Medium layout.
- **1440p and 4K:** look at Home, Mastery and Achievements at 2560x1440 and 3840x2160; decide if the sides of the stage (it stops growing at about 1580 px) look acceptable.
- **Screen reader pass:** VoiceOver (Mac) or Narrator/NVDA (Windows): tab order on Home, a mastery, Plan, Stats, Settings; progress bars and badges read sensibly.
- **Other skins:** open each of the five looks once on Windows.

Time: 1 to 2 h.

## 12. Quiet-machine CPU check

Close other apps (load under 1) on the Mac, then run three times:

```
node scripts/measure-idle.mjs --scenarios 'home,route:home?demo=1,flashy'
```

Expected: median of `home` under 3 % CPU (2.79 % was measured on a loaded machine), `flashy` at most about 0.5 points above `route:home?demo=1`. The script needs `ps`, so on Windows watch the renderer in Task Manager on Home (flame lit) and with the window minimised (budget under 3 %). Also minimise the packaged app for a minute and confirm near-idle CPU.

Time: 30 min. Record the numbers in `docs/dev/PERF.md`.

## 13. Upload to `beta` and test

**Inputs:** the Steamworks builder account, `steamcmd` (x86_64, runs under Rosetta; `brew install steamcmd`), `dist/mac-universal` and `dist/win-unpacked` both built in release mode (steps 8 and 9), a `beta` branch created in Steamworks.

```
STEAM_USER=<builder account> scripts/release/upload-mac.sh beta
```

Expected: Steam Guard prompt, then steamcmd lists both depots uploaded and the build live on `beta`. The script refuses a non-release build (the mac app must report `"release":true`, `check-bundle --release` must pass on both depots). Then `rm -rf dist out dist-steam`.

Test from `beta` on a clean Mac and a Windows 11 PC: launch from Steam, unlock an achievement (the real Steam dot and toast; also see whether the Steam overlay opens, which is not promised, see WINDOWS.md), offline play then online sync, force-quit with a running timer and reopen, Cloud sync between the two machines, the process ends when the window closes. To repeat unlock tests use the Steam console: `reset_all_stats <appid>`, `achievement_clear <appid> <API_NAME>`, and delete the local save and Cloud copy. The app has no reset code (never add one). Also run the packaged mac app once on a second Mac to check Gatekeeper.

Time: 2 h.

## 14. Submit, Coming Soon, release

1. Submit the store page and the build for review (about **7 business days** each). Coming Soon stays public **2 weeks or more**.
2. Post `docs/release/RELEASE-NOTES.en.md` and `.zh-CN.md` as the launch announcement (resolve the brackets first).
3. Merge `redesign/pixel-quest` into `main`, tag `v1.0.0` (the Steam build description is `v<version>+<sha>`).
4. Set the `beta` build live on `default` in the Steamworks UI (a script cannot set `default`) and press **Release**.

Time: 1 h hands-on.

## 15. After release

- v1.0.1 for first fixes, v1.1 with the free demo (decide by 15 Dec; Next Fest registration by 10 Jan 2027).
- Optional: Windows code-signing certificate, a trailer, Steam Deck declaration, and lifting the 100-achievement cap (STEAMWORKS.md section 4; icons for the 18 streak rungs STREAK_1500 to STREAK_10000 do not exist yet and must be generated first).
