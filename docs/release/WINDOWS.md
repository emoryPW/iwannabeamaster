# Windows (95% of Steam users, never run on the dev Mac)

The Windows folder is cross-built on a Mac (`npm run pack:win`, `dist/win-unpacked/`) or natively on `windows-latest` in CI. `pack-verify win` checks the structure (unpacked `steamworks.js/dist/win64` addon and `steam_api64.dll`, `locales/en-US.pak` and `zh-CN.pak`, fuses) and on a Windows host also runs the packaged selftest.

## Needs on the machine

- Windows 11 x64 (a VM is fine) and a copy of `dist/win-unpacked/`, or the CI artifact `win-unpacked`.
- Visual C++ 2015-2022 x64 redistributable (the Steamworks redistributables panel installs it for players; install it manually for a bare machine). "The specified module could not be found" at start-up means it is missing.

## Smoke tests (a first one on any Windows 11 machine, a second one on the release build)

1. Start `I Wanna Be A Master.exe`. The window opens (not blank) and shows the app.
2. From PowerShell run the selftest and expect a final `SELFTEST {"name":"done","ok":true}` line:
   ```
   $env:IWBAM_SELFTEST = "1"; $env:IWBAM_USER_DATA = "$env:TEMP\iwbam-st"
   Start-Process -Wait -NoNewWindow ".\I Wanna Be A Master.exe" -RedirectStandardOutput st.txt
   Select-String SELFTEST st.txt
   ```
3. Chinese IME: see docs/release/CHECKLIST.md (manual IME check).
4. Start a timer, close the window: the process must exit (Steam counts process time), and the save file exists under `%APPDATA%\IWannaBeAMaster\saves`.

Without Steam running the app must start in offline mode (Steam init fails gracefully). With Steam running and the real App ID, the Steam overlay does not work reliably with Electron; the game draws its own achievement toasts.
