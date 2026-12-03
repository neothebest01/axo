const { Events, MessageType, RESTJSONErrorCodes } = require('discord.js');
const { respondWithAi } = require('../features/ai-chat/aiChat');
const { areCommandsDisabled } = require('../features/channel-commands');
const { moderateDiscordInvite } = require('../features/moderation/inviteModeration');
const { aiChat, spamTrap } = require('../../config.json');
const { moderateSpamTrapMessage } = require('../features/moderation/spamTrap');

const prefix = 'a?';

async function addressesBot(message, botId) {
  if (message.mentions.parsedUsers.has(botId)) return true;
  if (message.type !== MessageType.Reply || message.reference?.channelId !== message.channelId
    || !message.reference.messageId) return false;

  try {
    const referenced = await message.fetchReference();
    return referenced.author.id === botId;
  } catch (error) {
    if (error.code === RESTJSONErrorCodes.UnknownMessage || error.code === RESTJSONErrorCodes.UnknownChannel) return false;
    throw error;
  }
}

module.exports = {
  name: Events.MessageCreate,

  async execute(message) {
    const content = message.content.trim();
    const isPrefixCommand = content.toLowerCase().startsWith(prefix);
    const [name, ...args] = isPrefixCommand ? content.slice(prefix.length).trim().split(/\s+/) : [];
    const commandName = name?.toLowerCase();
    const command = isPrefixCommand && !message.author.bot
      ? message.client.commands.prefix.get(commandName)
      : undefined;

    if (message.channelId === spamTrap.channelId && message.inGuild()) {
      if (commandName === 'bot' && command?.canToggle(message, args)) {
        await command.execute(message, args);
      } else {
        await moderateSpamTrapMessage(message);
      }
      return;
    }
    if (await moderateDiscordInvite(message)) return;
    if (message.author.bot) return;

    if (isPrefixCommand) {
      if (command && (commandName === 'bot' || !await areCommandsDisabled(message.channelId))) {
        await command.execute(message, args);
      }
      return;
    }

    if (!content || !message.inGuild() || message.system || message.webhookId) return;

    const botId = message.client.user.id;
    if (message.channelId !== aiChat.channelId
      && (message.guildId !== aiChat.guildId || !await addressesBot(message, botId))) return;
    const prompt = content.replaceAll(`<@${botId}>`, '').replaceAll(`<@!${botId}>`, '').trim();
    await respondWithAi(message, prompt);
  },
};
