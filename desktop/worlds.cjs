const fs = require('node:fs/promises');
const path = require('node:path');
const { gunzipSync } = require('node:zlib');

const MAX_LEVEL_BYTES = 32 * 1024 * 1024;

function assertBounds(buffer, offset, size) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(size) || size < 0 || offset < 0 || offset + size > buffer.length) {
    throw new Error('Invalid NBT length.');
  }
}

function readString(buffer, offset) {
  assertBounds(buffer, offset, 2);
  const size = buffer.readUInt16BE(offset);
  assertBounds(buffer, offset + 2, size);
  return { value: buffer.toString('utf8', offset + 2, offset + 2 + size), offset: offset + 2 + size };
}

function readPayload(buffer, offset, type, depth = 0) {
  if (depth > 64) throw new Error('NBT nesting limit exceeded.');
  switch (type) {
    case 1:
      assertBounds(buffer, offset, 1);
      return { value: buffer.readInt8(offset), offset: offset + 1 };
    case 2:
      assertBounds(buffer, offset, 2);
      return { value: buffer.readInt16BE(offset), offset: offset + 2 };
    case 3:
      assertBounds(buffer, offset, 4);
      return { value: buffer.readInt32BE(offset), offset: offset + 4 };
    case 4:
      assertBounds(buffer, offset, 8);
      return { value: buffer.readBigInt64BE(offset), offset: offset + 8 };
    case 5:
      assertBounds(buffer, offset, 4);
      return { value: buffer.readFloatBE(offset), offset: offset + 4 };
    case 6:
      assertBounds(buffer, offset, 8);
      return { value: buffer.readDoubleBE(offset), offset: offset + 8 };
    case 7: {
      assertBounds(buffer, offset, 4);
      const size = buffer.readInt32BE(offset);
      if (size < 0 || size > MAX_LEVEL_BYTES) throw new Error('Invalid NBT byte array.');
      assertBounds(buffer, offset + 4, size);
      return { value: undefined, offset: offset + 4 + size };
    }
    case 8:
      return readString(buffer, offset);
    case 9: {
      assertBounds(buffer, offset, 5);
      const itemType = buffer.readUInt8(offset);
      const count = buffer.readInt32BE(offset + 1);
      if (count < 0 || count > 250000) throw new Error('Invalid NBT list.');
      let cursor = offset + 5;
      const values = [];
      for (let index = 0; index < count; index += 1) {
        const item = readPayload(buffer, cursor, itemType, depth + 1);
        cursor = item.offset;
        values.push(item.value);
      }
      return { value: values, offset: cursor };
    }
    case 10: {
      const compound = {};
      let cursor = offset;
      let tags = 0;
      while (true) {
        assertBounds(buffer, cursor, 1);
        const childType = buffer.readUInt8(cursor);
        cursor += 1;
        if (childType === 0) break;
        if (childType > 12 || ++tags > 250000) throw new Error('Invalid NBT compound.');
        const name = readString(buffer, cursor);
        cursor = name.offset;
        const child = readPayload(buffer, cursor, childType, depth + 1);
        cursor = child.offset;
        compound[name.value] = child.value;
      }
      return { value: compound, offset: cursor };
    }
    case 11: {
      assertBounds(buffer, offset, 4);
      const count = buffer.readInt32BE(offset);
      if (count < 0 || count > MAX_LEVEL_BYTES / 4) throw new Error('Invalid NBT int array.');
      const size = count * 4;
      assertBounds(buffer, offset + 4, size);
      return { value: undefined, offset: offset + 4 + size };
    }
    case 12: {
      assertBounds(buffer, offset, 4);
      const count = buffer.readInt32BE(offset);
      if (count < 0 || count > MAX_LEVEL_BYTES / 8) throw new Error('Invalid NBT long array.');
      const size = count * 8;
      assertBounds(buffer, offset + 4, size);
      return { value: undefined, offset: offset + 4 + size };
    }
    default:
      throw new Error(`Unsupported NBT tag type ${type}.`);
  }
}

function readRoot(buffer) {
  assertBounds(buffer, 0, 1);
  const type = buffer.readUInt8(0);
  if (type !== 10) throw new Error('The level data is not an NBT compound.');
  const name = readString(buffer, 1);
  return readPayload(buffer, name.offset, type).value;
}

function decompressLevel(buffer) {
  if (buffer.length > MAX_LEVEL_BYTES) throw new Error('World metadata is too large.');
  if (buffer[0] === 0x1f && buffer[1] === 0x8b) {
    return gunzipSync(buffer, { maxOutputLength: MAX_LEVEL_BYTES });
  }
  return buffer;
}

function toSafeNumber(value) {
  if (typeof value === 'bigint') return Number(value);
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function formatLastPlayed(value) {
  const time = toSafeNumber(value);
  if (!time) return 'Not yet played';
  const delta = Math.max(0, Date.now() - time);
  const minutes = Math.floor(delta / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return new Date(time).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function normalizeWorld(root, folder, data) {
  const versionName = typeof data?.Version?.Name === 'string' ? data.Version.Name : '';
  const levelName = typeof data?.LevelName === 'string' && data.LevelName.trim() ? data.LevelName.trim() : folder;
  const hardCore = Boolean(data?.hardcore ?? data?.Hardcore);
  const modeId = Number(data?.GameType ?? 0);
  const modes = ['Survival', 'Creative', 'Adventure', 'Spectator'];
  const seedValue = data?.WorldGenSettings?.seed ?? data?.RandomSeed;
  const ticks = toSafeNumber(data?.Time ?? 0);
  const lastPlayed = toSafeNumber(data?.LastPlayed);
  let scene = 'forest';
  if (Math.abs(toSafeNumber(seedValue)) % 3 === 1) scene = 'coast';
  if (Math.abs(toSafeNumber(seedValue)) % 3 === 2) scene = 'cave';
  return {
    id: folder,
    name: levelName,
    seed: seedValue === undefined || seedValue === null ? '—' : String(seedValue),
    version: versionName || 'Imported world',
    mode: hardCore ? 'Hardcore' : modes[modeId] || 'Survival',
    lastPlayed: formatLastPlayed(lastPlayed),
    lastPlayedAt: lastPlayed,
    playtime: `${Math.max(0, ticks / 72000).toFixed(1)} h`,
    scene,
    icon: '◒',
    savePath: path.join(root, 'saves', folder),
  };
}

async function listWorlds(gameRoot) {
  const savesRoot = path.join(gameRoot, 'saves');
  let entries;
  try {
    entries = await fs.readdir(savesRoot, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const worlds = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name === '.' || entry.name === '..') continue;
    const levelFile = path.join(savesRoot, entry.name, 'level.dat');
    try {
      const stat = await fs.stat(levelFile);
      if (!stat.isFile() || stat.size > MAX_LEVEL_BYTES) continue;
      const dataBuffer = await fs.readFile(levelFile);
      const root = readRoot(decompressLevel(dataBuffer));
      worlds.push(normalizeWorld(gameRoot, entry.name, root?.Data || root));
    } catch { /* Skip malformed, locked, or partially copied worlds. */ }
  }
  worlds.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
  return worlds.map(({ lastPlayedAt, savePath, ...world }) => world);
}

module.exports = { listWorlds, readRoot, decompressLevel, normalizeWorld };
