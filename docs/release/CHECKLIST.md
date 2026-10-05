# Release checklist for the human (PLAN 15)

Check items off in order. Irreversible after release: the App ID, the folder name `IWannaBeAMaster`, the Cloud path, achievement API names and, once published, their texts. Confirm the final developer or company name first; `RULES` must be final before the Steamworks entry.

## 1. Today

- [ ] Steamworks account, $100 fee, identity, bank, tax.
- [ ] Apple Developer Program (docs/release/SIGNING.md); trademark search; a Windows 11 PC or VM.
- [ ] Create the app (type Game); put its App ID in `steam/app-ids.json` (`full`). Run `npm run steam:smoke` with Steam open.
- [ ] **Windows smoke 1** (after wave 1) and **smoke 2** (after T22): copy the `pack:win` folder to Windows (docs/release/WINDOWS.md): window opens, selftest passes, Chinese typing works.

## 2. Configure Steamworks (docs/release/STEAMWORKS.md)

- [ ] With `RULES` final, `npm run steam:export` (93 rows, 5 stats). Enter the 5 stats and 93 achievements by hand (most of a day), upload icons from `steam/art/achievements/`, bind progress stats, mark 5 hidden, **Publish**.
- [ ] Cloud (Auto-Cloud, Root Override), VC++ redistributable, depots (Windows 64-bit, universal macOS), launch options, Mac icon.

## 3. Language

- [ ] Proofread `docs/release/zh-CN-review.csv`; a native editor reviews it before launch, otherwise disclose AI localization on the store page.
- [ ] **Manual Chinese IME check on Windows** (Microsoft Pinyin): in a title field type `wo xiang cheng wei da shi`, confirm composition shows the candidate window, Space/number picks a candidate, Enter while composing does not submit the form, Esc cancels composition only, Backspace edits the composition; the committed text `我想成为大师` is saved and shown after restart. Repeat in the note, search and manual-entry fields.

## 4. Build

- [ ] Set the real App ID, then `npm run dist:win` and `node scripts/release/build-mac-release.mjs` (sign, notarize, staple); `npm run check:bundle` is run in release mode by the script (run it with `IWBAM_RELEASE=1` for Windows).
- [ ] `npm run pack:verify -- win` and `-- mac-universal`. Keep `dist/` until the upload is done.
- [ ] Upload both depots to `beta` from the Mac: `STEAM_USER=<account> scripts/release/upload-mac.sh beta`. The script refuses a build that is not a release build (the mac app's selftest must report `"release":true`, and `check-bundle --release` must pass on the app.asar of both depots). Only then `rm -rf dist out`.

## 5. Test from `beta`

On a clean Mac and a Windows 11 PC:

- [ ] Launch from Steam; unlock achievements; offline play then online sync; force-quit with a running timer and reopen; Cloud sync between machines; quit when the window closes.
- [ ] To repeat unlock tests, use the Steam console: `reset_all_stats <appid>` resets stats and achievements; `achievement_clear <appid> <API_NAME>` clears one. Also delete the local save (Windows `%APPDATA%\IWannaBeAMaster\saves`, macOS `~/Library/Application Support/IWannaBeAMaster/saves`) and the Steam Cloud copy. The app has no reset code (never add one).

## 6. Store page and release

- [ ] Store page (assets per research-1 section 6; T25 drafts and capsule candidates if it ran), content survey, prices ($9.99; demo decision by 15 Dec).
- [ ] Submit the page and the build (about 7 business days each); Coming Soon public for 2+ weeks; Release; then v1.0.1 and v1.1 with the demo.

## 7. Later

- [ ] Lift the achievement cap once Steamworks allows more than 100 (docs/release/STEAMWORKS.md section 4).
