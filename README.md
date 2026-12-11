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

## Build an Android APK

The Android target wraps the production React UI in a Capacitor WebView and packages the web assets locally. It is a **library-preview APK only**: this repository revision does not include a native Android Minecraft Java runtime, Microsoft sign-in bridge, native profile/save integration, or playable game launch. The UI’s local sample data should not be treated as installed Minecraft profiles or real saves.

To build an installable, debug-signed APK locally, use Node.js 22, JDK 21, Android SDK Platform 36, and Android Build Tools 36.0.0:

```bash
npm ci --ignore-scripts
npm run build:apk
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. `npm run android:sync` rebuilds the web assets and syncs them into the native project; `npm run android:open` opens the project in Android Studio. The debug APK is for testing, not a production release. A GitHub Actions workflow named **Android APK** also builds it and uploads a 14-day `zk-launcher-debug-apk` artifact when this branch is pushed.

## Data and security

- Minecraft profile files are stored under Electron’s application data directory at `minecraft/profiles/<profile-id>`; Mojang Java runtimes are stored under `runtimes/`.
- Microsoft refresh tokens are encrypted with Electron `safeStorage` when the operating system provides secure storage. If secure storage is unavailable, the account remains signed in only for the current session.
- The renderer is isolated from Node.js (`contextIsolation`, sandboxing, and a narrow preload IPC bridge). The renderer does not receive access or refresh tokens.
- Browser settings and preview-library data are stored locally in the browser.

## Current scope

The Electron runtime wires Microsoft authentication, official version discovery, Vanilla/Fabric/Quilt/Forge installation, Java runtime provisioning, multiplayer launch, and local world discovery. The mods page and some browser-only create/edit flows remain presentation/library features; selecting a mod there does not yet download a mod JAR. This repository does **not** include a native Android Java/OpenGL runtime, so the phone build is a responsive installable PWA rather than a MojoLauncher-equivalent Android game launcher. It also does not yet produce signed Windows/macOS/Linux installers.

The desktop game flow has not been exercised end-to-end in this sandbox: its Electron executable could not be downloaded in the restricted environment, and no Minecraft account or game files are available here. The React production build, desktop/preload syntax, runtime bridge handlers, world-metadata parser, and dependency audit have been checked locally. Desktop library integration uses the published `@xmcl/core`, `@xmcl/installer`, and `msmc` packages under their upstream licenses; no MojoLauncher or other reference-launcher UI/source was copied.
