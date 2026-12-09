const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { gzipSync } = require('node:zlib');
const { listWorlds, readRoot, decompressLevel } = require('../desktop/worlds.cjs');

function u16(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16BE(value);
  return buffer;
}

function i32(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeInt32BE(value);
  return buffer;
}

function i64(value) {
  const buffer = Buffer.alloc(8);
  buffer.writeBigInt64BE(BigInt(value));
  return buffer;
}

function string(value) {
  const text = Buffer.from(value, 'utf8');
  return Buffer.concat([u16(text.length), text]);
}

function tag(type, name, payload) {
  return Buffer.concat([Buffer.from([type]), string(name), payload]);
}

function worldLevel({ name = 'Mosslight Valley', version = '1.21.4', mode = 0, ticks = 72000, seed = 28, lastPlayed = Date.now() } = {}) {
  const versionCompound = Buffer.concat([tag(8, 'Name', string(version)), Buffer.from([0])]);
  const settingsCompound = Buffer.concat([tag(4, 'seed', i64(seed)), Buffer.from([0])]);
  const dataCompound = Buffer.concat([
    tag(8, 'LevelName', string(name)),
    tag(4, 'LastPlayed', i64(lastPlayed)),
    tag(4, 'Time', i64(ticks)),
    tag(3, 'GameType', i32(mode)),
    tag(10, 'Version', versionCompound),
    tag(10, 'WorldGenSettings', settingsCompound),
    Buffer.from([0]),
  ]);
  const root = Buffer.concat([Buffer.from([10]), string(''), tag(10, 'Data', dataCompound), Buffer.from([0])]);
  return gzipSync(root);
}

test('reads compressed Minecraft level.dat metadata', () => {
  const root = readRoot(decompressLevel(worldLevel({ name: 'Quiet Forest', mode: 1, ticks: 144000 })));
  assert.equal(root.Data.LevelName, 'Quiet Forest');
  assert.equal(root.Data.Version.Name, '1.21.4');
  assert.equal(root.Data.GameType, 1);
});

test('lists real save folders and skips malformed metadata', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zk-worlds-test-'));
  try {
    const saves = path.join(directory, 'saves');
    await fs.mkdir(path.join(saves, 'first-world'), { recursive: true });
    await fs.mkdir(path.join(saves, 'broken-world'), { recursive: true });
    await fs.writeFile(path.join(saves, 'first-world', 'level.dat'), worldLevel({ name: 'First World', version: '1.20.1', mode: 0 }));
    await fs.writeFile(path.join(saves, 'broken-world', 'level.dat'), Buffer.from('not NBT'));

    const worlds = await listWorlds(directory);
    assert.equal(worlds.length, 1);
    assert.equal(worlds[0].id, 'first-world');
    assert.equal(worlds[0].name, 'First World');
    assert.equal(worlds[0].version, '1.20.1');
    assert.equal(worlds[0].mode, 'Survival');
    assert.equal(worlds[0].playtime, '1.0 h');
    assert.equal(worlds[0].seed, '28');
    assert.equal('savePath' in worlds[0], false);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('returns an empty list when the saves folder is missing', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zk-worlds-empty-'));
  try {
    assert.deepEqual(await listWorlds(directory), []);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
