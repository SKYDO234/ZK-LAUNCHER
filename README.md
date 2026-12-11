# ZK Launcher

ZK Launcher is an original Minecraft launcher interface with a responsive web library and an Electron desktop runtime. Its visual design and pages are built for this project rather than copied from a reference launcher.

## Run the web library

```bash
npm install
npm run dev
```

Build the production web app with `npm run build`. `npm run preview` serves that build locally. On a phone or tablet, deploy the web build behind HTTPS and use the browser’s **Add to Home Screen** command; the installed web app includes an offline shell for the launcher interface. A browser/PWA cannot run Java Edition.

## Run the desktop app

```bash
npm run dev:desktop
```

This starts Vite and Electron together. To build the web assets and open them in Electron:

```bash
npm run desktop:built
```

The desktop flow requires a machine that can install/run Electron and has network access. On first game launch, it:

1. Opens Microsoft sign-in and checks for a Minecraft: Java Edition profile.
2. Downloads the selected official Minecraft release and its required libraries/assets.
3. Installs the selected Vanilla, Fabric, Quilt, or Forge profile into its own game directory. Forge versions that need a JVM use the same Java-runtime setup.
4. Uses an installed compatible Java runtime, or downloads a matching Mojang runtime when needed.
5. Starts the Java game process; saved servers launch directly to their address.

Worlds shown in the desktop build are read from the selected profile’s actual `saves` directory. Use the saves-folder action to add or back up saves; create new worlds in Minecraft itself. The browser build continues to use local sample data for its library preview.

## Build a MojoLauncher-based Android APK

The Android APK now launches the native [MojoLauncher](https://github.com/MojoLauncher/MojoLauncher) runtime instead of the Capacitor/WebView library preview. It includes MojoLauncher’s Android game launcher, Java/runtime setup, account flow, graphics/input backend, and native game activity. The React library remains the web/desktop interface; Android uses MojoLauncher’s native launcher UI.

Initialize the pinned LGPL-3.0 MojoLauncher source and its native submodules, then build with Node.js 22, JDK 21, Android SDK Platform/Build Tools 36, CMake 3.22.1, and NDK `29.0.14206865`:

```bash
git submodule update --init --recursive
npm ci --ignore-scripts
npm run build:apk
```

The installable debug APK is copied to `artifacts/android/zk-launcher-<version>-mojo-debug.apk`. It is signed with the upstream debug key for sideload testing, not a unique production key. The **Android APK** GitHub Actions workflow builds the same full-runtime variant and uploads a 90-day artifact. Minecraft game files are downloaded after sign-in; users need an account that owns Minecraft: Java Edition.

The **MojoLauncher Runtime Release** workflow is a manual, signed APK and Play-compatible AAB packaging path. It requires the protected upload-keystore secrets listed in [Android production readiness](docs/ANDROID_PRODUCTION_READINESS.md), takes a semantic version and increasing Android version code, and does not publish to Google Play. Do not treat a successful build as proof of device compatibility: first-run authentication, downloads, rendering, controls, and gameplay still need physical-device testing.

`npm run android:sync` prepares the separate Capacitor web-library shell and is run by the APK scripts so the shared Gradle project has its generated configuration; the final APK is built from MojoLauncher’s native module, not the React WebView. `npm run android:open` opens the Android project in Android Studio. See [Android production readiness](docs/ANDROID_PRODUCTION_READINESS.md) and [Android third-party notices](docs/ANDROID_THIRD_PARTY_NOTICES.md) for verification and license details.

## Data and security

- Minecraft profile files are stored under Electron’s application data directory at `minecraft/profiles/<profile-id>`; Mojang Java runtimes are stored under `runtimes/`.
- Microsoft refresh tokens are encrypted with Electron `safeStorage` when the operating system provides secure storage. If secure storage is unavailable, the account remains signed in only for the current session.
- The renderer is isolated from Node.js (`contextIsolation`, sandboxing, and a narrow preload IPC bridge). The renderer does not receive access or refresh tokens.
- Browser settings and preview-library data are stored locally in the browser.

## Current scope

The Electron runtime wires Microsoft authentication, official version discovery, Vanilla/Fabric/Quilt/Forge installation, Java runtime provisioning, multiplayer launch, and local world discovery. The mods page and some browser-only create/edit flows remain presentation/library features; selecting a mod there does not yet download a mod JAR. The Android app uses the separate MojoLauncher runtime, while the browser/PWA remains a launcher-library interface and cannot run Java Edition. Signed Windows/macOS/Linux installers are not yet produced.

The desktop game flow has not been exercised end-to-end in this sandbox: its Electron executable could not be downloaded in the restricted environment, and no Minecraft account or game files are available here. The React production build, desktop/preload syntax, runtime bridge handlers, world-metadata parser, and dependency audit have been checked locally. Desktop library integration uses the published `@xmcl/core`, `@xmcl/installer`, and `msmc` packages under their upstream licenses. The Android app separately integrates MojoLauncher source under LGPL-3.0; see the Android notices and readiness guide.
