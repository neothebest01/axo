const { Events } = require('discord.js');
const { publishTicketPanel } = require('../features/tickets');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute: publishTicketPanel,
};
