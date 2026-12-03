const { readFile, rename, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { Events, PermissionFlagsBits } = require('discord.js');
const { info, rule } = require('../../config.json');

const posts = [
  { ...rule, key: 'rule', title: 'Nội quy', legacyFooters: ['Nội quy máy chủ'] },
  { ...info, key: 'info', title: 'Thông tin server', legacyFooters: ['axo', 'Thông tin máy chủ'] },
];

async function readPublishedState(statePath, channelId) {
  try {
    const saved = JSON.parse(await readFile(statePath, 'utf8'));
    return saved.channelId === channelId ? saved : {};
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

async function savePublishedState(statePath, state) {
  const temporaryPath = `${statePath}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(state), 'utf8');
  await rename(temporaryPath, statePath);
}

async function findPublishedMessage(channel, botId, matches) {
  const pageSize = 100;
  let before;

  while (true) {
    const messages = await channel.messages.fetch({ limit: pageSize, before, cache: false });
    const published = messages.find((message) => message.author.id === botId && matches(message));
    if (published) return published;
    if (messages.size < pageSize) return null;
    before = messages.last().id;
  }
}

async function publishPost(client, { key, channelId, title, description, legacyFooters }) {
  const content = (Array.isArray(description) ? description.join('\n') : description).trim();
  if (!channelId.trim() || !content) return;

  try {
    const channel = await client.channels.fetch(channelId.trim());
    if (!channel?.isSendable() || !channel.guild || !channel.messages) {
      throw new Error('Kênh không hỗ trợ gửi và đọc tin nhắn.');
    }

    const botMember = await channel.guild.members.fetchMe();
    const permissions = channel.permissionsFor(botMember);
    if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory])) {
      throw new Error('Bot cần quyền Xem kênh và Đọc lịch sử tin nhắn.');
    }

    if (content.length > 2000) {
      throw new Error('Tin nhắn vượt quá 2.000 ký tự.');
    }

    const statePath = join(__dirname, '..', '..', 'data', `.published-${key}.json`);
    const saved = await readPublishedState(statePath, channel.id);
    const published = await findPublishedMessage(channel, client.user.id, (message) => {
      if (message.id === saved.messageId || (saved.pendingContent && message.content === saved.pendingContent)) return true;
      if (message.content || message.embeds.length !== 1) return false;
      const [embed] = message.embeds;
      return embed.footer
        ? legacyFooters.includes(embed.footer.text) && (!embed.title || embed.title === title)
        : embed.title === title;
    });

    if (published?.content === content) {
      if (saved.messageId !== published.id || saved.pendingContent) {
        await savePublishedState(statePath, { channelId: channel.id, messageId: published.id });
      }
      return;
    }

    const sendPermission = channel.isThread() ? PermissionFlagsBits.SendMessagesInThreads : PermissionFlagsBits.SendMessages;
    if (!permissions.has(sendPermission)) throw new Error('Bot cần quyền Gửi tin nhắn.');

    // Lưu nội dung sắp gửi để nhận ra tin nhắn nếu bot dừng giữa chừng.
    await savePublishedState(statePath, { channelId: channel.id, messageId: published?.id, pendingContent: content });
    if (published) await published.delete();
    const sent = await channel.send({ content, allowedMentions: { parse: [] } });
    await savePublishedState(statePath, { channelId: channel.id, messageId: sent.id });
  } catch (error) {
    console.error(`Lỗi đăng "${title}" vào kênh ${channelId}:`, error.message);
  }
}

module.exports = {
  name: Events.ClientReady,
  once: true,

  async execute(client) {
    await Promise.all(posts.map((post) => publishPost(client, post)));
  },
};
