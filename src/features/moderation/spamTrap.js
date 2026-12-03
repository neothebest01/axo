const { ChannelType, EmbedBuilder, PermissionFlagsBits, RESTJSONErrorCodes } = require('discord.js');
const { spamTrap } = require('../../../config.json');

const warningTitle = 'KHÔNG GỬI TIN NHẮN TẠI KÊNH NÀY';
const pendingKicks = new Set();
let active = false;

async function publishSpamTrapWarning(client) {
  active = false;
  const channel = await client.channels.fetch(spamTrap.channelId);
  if (channel?.type !== ChannelType.GuildText) throw new Error('Kênh bẫy spam phải là kênh văn bản.');

  const bot = await channel.guild.members.fetchMe();
  const permissions = channel.permissionsFor(bot);
  if (!permissions?.has([
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.ReadMessageHistory,
    PermissionFlagsBits.EmbedLinks,
    PermissionFlagsBits.ManageMessages,
  ]) || !bot.permissions.has(PermissionFlagsBits.KickMembers)) {
    throw new Error('Bot thiếu quyền gửi embed, đọc hoặc xóa tin nhắn trong kênh bẫy spam, hoặc thiếu quyền kick thành viên.');
  }

  const embed = new EmbedBuilder()
    .setColor(0xED4245)
    .setTitle(warningTitle)
    .setDescription(spamTrap.description.join('\n'))
    .toJSON();

  const pageSize = 100;
  let before;
  while (true) {
    const page = await channel.messages.fetch({ limit: pageSize, before, cache: false });
    const warning = page.find((message) => message.author.id === client.user.id
      && message.embeds.length === 1 && message.embeds[0].title === warningTitle);
    if (warning) {
      if (!warning.embeds[0].equals(embed)) await warning.edit({ embeds: [embed] });
      active = true;
      return;
    }
    if (page.size < pageSize) break;
    before = page.last().id;
  }

  await channel.send({ embeds: [embed] });
  active = true;
}

async function moderateSpamTrapMessage(message) {
  if (!active || message.system || message.author.id === message.client.user.id) return;

  try {
    await message.delete();
  } catch (error) {
    if (error.code !== RESTJSONErrorCodes.UnknownMessage) throw error;
  }

  const userId = message.author.id;
  if (message.webhookId || pendingKicks.has(userId)) return;

  pendingKicks.add(userId);
  try {
    const member = await message.guild.members.fetch({ user: userId, force: true });
    if (member.kickable) {
      await member.kick('Đã gửi tin nhắn trong kênh bẫy spam có cảnh báo.');
    } else {
      console.warn(`Bẫy spam: không thể kick thành viên ${userId} do quyền hoặc thứ bậc role.`);
    }
  } catch (error) {
    if (error.code !== RESTJSONErrorCodes.UnknownMember) throw error;
  } finally {
    pendingKicks.delete(userId);
  }
}

module.exports = { moderateSpamTrapMessage, publishSpamTrapWarning };
