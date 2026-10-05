# Signing and notarization (PLAN 11.3)

## macOS

Developer ID Application certificate, hardened runtime, notarization and stapling. Entitlements (`build/entitlements.mac.plist`): `allow-jit`, `allow-unsigned-executable-memory`, `disable-library-validation`, `allow-dyld-environment-variables`; no App Sandbox. Minimum macOS 13. Notarize even though one Valve page only suggests it.

1. Join the Apple Developer Program; create a "Developer ID Application" certificate and install it in the login keychain (`security find-identity -v -p codesigning`).
2. Create an App Store Connect API key (`AuthKey_<id>.p8`) or an app-specific password.
3. Set `CSC_NAME="Developer ID Application: <Name> (<TEAMID>)"` and either `APPLE_API_KEY=<path to .p8>`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`, or `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.
4. `node scripts/release/build-mac-release.mjs` builds with `IWBAM_RELEASE=1`, runs the release `check:bundle`, packs the universal app signed with `-c.mac.identity` and `-c.mac.notarize=true` (electron-builder also signs the third-party `.node` files and `libsteam_api.dylib`), then runs `pack-verify`, `codesign --verify --deep --strict`, `xcrun stapler validate` and `spctl --assess`.

The default `electron-builder.yml` signs ad hoc (`identity: '-'`) because flipping fuses breaks the stock seal and an unsealed arm64 app is killed at launch. Do not zip, copy through Finder or upload from Windows: symlinks inside the frameworks are flattened. Keep certificates and keys out of the repository; in CI they are secrets.

Troubleshooting: "Library not loaded: Electron Framework" means flattened symlinks; "app is damaged" means an unsigned or modified bundle; a notarization rejection log is printed by `xcrun notarytool log <id>`.

## Windows

Unsigned in 1.0 (Valve requires none). Expect SmartScreen to be quiet for Steam installs. If a certificate is bought later, add `win.signtoolOptions` and keep the key in a secret store.
