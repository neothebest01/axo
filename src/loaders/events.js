const { readdirSync } = require('node:fs');
const { join } = require('node:path');

module.exports = function loadEvents(client) {
  const directory = join(__dirname, '..', 'events');

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;

    const event = require(join(directory, entry.name));
    if (typeof event?.name !== 'string' || !event.name || typeof event.execute !== 'function') {
      throw new Error(`Sự kiện không hợp lệ trong events/${entry.name}`);
    }

    const listener = async (...args) => {
      try {
        await event.execute(...args);
      } catch (error) {
        console.error(`Lỗi khi xử lý ${event.name}:`, error);
      }
    };

    if (event.once) {
      client.once(event.name, listener);
    } else {
      client.on(event.name, listener);
    }
  }
};
