const { Events } = require('discord.js');
const { moderateDiscordInvite } = require('../features/moderation/inviteModeration');

module.exports = {
  name: Events.MessageUpdate,

  async execute(previous, message) {
    if (previous.content !== message.content) await moderateDiscordInvite(message);
  },
};
