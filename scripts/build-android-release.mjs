import { copyFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import packageMetadata from '../package.json' with { type: 'json' };

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(repository, 'android');
const androidVersionName = process.env.ANDROID_VERSION_NAME || packageMetadata.version;
const androidVersionCode = Number(process.env.ANDROID_VERSION_CODE || 1);
const signingVariables = [
  'ANDROID_KEYSTORE_PATH',
  'ANDROID_KEYSTORE_PASSWORD',
  'ANDROID_KEY_ALIAS',
  'ANDROID_KEY_PASSWORD',
];
const missingSigningVariables = signingVariables.filter((name) => !process.env[name]);

if (missingSigningVariables.length) {
  throw new Error(`A signed production build requires these environment variables: ${missingSigningVariables.join(', ')}.`);
}
if (!existsSync(process.env.ANDROID_KEYSTORE_PATH)) {
  throw new Error('ANDROID_KEYSTORE_PATH does not point to an existing signing keystore.');
}
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(androidVersionName)) {
  throw new Error('ANDROID_VERSION_NAME must be a semantic version, for example 1.0.0 or 1.0.0-rc.1.');
}
if (!Number.isSafeInteger(androidVersionCode) || androidVersionCode < 1 || androidVersionCode > 2_100_000_000) {
  throw new Error('ANDROID_VERSION_CODE must be a positive integer up to 2100000000 that increases with every Play release.');
}

const gradleWrapper = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
if (!existsSync(path.join(androidDir, gradleWrapper))) {
  throw new Error('The Android Gradle project is missing.');
}

const result = spawnSync(gradleWrapper, [
  '--no-daemon',
  ':app_mojo:assembleFullRelease',
  ':app_mojo:bundleFullRelease',
  `-PandroidVersionName=${androidVersionName}`,
  `-PandroidVersionCode=${androidVersionCode}`,
], {
  cwd: androidDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const outputs = [
  {
    source: path.join(androidDir, 'mojo-source/app_mojo/build/outputs/apk/full/release/app_mojo-full-release.apk'),
    destination: `zk-launcher-${androidVersionName}-${androidVersionCode}-mojo-release.apk`,
  },
  {
    source: path.join(androidDir, 'mojo-source/app_mojo/build/outputs/bundle/fullRelease/app_mojo-full-release.aab'),
    destination: `zk-launcher-${androidVersionName}-${androidVersionCode}-mojo-play.aab`,
  },
];
const artifactDir = path.join(repository, 'artifacts', 'android');
await mkdir(artifactDir, { recursive: true });

for (const output of outputs) {
  if (!existsSync(output.source)) throw new Error(`Gradle completed, but the expected release output is missing: ${output.source}`);
  await copyFile(output.source, path.join(artifactDir, output.destination));
  const { size } = await stat(path.join(artifactDir, output.destination));
  if (size === 0) throw new Error(`The release output is empty: ${output.destination}`);
  console.log(`Signed release output created: artifacts/android/${output.destination} (${size} bytes).`);
}
