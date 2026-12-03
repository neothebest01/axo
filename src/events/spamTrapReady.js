const { Events } = require('discord.js');
const { publishSpamTrapWarning } = require('../features/moderation/spamTrap');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute: publishSpamTrapWarning,
};
