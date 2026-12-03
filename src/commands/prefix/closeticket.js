const { deleteCurrentTicket } = require('../../features/tickets');

module.exports = {
  name: 'closeticket',
  aliases: ['ct'],
  execute: deleteCurrentTicket,
};
