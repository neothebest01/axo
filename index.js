require('dotenv').config();

const { Client, Events, GatewayIntentBits, Partials } = require('discord.js');
const loadCommands = require('./src/loaders/commands');
const loadEvents = require('./src/loaders/events');

const token = process.env.DISCORD_TOKEN?.trim();

if (!token) {
  console.error('Thiếu DISCORD_TOKEN. Hãy thêm token của bot vào file .env.');
  process.exitCode = 1;
} else {
  const client = new Client({
    partials: [Partials.Message],
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.commands = loadCommands();
  loadEvents(client);

  client.on(Events.Error, (error) => {
    console.error('Lỗi Discord:', error.message);
  });

  client.login(token).catch((error) => {
    console.error('Không thể đăng nhập Discord:', error.message);
    client.destroy();
    process.exitCode = 1;
  });
}
