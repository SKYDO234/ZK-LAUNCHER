import { copyFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import packageMetadata from '../package.json' with { type: 'json' };

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(repository, 'android');
const gradleWrapper = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';

if (!existsSync(path.join(androidDir, gradleWrapper))) {
  throw new Error('The Android Gradle project is missing.');
}
if (!existsSync(path.join(androidDir, 'mojo-source/app_mojo/build.gradle'))) {
  throw new Error('MojoLauncher source is missing. Run `git submodule update --init --recursive` first.');
}

const result = spawnSync(gradleWrapper, ['--no-daemon', ':app_mojo:assembleFullDebug'], {
  cwd: androidDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const source = path.join(androidDir, 'mojo-source/app_mojo/build/outputs/apk/full/debug/app_mojo-full-debug.apk');
if (!existsSync(source)) throw new Error(`Gradle completed, but the MojoLauncher APK is missing: ${source}`);

const version = (process.env.ANDROID_VERSION_NAME || packageMetadata.version).replace(/[^0-9A-Za-z.-]/g, '-');
const artifactName = `zk-launcher-${version}-mojo-debug.apk`;
const artifactDirectory = path.join(repository, 'artifacts/android');
const destination = path.join(artifactDirectory, artifactName);
await mkdir(artifactDirectory, { recursive: true });
await copyFile(source, destination);
const { size } = await stat(destination);
if (size === 0) throw new Error('The MojoLauncher APK is empty.');
console.log(`MojoLauncher runtime APK created: artifacts/android/${artifactName} (${size} bytes).`);
