import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { weatherToday } from '../game.js';

export const data = new SlashCommandBuilder().setName('cuaca').setDescription('Lihat cuaca dan pengaruhnya pada hasil panen hari ini');

export async function execute(i) {
  const weather = weatherToday();
  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(`${weather.emoji} Cuaca Ladang Hari Ini: ${weather.name}`)
    .setDescription(weather.description)
    .addFields({ name: 'Peluang hasil panen ganda', value: `${Math.round(weather.bonus * 100)}%`, inline: true })
    .setFooter({ text: 'Cuaca berlaku untuk semua petani dan berubah setiap hari.' });
  await i.reply({ embeds: [embed] });
}
