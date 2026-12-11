# Android production readiness

## Current status

The Android application is currently a Capacitor WebView around ZK Launcher's library UI. It is **not yet a playable Minecraft Java launcher** and must not be advertised or submitted as one. The Electron runtime in `desktop/main.cjs` relies on Node/Electron APIs (`child_process`, filesystem access, and desktop Java); those APIs do not run in the Android WebView or Android app sandbox.

The user-selected direction is a **custom Android runtime**, not an embedded Mojo/Pojav engine. That means the Android runtime must be implemented and validated as a separate native subsystem before a full-launcher release can be called production-ready.

## Hard requirements before a playable release

1. **Android-compatible Java runtime:** build or obtain a Java SE/JVM runtime for the supported Android ABIs and minimum Android version. Mojang's desktop runtime binaries are not interchangeable with Android-native runtimes.
2. **Graphics and input backend:** implement and test the Minecraft-compatible LWJGL/OpenGL surface, audio, touch controls, keyboard/mouse/controller input, lifecycle handling, orientation, and context-loss recovery.
3. **Official game installation:** port the version manifest resolver and install pipeline to native Android I/O, verify downloaded objects against upstream metadata, handle resumable downloads/storage limits, and map each game/mod-loader version to its required Java major.
4. **Account flow:** register and configure an Android OAuth public client, use browser-based authorization with PKCE, validate Xbox/Minecraft profile and ownership, refresh/revoke tokens correctly, and keep credentials in Android Keystore-backed storage. Never log tokens.
5. **Real library data:** persist installations and accounts in app-private storage; discover and back up saves through user-authorized Storage Access Framework locations; implement real mod/modpack install/remove operations with loader/version compatibility checks.
6. **Reliability and security:** test cold start, offline/retry, interruption/cancellation, corrupted downloads, low storage/memory, process death, upgrades, and crashes on a defined device/ABI/GPU matrix. Add privacy disclosures, support/diagnostics controls, and license notices for every bundled component.
7. **Distribution:** replace the current placeholder application ID (`com.zklauncher.mobile`) with a stable package ID you control before the first Play upload; configure a protected upload/signing key, Play App Signing, version-code policy, store listing and privacy policy. A signed APK/AAB by itself is not evidence that the game runtime is ready.

Minecraft game binaries, assets, and user account credentials are not bundled in this project. A launcher must authenticate the user and obtain the game files through an authorized account flow.

## Release packaging in this repository

`.github/workflows/android-apk.yml` remains the debug-preview build. `.github/workflows/android-release.yml` is a **signed release-candidate packaging path** that can generate both a signed APK for sideload testing and a signed Android App Bundle (AAB) for Play Console testing after release secrets are configured.

Configure these repository Actions secrets; do not put signing material in Git or chat:

- `ANDROID_KEYSTORE_BASE64` — base64-encoded Android upload keystore.
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

After the workflow has been merged into the repository's default branch and the secrets are configured, manually run **Android Signed Release Candidate**, choosing a semantic `version_name` and a positive, monotonically increasing `version_code`. The resulting files are copied to `artifacts/android/` by `npm run build:android:release` and uploaded by Actions. The workflow does not publish to Google Play.

**Do not distribute the current signed candidate as a production game launcher.** The custom Android JVM/graphics runtime, Android Microsoft account flow, native installation/profile storage, and real mod operations are still missing. A production release is gated on those milestones and device testing.
