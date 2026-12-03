const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  ComponentType,
  EmbedBuilder,
  MessageFlags,
  OverwriteType,
  PermissionFlagsBits,
} = require('discord.js');
const { ticket } = require('../../../config.json');

const openButtonId = 'winter-ticket:open';
const closeButtonId = 'winter-ticket:close';
const confirmDeleteId = 'winter-ticket:confirm-delete';
const cancelDeleteId = 'winter-ticket:cancel-delete';
const deleteConfirmationTimeout = 30_000;
const ticketTopicPrefix = 'winter-ticket:';
const openingTickets = new Set();
const supportRoleId = ticket.supportRoleId;
const staffRoleIds = [...new Set([supportRoleId, ...ticket.staffRoleIds])];
const ticketAccess = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
];

function buttonRow(id, label, style) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style),
  );
}

async function publishTicketPanel(client) {
  const channel = await client.channels.fetch(ticket.panelChannelId);
  if (channel?.type !== ChannelType.GuildText) throw new Error('Kênh bảng ticket phải là kênh văn bản.');

  const permissions = channel.permissionsFor(await channel.guild.members.fetchMe());
  if (!permissions?.has([...ticketAccess, PermissionFlagsBits.EmbedLinks])) {
    throw new Error('Bot cần quyền xem, gửi tin nhắn, đọc lịch sử và nhúng liên kết trong kênh bảng ticket.');
  }

  const embeds = [ticket.rules, ticket.guidance].map((lines) => (
    new EmbedBuilder().setColor(0xF2F2F2).setDescription(lines.join('\n')).toJSON()
  ));
  const components = [buttonRow(openButtonId, ticket.openButtonLabel, ButtonStyle.Secondary)];
  const payload = { embeds, components };

  let before;
  while (true) {
    const page = await channel.messages.fetch({ limit: 100, before, cache: false });
    const existing = page.find((message) => message.author.id === client.user.id
      && message.components.some((row) => row.components.some((button) => button.customId === openButtonId)));
    if (existing) {
      const button = existing.components[0]?.components[0];
      const embedsMatch = existing.embeds.length === embeds.length
        && existing.embeds.every((embed, index) => embed.equals(embeds[index]));
      if (!embedsMatch || button?.label !== ticket.openButtonLabel || button.disabled || button.style !== ButtonStyle.Secondary) {
        await existing.edit(payload);
      }
      return;
    }
    if (page.size < 100) break;
    before = page.last().id;
  }

  await channel.send(payload);
}

async function openTicket(interaction) {
  const { guild, user, client } = interaction;
  const key = `${guild.id}:${user.id}`;
  if (openingTickets.has(key)) {
    await interaction.editReply('Bot đang mở ticket cho bạn.');
    return;
  }

  openingTickets.add(key);
  try {
    const category = await guild.channels.fetch(ticket.categoryId);
    if (category?.type !== ChannelType.GuildCategory) throw new Error('Category ticket không hợp lệ.');

    const topic = `${ticketTopicPrefix}open:${user.id}`;
    const channels = await guild.channels.fetch();
    const existing = channels.find((channel) => channel?.parentId === category.id && channel.topic === topic);
    if (existing) {
      await interaction.editReply(`Bạn đã có một ticket đang mở tại <#${existing.id}>.`);
      return;
    }

    const channel = await guild.channels.create({
      name: `ticket-${user.username}`,
      type: ChannelType.GuildText,
      parent: category.id,
      topic,
      permissionOverwrites: [
        { id: guild.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
        { id: user.id, type: OverwriteType.Member, allow: ticketAccess },
        { id: client.user.id, type: OverwriteType.Member, allow: [...ticketAccess, PermissionFlagsBits.EmbedLinks] },
        ...staffRoleIds.filter((id) => id && id !== guild.id)
          .map((id) => ({ id, type: OverwriteType.Role, allow: ticketAccess })),
      ],
    });

    try {
      await channel.send({
        content: `<@${user.id}> cần hỗ trợ nè <@&${supportRoleId}>`,
        allowedMentions: { parse: [], users: [user.id], roles: [supportRoleId] },
        embeds: [new EmbedBuilder()
          .setColor(0xcfcfcf)
          .setTitle('Ticket Opened')
          .setDescription('Vui lòng đợi nhân viên hỗ trợ. Bạn có thể mô tả vấn đề của mình trong khi chờ đợi.')],
        components: [buttonRow(closeButtonId, ' Close Ticket', ButtonStyle.Danger)],
      });
    } catch (error) {
      console.error(`Không gửi được lời chào vào ticket ${channel.id}:`, error.message);
    }
    await interaction.editReply(`Đã mở ticket tại <#${channel.id}>.`);
  } finally {
    openingTickets.delete(key);
  }
}

function getTicketDetails(channel) {
  if (channel?.type !== ChannelType.GuildText || channel.parentId !== ticket.categoryId) return null;
  const match = /^winter-ticket:(open|closed):(\d+)$/.exec(channel.topic);
  return match ? { status: match[1], ownerId: match[2] } : null;
}

function canManageTicket(ownerId, member, permissions) {
  if (!member) return false;
  return member.id === ownerId
    || staffRoleIds.some((id) => id !== member.guild.id && member.roles.cache.has(id))
    || permissions?.has(PermissionFlagsBits.ManageChannels);
}

async function closeTicket(interaction) {
  const channel = await interaction.guild.channels.fetch(interaction.channelId, { force: true });
  const details = getTicketDetails(channel);
  if (details?.status !== 'open') {
    await interaction.editReply('Ticket này đã đóng hoặc không còn tồn tại.');
    return;
  }

  const { ownerId } = details;
  if (!canManageTicket(ownerId, interaction.member, interaction.memberPermissions)) {
    await interaction.editReply('Chỉ người mở ticket hoặc Staff mới có thể đóng ticket này.');
    return;
  }

  const permissionOverwrites = channel.permissionOverwrites.cache.filter((entry) => entry.id !== ownerId).map((entry) => ({
    id: entry.id,
    type: entry.type,
    allow: entry.allow,
    deny: entry.deny,
  }));
  permissionOverwrites.push({ id: ownerId, type: OverwriteType.Member, deny: [PermissionFlagsBits.ViewChannel] });
  await channel.edit({ topic: `${ticketTopicPrefix}closed:${ownerId}`, permissionOverwrites });
  await interaction.editReply('Đã đóng ticket. Staff vẫn có thể xem lịch sử.');
}

async function deleteCurrentTicket(message, args) {
  if (!message.inGuild() || args.length > 0) {
    await message.reply('Dùng `a?ct` ngay trong ticket cần xóa và để trống phần sau lệnh.');
    return;
  }

  const channel = await message.guild.channels.fetch(message.channelId, { force: true });
  const details = getTicketDetails(channel);
  if (!details) {
    await message.reply('Lệnh này chỉ dùng trong kênh ticket.');
    return;
  }

  const member = message.member;
  if (!member || !canManageTicket(details.ownerId, member, channel.permissionsFor(member))) {
    await message.reply('Chỉ người mở ticket hoặc Staff mới có thể xóa ticket này.');
    return;
  }

  const prompt = await message.reply({
    content: 'Xóa vĩnh viễn ticket này và toàn bộ tin nhắn? Bạn có 30 giây để xác nhận.',
    allowedMentions: { repliedUser: false },
    components: [new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(confirmDeleteId).setLabel('Xác nhận xóa').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(cancelDeleteId).setLabel('Hủy').setStyle(ButtonStyle.Secondary),
    )],
  });

  let confirmation;
  try {
    confirmation = await prompt.awaitMessageComponent({
      componentType: ComponentType.Button,
      time: deleteConfirmationTimeout,
      filter: (interaction) => {
        if (interaction.customId !== confirmDeleteId && interaction.customId !== cancelDeleteId) return false;
        if (interaction.user.id === message.author.id) return true;
        void interaction.reply({ content: 'Chỉ người dùng lệnh mới có thể trả lời xác nhận này.', flags: MessageFlags.Ephemeral })
          .catch((error) => console.warn('Không thể trả lời xác nhận xóa ticket:', error.message));
        return false;
      },
    });
  } catch {
    await prompt.edit({ content: 'Đã hết thời gian xác nhận xóa ticket.', components: [] });
    return;
  }

  await confirmation.deferUpdate();
  if (confirmation.customId === cancelDeleteId) {
    await prompt.edit({ content: 'Đã hủy xóa ticket.', components: [] });
    return;
  }

  try {
    const current = await message.guild.channels.fetch(message.channelId, { force: true });
    const currentMember = await message.guild.members.fetch({ user: message.author.id, force: true });
    if (getTicketDetails(current)?.ownerId !== details.ownerId
      || !canManageTicket(details.ownerId, currentMember, current.permissionsFor(currentMember))) {
      await prompt.edit({ content: 'Ticket hoặc quyền xóa đã thay đổi. Hãy chạy lại lệnh trong ticket.', components: [] });
      return;
    }
    await current.delete(`Ticket của ${details.ownerId} được xóa bằng lệnh của ${message.author.id}`);
  } catch (error) {
    console.error(`Không thể xóa ticket ${message.channelId}:`, error.message);
    await prompt.edit({ content: 'Bot chưa xóa được ticket. Hãy kiểm tra quyền Quản lý kênh của bot.', components: [] });
  }
}

async function handleTicketInteraction(interaction) {
  if (!interaction.isButton() || !interaction.inGuild() || interaction.message.author.id !== interaction.client.user.id) return;
  const isOpen = interaction.customId === openButtonId && interaction.channelId === ticket.panelChannelId;
  const isClose = interaction.customId === closeButtonId && interaction.channel?.parentId === ticket.categoryId;
  if (!isOpen && !isClose) return;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  try {
    if (isOpen) await openTicket(interaction);
    else await closeTicket(interaction);
  } catch (error) {
    console.error('Lỗi xử lý ticket:', error.message);
    await interaction.editReply('Bot chưa xử lý được ticket. Hãy thử lại hoặc báo Staff kiểm tra.');
  }
}

module.exports = { deleteCurrentTicket, handleTicketInteraction, publishTicketPanel };
