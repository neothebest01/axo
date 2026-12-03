const { readFile, rename, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { aiChat } = require('../../../config.json');

const memoryPath = join(__dirname, '..', '..', '..', 'data', '.ai-chat-history.json');
const maxConversations = 100;
const maxHistoryMessages = 12;
const maxHistoryCharacters = 6000;
const maxStoredMessageCharacters = 2500;
let memory;
let pending = Promise.resolve();

async function loadMemory() {
  try {
    const { conversations } = JSON.parse(await readFile(memoryPath, 'utf8'));
    return conversations.map((conversation) => ({
      ...conversation,
      channelId: conversation.channelId ?? aiChat.channelId,
    }));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function saveMemory(value) {
  const temporaryPath = `${memoryPath}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(value), { mode: 0o600 });
  await rename(temporaryPath, memoryPath);
}

function useMemory(operation) {
  const result = pending.then(async () => {
    memory ??= await loadMemory();
    return operation(memory);
  });
  pending = result.catch(() => {});
  return result;
}

function readConversation(userId, channelId) {
  return useMemory((conversations) => conversations.find((conversation) => (
    conversation.userId === userId && conversation.channelId === channelId
  ))?.history ?? []);
}

function saveConversation(userId, channelId, messages) {
  const history = messages.slice(-maxHistoryMessages).map(({ role, content }) => ({
    role,
    content: content.slice(0, maxStoredMessageCharacters).replace(/[\uD800-\uDBFF]$/u, ''),
  }));
  let characters = history.reduce((total, { content }) => total + content.length, 0);
  while (characters > maxHistoryCharacters) {
    const [question, answer] = history.splice(0, 2);
    characters -= question.content.length + answer.content.length;
  }

  return useMemory(async (current) => {
    const conversations = current.filter((conversation) => (
      conversation.userId !== userId || conversation.channelId !== channelId
    ));
    conversations.push({ userId, channelId, history });
    const next = conversations.slice(-maxConversations);
    await saveMemory({ conversations: next });
    memory = next;
  });
}

module.exports = { readConversation, saveConversation };
