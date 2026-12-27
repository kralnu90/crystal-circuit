# Crystal Circuit apps (Android, Windows, Mac and Linux)

One game, everywhere: the website (the repo root, unchanged), an Android app, and one desktop app built for Windows, Mac and Linux. The apps are
thin wrappers that carry a copy of the website inside them, so there is still only one codebase: `index.html`.

| | Android | Windows | Mac | Linux |
|---|---|---|---|---|
| Folder | `apps/android` (Capacitor 8) | `apps/desktop` (Electron 45) | `apps/desktop` | `apps/desktop` |
| Files | `crystal-circuit-vX.Y.Z.apk` | `…-windows-x64-setup.exe` | `…-mac-universal.dmg` | `…-linux-amd64.deb`, `…-linux-x86_64.AppImage` |
| Needs | Android 7.0+ | Windows 10 or 11, 64-bit | macOS 13+, Apple silicon or Intel | x86_64 Linux (AppImage: FUSE 2) |
| Size | about 17 MB | about 123 MB | about 185 MB (both processors in one) | about 115 MB each |
| Permissions | `INTERNET`, `REQUEST_INSTALL_PACKAGES` | none granted to the page; installs without administrator rights | none granted to the page | none granted to the page |
| Updates (all inside the app, SHA-256 checked) | opens Android's installer | runs the new installer, which reopens the game | copies the new app in, swaps the two, reopens | installs the .deb / replaces the AppImage, restarts |
| Save | its own (the WebView's storage) | its own (`%APPDATA%\Crystal Circuit`) | its own (`~/Library/Application Support/Crystal Circuit`) | its own (`~/.config/Crystal Circuit`) |

Most of the desktop apps' size is Electron's built-in Chromium.

The apps' saves are separate from the browser's: a browser keeps each website's storage to itself, so the apps
can't read it. The app tells players once, on first launch; the download page and the Android prompt say so too.

## How a release happens

Bump the version as usual (`GAME_VERSION`, `BUILD`, `version.json`, the `sw.js` cache) and push to main.
`.github/workflows/apps.yml` then builds and tests every app, and publishes GitHub Release `vX.Y.Z` with the APK, the
Windows installer, the Mac .dmg, the .deb, the AppImage and `SHA256SUMS.txt`. The Mac file is added a few minutes after the others, once
its own tests pass, because GitHub sometimes runs short of Macs; `retry-mac.yml` tries again by itself when that happens. If anything else fails
its tests, nothing is published. The download page (`download.html`), the Android prompt on the website and
the apps' own update checks all read that newest release, so nothing else needs updating.

Publishing needs the Android signing key in the repository's secrets: see **[SIGNING.md](SIGNING.md)**. Without it the
workflow still builds and tests everything, but publishes nothing.

## Windows and Mac warnings

Neither desktop app is signed with a paid certificate, so both systems warn players the first time (the download page
walks them through it). That was the free way to start; nothing in the game depends on it.

- **Windows:** SmartScreen's "Windows protected your PC", with More info › Run anyway. PCs with Smart App Control switched on
  block it with no way round: those players are pointed to the browser. Fix: a code-signing certificate.
- **Mac:** Gatekeeper blocks the first open until Open Anyway in System Settings › Privacy & Security. The app is
  "ad-hoc" signed (`identity: "-"`), which Apple silicon needs to run it at all, but that names no developer. Fix: the
  Apple Developer Program (yearly fee), then set `mac.identity`, `hardenedRuntime` and `notarize` in `package.json`.
- The apps' own updates don't bring the warnings back: files the game downloads itself aren't marked as "from the internet".

## Building by hand

Every app copies the game in with `apps/shared/stage.mjs`: every picture folder, the `.ogg` sounds (the `.m4a` copies
are only for iPhones), and the two fonts from `apps/shared/fonts` (the website loads them from Google Fonts; the apps
must look right offline). It also points `index.html` at the bundled fonts.

**Linux** (any Linux with Node 22):

```
cd apps/desktop
npm ci
npm start                 # run it from the folder
npm run dist:linux        # build dist/*.AppImage and dist/*.deb
xvfb-run -a node tests/smoke.cjs   # the smoke test
```

**Windows** (on Windows) and **Mac** (on a Mac), same folder: `npm ci`, then `npm run dist:win` or `npm run dist:mac`.
`npm run icons` remakes their icons; the picture in the Mac download's window is `scripts/dmg-background.html`.

**Android** needs Java 21 and the Android SDK (GitHub's build machines have both; so does Android Studio):

```
cd apps/android
npm ci
npm run sync              # copy the game in
cd android && ./gradlew assembleRelease   # signed if CC_KEYSTORE_FILE/CC_KEYSTORE_PASSWORD/CC_KEY_ALIAS are set
```

`npm run icons` remakes the launcher icons and splash screens from `icons/` (Python with Pillow).

## What the game does differently inside an app

`window.CCAPP` (set at the top of `index.html`) is `''` on the website, `'android'`, `'windows'`, `'mac'` or `'linux'` in the apps (the last three also have `window.ccDesktop`). In the apps:

- no service worker (the files are already on the device), no Install button, no "Get the app" chip;
- the update banner checks the newest GitHub Release instead of `version.json`, and Update / Get the latest runs the
  app's own updater (`Capacitor.Plugins.CcUpdater` on Android, `window.ccDesktop.installUpdate` on the desktop);
- a one-time note on first launch that the app keeps its own save.

On the website, in an Android phone's browser (not iPhone, not a computer, not the installed web app), the game offers
the APK once, but only when the newest release really has one. It shows what Android's warnings will look like.

## Tests

- `apps/desktop/tests/smoke.cjs` (Windows, both kinds of Mac, Linux): opens the packed app and checks the version, app mode, bundled fonts and art with no
  other internet use, the menu and save note, a fight, links opening outside, no permissions, the save surviving a
  restart, the Update button, and (Linux) an updater dry run against the newest release.
- `apps/desktop/tests/update.cjs` (Windows, both kinds of Mac): a whole update from the game's own Update button with the
  real installer, with only GitHub's answers stood in for. A file with the wrong fingerprint is refused; the right one
  replaces the app, reopens it and keeps the save.
- `apps/android/scripts/smoke.mjs` (on an Android 15 emulator in CI): permissions, version, app mode, fonts and art,
  the menu and save note, a fight, the updater refusing foreign files, links leaving the app, and offline play in
  airplane mode after a restart with the save kept.
- The workflow also installs and uninstalls the Windows app (the save must stay), checks the Mac app's signature, starts the AppImage, installs/starts/removes the .deb (with its sandbox on), and prints the
  APK's signature, version and permissions.
