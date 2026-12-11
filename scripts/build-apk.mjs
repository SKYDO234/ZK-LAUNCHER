import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(repository, 'android');
const gradleWrapper = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
const gradleArgs = ['--no-daemon', 'assembleDebug'];

if (!existsSync(path.join(androidDir, gradleWrapper))) {
  throw new Error('The Capacitor Android project is missing. Run `npx cap add android` first.');
}

const result = spawnSync(gradleWrapper, gradleArgs, {
  cwd: androidDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const apk = path.join(androidDir, 'app/build/outputs/apk/debug/app-debug.apk');
if (!existsSync(apk)) throw new Error('Gradle completed, but the debug APK was not found at the expected output path.');
console.log(`Debug APK created at ${path.relative(repository, apk)}.`);
