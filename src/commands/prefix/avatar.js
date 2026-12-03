module.exports = {
  name: 'avatar',
  aliases: ['av', 'avt'],

  async execute(message) {
    const user = message.mentions.users.first() ?? message.author;
    await message.reply({
      content: user.displayAvatarURL({ size: 1024 }),
      allowedMentions: { repliedUser: false },
    });
  },
};
