# Crystal Circuit apps (Android and Linux)

One game, three ways to play: the website (the repo root, unchanged), an Android app and a Linux app. The apps are
thin wrappers that carry a copy of the website inside them, so there is still only one codebase: `index.html`.

| | Android | Linux |
|---|---|---|
| Folder | `apps/android` (Capacitor 8) | `apps/linux` (Electron 45) |
| Files | `crystal-circuit-vX.Y.Z.apk` | `…-linux-amd64.deb`, `…-linux-x86_64.AppImage` |
| Needs | Android 7.0+ | x86_64 Linux (AppImage: FUSE 2) |
| Size | about 15 MB | about 110 MB each (most of it is Electron's built-in Chromium) |
| Permissions | `INTERNET`, `REQUEST_INSTALL_PACKAGES` | none granted to the page |
| Updates | in the app: downloads the APK, checks its SHA-256, opens Android's installer | in the app: downloads the .deb/AppImage, checks it, installs it, restarts |
| Save | its own (the WebView's storage) | its own (`~/.config/Crystal Circuit`) |

The apps' saves are separate from the browser's: a browser keeps each website's storage to itself, so the apps
can't read it. The app tells players once, on first launch; the download page and the Android prompt say so too.

## How a release happens

Bump the version as usual (`GAME_VERSION`, `BUILD`, `version.json`, the `sw.js` cache) and push to main.
`.github/workflows/apps.yml` then builds and tests both apps, and publishes GitHub Release `vX.Y.Z` with the APK, the
.deb, the AppImage and `SHA256SUMS.txt`. The download page (`download.html`), the Android prompt on the website and
the apps' own update checks all read that newest release, so nothing else needs updating.

Publishing needs the Android signing key in the repository's secrets: see **[SIGNING.md](SIGNING.md)**. Without it the
workflow still builds and tests everything, but publishes nothing.

## Building by hand

Both apps copy the game in with `apps/shared/stage.mjs`: every picture folder, the `.ogg` sounds (the `.m4a` copies
are only for iPhones), and the two fonts from `apps/shared/fonts` (the website loads them from Google Fonts; the apps
must look right offline). It also points `index.html` at the bundled fonts.

**Linux** (any Linux with Node 22):

```
cd apps/linux
npm ci
npm start                 # run it from the folder
npm run dist              # build dist/*.AppImage and dist/*.deb
xvfb-run -a node tests/smoke.cjs   # the smoke test
```

**Android** needs Java 21 and the Android SDK (GitHub's build machines have both; so does Android Studio):

```
cd apps/android
npm ci
npm run sync              # copy the game in
cd android && ./gradlew assembleRelease   # signed if CC_KEYSTORE_FILE/CC_KEYSTORE_PASSWORD/CC_KEY_ALIAS are set
```

`npm run icons` remakes the launcher icons and splash screens from `icons/` (Python with Pillow).

## What the game does differently inside an app

`window.CCAPP` (set at the top of `index.html`) is `''` on the website, `'android'` or `'linux'` in the apps. In the apps:

- no service worker (the files are already on the device), no Install button, no "Get the app" chip;
- the update banner checks the newest GitHub Release instead of `version.json`, and Update / Get the latest runs the
  app's own updater (`Capacitor.Plugins.CcUpdater` on Android, `window.ccDesktop.installUpdate` on Linux);
- a one-time note on first launch that the app keeps its own save.

On the website, in an Android phone's browser (not iPhone, not a computer, not the installed web app), the game offers
the APK once, but only when the newest release really has one. It shows what Android's warnings will look like.

## Tests

- `apps/linux/tests/smoke.cjs`: opens the packed app and checks the version, app mode, bundled fonts and art with no
  other internet use, the menu and save note, a fight, links opening outside, no permissions, the save surviving a
  restart, the Update button, and an updater dry run against the newest release.
- `apps/android/scripts/smoke.mjs` (on an Android 15 emulator in CI): permissions, version, app mode, fonts and art,
  the menu and save note, a fight, the updater refusing foreign files, links leaving the app, and offline play in
  airplane mode after a restart with the save kept.
- The workflow also starts the AppImage, installs/starts/removes the .deb (with its sandbox on), and prints the
  APK's signature, version and permissions.
