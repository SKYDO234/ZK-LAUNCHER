const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const releaseScript = path.resolve(__dirname, '../scripts/build-android-release.mjs');
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'zk-android-release-test-'));
const fakeKeystore = path.join(temporaryDirectory, 'upload-key.jks');
fs.writeFileSync(fakeKeystore, 'test-only-not-a-real-keystore');

test.after(() => fs.rmSync(temporaryDirectory, { recursive: true, force: true }));

function runReleaseScript(overrides = {}) {
  const env = { ...process.env, ...overrides };
  for (const name of ['ANDROID_KEYSTORE_PATH', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS', 'ANDROID_KEY_PASSWORD']) {
    if (!(name in overrides)) delete env[name];
  }
  const result = spawnSync(process.execPath, [releaseScript], { encoding: 'utf8', env });
  return { ...result, output: `${result.stdout || ''}${result.stderr || ''}` };
}

function validSigningOverrides(overrides = {}) {
  return {
    ANDROID_KEYSTORE_PATH: fakeKeystore,
    ANDROID_KEYSTORE_PASSWORD: 'test-password',
    ANDROID_KEY_ALIAS: 'test-alias',
    ANDROID_KEY_PASSWORD: 'test-key-password',
    ...overrides,
  };
}

test('refuses a release when signing credentials are missing', () => {
  const result = runReleaseScript();
  assert.equal(result.status, 1);
  assert.match(result.output, /signed production build requires/);
  assert.doesNotMatch(result.output, /Gradle/);
});

test('rejects malformed Android version names before invoking Gradle', () => {
  const result = runReleaseScript(validSigningOverrides({ ANDROID_VERSION_NAME: 'release-latest' }));
  assert.equal(result.status, 1);
  assert.match(result.output, /ANDROID_VERSION_NAME must be a semantic version/);
});

test('rejects version codes outside the Play-supported positive range', () => {
  const result = runReleaseScript(validSigningOverrides({ ANDROID_VERSION_CODE: '0' }));
  assert.equal(result.status, 1);
  assert.match(result.output, /ANDROID_VERSION_CODE must be a positive integer up to 2100000000/);
});

test('rejects a missing signing keystore before invoking Gradle', () => {
  const result = runReleaseScript(validSigningOverrides({ ANDROID_KEYSTORE_PATH: path.join(temporaryDirectory, 'missing.jks') }));
  assert.equal(result.status, 1);
  assert.match(result.output, /does not point to an existing signing keystore/);
});
