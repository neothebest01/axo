const { EmbedBuilder, Events, MessageType } = require('discord.js');
const { boost } = require('../../config.json');

const boostMessageTypes = new Set([
  MessageType.GuildBoost,
  MessageType.GuildBoostTier1,
  MessageType.GuildBoostTier2,
  MessageType.GuildBoostTier3,
]);

module.exports = {
  name: Events.MessageCreate,

  async execute(message) {
    if (message.guildId !== boost.guildId || !boostMessageTypes.has(message.type)) return;

    const channelId = boost.channelId.trim();
    const channel = channelId ? await message.guild.channels.fetch(channelId) : message.channel;
    if (!channel?.isSendable()) {
      console.warn(`Boost: không tìm thấy kênh có thể gửi tin nhắn (${channelId || message.channelId}).`);
      return;
    }

    const userId = message.author.id;
    const content = boost.description.join('\n').replaceAll('${usermention}', `<@${userId}>`);
    const image = new EmbedBuilder()
      .setColor(0xcfcfcf)
      .setImage(boost.imageUrl);

    await channel.send({
      content,
      allowedMentions: { parse: [], users: [userId] },
      embeds: [image],
    });
  },
};
