const { join } = require('node:path');
const { AttachmentBuilder, EmbedBuilder, Events } = require('discord.js');
const { greeting, welcome } = require('../../config.json');

const welcomeImageName = 'welcome-snow.gif';
const welcomeImagePath = join(__dirname, '..', '..', 'assets', welcomeImageName);

async function sendWelcomeEmbed(guild, memberMention) {
  const { channelId: welcomeChannelId, description } = welcome;
  const channel = welcomeChannelId
    ? guild.channels.cache.get(welcomeChannelId)
    : guild.systemChannel;
  if (!channel?.isSendable()) {
    console.warn(`Welcome: không tìm thấy kênh có thể gửi tin nhắn (${welcomeChannelId ?? 'kênh hệ thống'}).`);
    return;
  }

  const image = new AttachmentBuilder(welcomeImagePath, { name: welcomeImageName });
  const descriptionText = Array.isArray(description) ? description.join('\n') : description;
  const embed = new EmbedBuilder()
    .setColor(0xF2F2F2)
    .setDescription(descriptionText.replaceAll('{member}', memberMention))
    .setImage(`attachment://${welcomeImageName}`)
    .setFooter({ text: 'ꉂ(˵˃ ᗜ ˂˵)     ⠀ ⠀hiiiiiiiiiiiii ⠀ ⠀ ⠀' });

  await channel.send({ embeds: [embed], files: [image] });
}

async function sendRoleGreeting(member, memberMention) {
  const { channelId: greetingChannelId, roleId: welcomeRoleId } = greeting;
  const channel = member.guild.channels.cache.get(greetingChannelId);
  if (!channel?.isSendable()) {
    console.warn(`Welcome: không tìm thấy kênh gửi lời gọi role (${greetingChannelId}).`);
    return;
  }

  await channel.send({
    content: `<@&${welcomeRoleId}> lên chào ${memberMention}`,
    allowedMentions: {
      parse: [],
      roles: [welcomeRoleId],
      users: [member.id],
    },
  });
}

module.exports = {
  name: Events.GuildMemberAdd,

  async execute(member) {
    if (member.user.bot) return;

    const memberMention = `<@${member.id}>`;
    await Promise.all([
      sendWelcomeEmbed(member.guild, memberMention),
      sendRoleGreeting(member, memberMention),
    ]);
  },
};
