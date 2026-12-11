# Android runtime and release readiness

## Current implementation

The Android APK now uses the native MojoLauncher Android application and runtime instead of the Capacitor/WebView preview. The upstream source is pinned as a Git submodule at commit `a75d89545f2ef9e79f4e410734477ab21565c9fc` on MojoLauncher’s `v3_openjdk` line; its native GLFW/SDL/mojoexec and NoBlocklist submodules are pinned recursively. The Android label and application ID are configured for ZK Launcher in this repository without editing the upstream source tree.

The MojoLauncher app provides the Android launcher, Microsoft account flow, Java/runtime setup, Minecraft version installation, graphics/input runtime and game activity. Minecraft game files and account credentials are not bundled: users must sign in with an account that owns Minecraft: Java Edition and download game content through the launcher. The Android app uses MojoLauncher’s native interface; the separate React library UI remains available to the web and desktop builds, not as the Android game-launch surface.

**Build verification:** the full-runtime debug APK build passed in [GitHub Actions run 48806110593](https://github.com/SKYDO234/ZK-LAUNCHER/actions/runs/48806110593) for commit `dd446222e029bd53c83456c6b0ecb3a88971ac8a`. CI verified the Android package ID and that the MojoLauncher LGPL license and attribution notice are present in the APK, then uploaded the `zk-launcher-mojo-runtime-apk` artifact. No physical-device gameplay smoke test has been performed; a CI build proves packaging/compilation only, not login, game download, rendering, controls, or gameplay on a particular device.

## Build and artifacts

Initialize the pinned source and its required submodules:

```bash
git submodule update --init --recursive
```

Build the full Mojo runtime debug variant (requires Node.js 22, JDK 21, Android SDK Platform/Build Tools 36, CMake 3.22.1 and NDK `29.0.14206865`):

```bash
npm ci --ignore-scripts
npm run build:apk
```

The installable debug APK is copied to `artifacts/android/zk-launcher-<version>-mojo-debug.apk`. It is signed with the upstream debug key, intended for sideload testing, and is **not** a uniquely signed production release. `.github/workflows/android-apk.yml` builds this same runtime variant and uploads a 90-day Actions artifact.

`.github/workflows/android-release.yml` is the manual signed packaging path. It creates a Mojo full-runtime APK and Play-compatible AAB when the protected keystore secrets are configured. It does not publish to Google Play. Required repository Actions secrets are `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`; never commit or send signing material in chat.

## Upstream license and source

MojoLauncher is distributed under **LGPL-3.0**. Its original source, license, build files, bundled notices, and pinned commit are retained under `android/mojo-source`; the build uses that source as a submodule and does not vendor a prebuilt Mojo APK. The nested native submodules are fetched recursively. See [`ANDROID_THIRD_PARTY_NOTICES.md`](ANDROID_THIRD_PARTY_NOTICES.md) for source and license references. Keep the corresponding source available with distributed binaries and preserve upstream notices when modifying or redistributing the runtime.

## Release gates still required

1. Build the full-runtime APK in CI and inspect the resulting APK’s package, signing status, native ABIs, and required runtime assets.
2. Install on supported physical Android devices and exercise first-run storage, Microsoft sign-in, owned-game validation, official game-file/runtime downloads, offline/retry behavior, game launch, touch controls, external controller/keyboard input, audio, orientation/lifecycle, and exit/relaunch.
3. Test representative GPUs/Android versions, low storage/memory, process death, interrupted/corrupt downloads, and updates. Record device/OS/ABI results; do not infer gameplay support from a Gradle build.
4. Review upstream account-token storage and every bundled component’s license/privacy implications before production distribution. Provide a privacy policy, support/contact path, diagnostics controls, and a documented update/version-code policy.
5. Use an organization-controlled release keystore, stable application ID, and reviewed store listing before publishing. The debug APK is only for installation and testing.

The existing Electron runtime remains separate and is not reused by the Android app. The browser/PWA build is a launcher-library interface and cannot run Java Edition by itself.
