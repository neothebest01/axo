const { mkdir, readFile, rename, writeFile } = require('node:fs/promises');
const { join } = require('node:path');

const dataDirectory = join(__dirname, '..', '..', '..', 'data');
const statePath = join(dataDirectory, 'disabled-command-channels.json');
const temporaryPath = `${statePath}.tmp`;

let state;
let pendingWrite = Promise.resolve();

async function readDisabledChannels() {
  try {
    const channelIds = JSON.parse(await readFile(statePath, 'utf8'));
    if (!Array.isArray(channelIds) || channelIds.some((id) => typeof id !== 'string')) {
      throw new Error('Danh sách kênh đã tắt lệnh bot không hợp lệ.');
    }
    return new Set(channelIds);
  } catch (error) {
    if (error.code === 'ENOENT') return new Set();
    throw error;
  }
}

function loadDisabledChannels() {
  state ??= readDisabledChannels().catch((error) => {
    state = undefined;
    throw error;
  });
  return state;
}

async function areCommandsDisabled(channelId) {
  return (await loadDisabledChannels()).has(channelId);
}

function setCommandsDisabled(channelId, disabled) {
  const update = pendingWrite.then(async () => {
    const current = await loadDisabledChannels();
    if (current.has(channelId) === disabled) return;

    const next = new Set(current);
    if (disabled) next.add(channelId);
    else next.delete(channelId);

    await mkdir(dataDirectory, { recursive: true });
    await writeFile(temporaryPath, JSON.stringify([...next]), 'utf8');
    await rename(temporaryPath, statePath);
    state = Promise.resolve(next);
  });

  pendingWrite = update.catch(() => {});
  return update;
}

module.exports = { areCommandsDisabled, setCommandsDisabled };
