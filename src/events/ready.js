const { ActivityType, ApplicationCommandType, Events } = require('discord.js');

const states = [
  'axo on top',
  'axo is the best',
];

async function removeLegacyCustomRoleCommand(commands) {
  try {
    const registered = await commands.fetch({ cache: false });
    const legacy = registered.find((command) => command.name === 'customrole' && command.type === ApplicationCommandType.ChatInput);
    if (legacy) await commands.delete(legacy.id);
  } catch (error) {
    console.error('Không thể gỡ lệnh /customrole:', error.message);
  }
}

async function ready(client) {
  let stateIndex = 0;

  function updatePresence() {
    client.user.setPresence({
      status: 'online',
      activities: [
        {
          name: 'Custom Status',
          type: ActivityType.Custom,
          state: states[stateIndex],
        },
      ],
    });

    stateIndex = (stateIndex + 1) % states.length;
  }

  updatePresence();
  setInterval(() => {
    if (client.isReady()) updatePresence();
  }, 60_000).unref();

  console.log(`Bot đã đăng nhập: ${client.user.tag}`);

  await Promise.all([
    removeLegacyCustomRoleCommand(client.application.commands),
    ...Array.from(client.commands.slash.values(), async (command) => {
      try {
        await client.application.commands.create(command.data);
      } catch (error) {
        console.error(`Không thể đăng ký /${command.data.name}:`, error.message);
      }
    }),
  ]);
}

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute: ready,
};
