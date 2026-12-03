const { readdirSync } = require('node:fs');
const { join } = require('node:path');

function loadDirectory(directoryName, getCommandName) {
  const directory = join(__dirname, '..', 'commands', directoryName);
  const commands = new Map();

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;

    const command = require(join(directory, entry.name));
    const aliases = directoryName === 'prefix' ? command?.aliases ?? [] : [];
    if (typeof command?.execute !== 'function' || !Array.isArray(aliases)) {
      throw new Error(`Lệnh không hợp lệ trong commands/${directoryName}/${entry.name}`);
    }

    for (const name of [getCommandName(command), ...aliases]) {
      if (typeof name !== 'string' || !name || /\s/.test(name)) {
        throw new Error(`Tên lệnh không hợp lệ trong commands/${directoryName}/${entry.name}`);
      }

      const key = name.toLowerCase();
      if (commands.has(key)) {
        throw new Error(`Tên lệnh hoặc viết tắt ${name} bị trùng trong commands/${directoryName}`);
      }

      commands.set(key, command);
    }
  }

  return commands;
}

module.exports = function loadCommands() {
  return {
    slash: loadDirectory('slash', (command) => command?.data?.name),
    prefix: loadDirectory('prefix', (command) => command?.name),
  };
};
