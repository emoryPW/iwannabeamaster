# Privacy (English)

> draft: the owner confirms the developer name and, if Steamworks asks for a privacy policy URL, hosts this page (docs/release/HANDOFF.md). The Simplified Chinese version is `PRIVACY.zh-CN.md`. Both match the in-game page "The honest page" (`honest.json`, key `privacy`).

**I Wanna Be A Master** keeps your practice data on your own computer.

## What the game collects

Nothing. There are no accounts, no sign-in, no analytics, no crash reporting and no advertising. The developer receives no data from the game.

## Network use

The game makes no network connections of its own. The only outside contact is Steam, through the Steamworks client you already run:

- When Steam is running, the game tells Steam which achievements you unlocked and the totals behind them (five numbers: best streak, practice days and similar counters). Steam handles these under its own privacy policy.
- If Steam Cloud is on for your account and for this game, Steam copies your save files between your own computers.
- The game opens a web page only when you click a link, and only on `store.steampowered.com` or `steamcommunity.com`, in your normal browser.
- Without Steam the game starts in offline mode and works the same, minus achievements and Cloud.

## What is stored on your computer

The game folder is `IWannaBeAMaster` inside your application data folder:

| What                                                                | Windows                              | macOS                                                    |
| ------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------- |
| Save files (`saves/save-*.json`: goals, sessions, notes, settings)  | `%APPDATA%\IWannaBeAMaster\saves`    | `~/Library/Application Support/IWannaBeAMaster/saves`    |
| Automatic backups (`backups/`) and damaged-file copies (`corrupt/`) | `%APPDATA%\IWannaBeAMaster\`         | `~/Library/Application Support/IWannaBeAMaster/`         |
| Logs (`logs/app.log`, three rotating files of about 1 MB)           | `%APPDATA%\IWannaBeAMaster\logs`     | `~/Library/Application Support/IWannaBeAMaster/logs`     |
| Browser engine cache (`chromium/`)                                  | `%APPDATA%\IWannaBeAMaster\chromium` | `~/Library/Application Support/IWannaBeAMaster/chromium` |

Logs hold technical messages (for example that a file could not be read). They stay on your computer; the About page has a button that opens the folder, in case you want to send one with a bug report.

## Steam Cloud copy

Only the save files (`save-*.json`) are synced, in the Steam Cloud folder of this game. You can switch Steam Cloud off for this game in the Steam client (right-click the game, Properties, General).

## Your data, your control

- **Export:** Settings, Data, exports your full save (JSON) or your sessions and goals (CSV).
- **Delete:** quit the game, then delete the `IWannaBeAMaster` folder shown above. To remove the Steam Cloud copy too, switch Cloud off for the game in Steam and delete the remote files from your Steam account's cloud storage page, or uninstall and remove the game's Cloud data there. Unlocked achievements live in your Steam account; the game has no way to reset them.
- **Uninstalling** the game from Steam does not delete the folder above; delete it by hand.

## Children and contact

The game has no online features, no chat and no purchases. Contact for privacy questions: [owner: add the support e-mail or Steam community hub link before release].
