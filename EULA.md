# End-user licence agreement (placeholder)

> **DRAFT PLACEHOLDER. The owner must replace this file with final terms before release.** It is not legal advice and
> is not a finished agreement. The text below is only a plain statement of how the project is licensed today; no
> warranty, liability or governing-law terms have been written, on purpose.

## Status

- **Game code and art:** all rights reserved by the owner (`"license": "UNLICENSED"` in `package.json`). The source is
  not offered under an open source licence.
- **Third-party material** keeps its own licence and ships with the game: the fonts (SIL Open Font License 1.1), the
  icons from game-icons.net (CC BY 3.0, authors on the About page) and the bundled libraries (MIT and ISC). The texts
  are in `Resources/licenses/` (macOS) or `resources/licenses/` (Windows), including `THIRD-PARTY-NOTICES.txt`.
  Electron and Chromium licence files ship next to the executable.
- **Steam:** the game is distributed through Steam, whose Subscriber Agreement applies to your purchase.

## To finalise (owner)

1. Name the legal licensor (person or company) and the copyright year. `electron-builder.yml` (`copyright`) and
   `package.json` (`author`) still hold working names.
2. Decide whether to use Valve's standard Steam EULA, or to write or buy custom terms, and have a lawyer review them
   for the countries you sell in. Steamworks asks for an EULA link only if you use custom terms.
3. Replace this file, and mention it on the store page if it is custom.
