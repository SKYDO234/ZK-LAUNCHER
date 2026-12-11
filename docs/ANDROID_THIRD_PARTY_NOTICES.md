# Android third-party notices

## MojoLauncher

The Android runtime is built from [MojoLauncher](https://github.com/MojoLauncher/MojoLauncher), licensed under the GNU Lesser General Public License, version 3.0 (LGPL-3.0). The upstream license is available in [`android/mojo-source/LICENSE`](../android/mojo-source/LICENSE), and the source is pinned at commit `a75d89545f2ef9e79f4e410734477ab21565c9fc` on the `v3_openjdk` line. Its source submodules are pinned in the upstream repository and fetched recursively for builds.

ZK Launcher configures the Android application ID and display label from the parent Gradle project. It does not include a prebuilt MojoLauncher APK. The source submodule and required native submodules are the corresponding source used to build the Android runtime. The build packages the upstream LGPL license at `assets/licenses/LICENSE-MojoLauncher-LGPL-3.0.txt` and a source/attribution notice at `assets/licenses/NOTICE-MojoLauncher.txt`.

MojoLauncher also includes license notices for bundled native/runtime components in `android/mojo-source/app_mojo/src/main/assets/licenses/` and font assets under `android/mojo-source/app_mojo/src/main/assets/font/`. Preserve these notices in redistributions.

## Other components

The Android build resolves additional Java/Android dependencies from their upstream Maven repositories. Their licenses and notices remain with the dependency artifacts and source projects. Minecraft game files and assets are not distributed with this repository or APK; they are obtained by the user through the launcher after authentication.
