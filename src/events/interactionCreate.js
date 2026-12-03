const { Events, MessageFlags } = require('discord.js');
const { areCommandsDisabled } = require('../features/channel-commands');
const { handleTicketInteraction } = require('../features/tickets');

module.exports = {
  name: Events.InteractionCreate,

  async execute(interaction) {
    if (interaction.isButton()) {
      await handleTicketInteraction(interaction);
      return;
    }
    if (!interaction.isChatInputCommand()) return;

    const command = interaction.client.commands.slash.get(interaction.commandName);
    if (!command) return;

    if (await areCommandsDisabled(interaction.channelId)) {
      await interaction.reply({
        content: 'Lệnh bot đang tắt trong kênh này.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await command.execute(interaction);
  },
};
