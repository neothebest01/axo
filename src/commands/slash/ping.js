const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Kiểm tra axo'),

  async execute(interaction) {
    await interaction.reply('Pong!');
  },
};
