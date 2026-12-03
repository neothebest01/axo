const { RESTJSONErrorCodes } = require('discord.js');
const { inviteModeration, spamTrap } = require('../../../config.json');

const allowedRoles = new Set(inviteModeration.allowedRoleIds);
const inviteLink = /(?:^|[\s(<\[{"'\u0060>!|*_~,:;])(?:https?:\/\/)?(?:www\.discord\.gg\/|discord\.gg\/|(?:(?:www|canary|ptb)\.)?discord(?:app)?\.com\/invite\/)[a-z\d-]+(?=$|[\s/?#()[\]{}<>"'\u0060!|*_~.,:;])/iu;

async function moderateDiscordInvite(message) {
  if (message.guildId !== inviteModeration.guildId || message.channelId === spamTrap.channelId
    || !inviteLink.test(message.content ?? '')) return false;

  try {
    const current = message.partial ? await message.fetch() : message;
    if (current.system || current.author.id === current.client.user.id || !inviteLink.test(current.content)) return false;

    if (allowedRoles.size > 0 && !current.webhookId) {
      const member = current.member ?? await current.guild.members.fetch(current.author.id);
      if (member.roles.cache.some((role) => allowedRoles.has(role.id))) return false;
    }

    await current.delete();
    return true;
  } catch (error) {
    if (error.code === RESTJSONErrorCodes.UnknownMessage) return true;
    throw error;
  }
}

module.exports = { moderateDiscordInvite };
