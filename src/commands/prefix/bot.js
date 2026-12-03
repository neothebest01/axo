const { PermissionFlagsBits } = require('discord.js');
const { setCommandsDisabled } = require('../../features/channel-commands');

function canManageCommands(message) {
  return message.inGuild()
    && message.member?.permissionsIn(message.channel).has(PermissionFlagsBits.ManageChannels);
}

function getMode(args) {
  const mode = args[0]?.toLowerCase();
  if (args.length === 1 && (mode === 'on' || mode === 'off')) return mode;
}

module.exports = {
  name: 'bot',

  canToggle(message, args) {
    return Boolean(getMode(args) && canManageCommands(message));
  },

  async execute(message, args) {
    if (!message.inGuild()) {
      await message.reply('Lệnh này dùng trong kênh của máy chủ Discord.');
      return;
    }
    if (!canManageCommands(message)) {
      await message.reply('Bạn cần quyền Quản lý kênh để bật hoặc tắt lệnh bot.');
      return;
    }

    const mode = getMode(args);
    if (!mode) {
      await message.reply('Dùng `a?bot off` để tắt hoặc `a?bot on` để bật lệnh trong kênh này.');
      return;
    }

    const disabled = mode === 'off';
    await setCommandsDisabled(message.channelId, disabled);
    await message.reply(disabled
      ? 'Đã tắt lệnh bot trong kênh này. Dùng `a?bot on` để bật lại.'
      : 'Đã bật lệnh bot trong kênh này.');
  },
};
