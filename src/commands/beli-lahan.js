import { SlashCommandBuilder } from 'discord.js';
import { buyLand, fmt } from '../game.js';

export const data = new SlashCommandBuilder().setName('beli-lahan').setDescription('Beli satu petak lahan baru');

export async function execute(i) {
  const r = buyLand(i.user.id);
  if (!r.ok) return i.reply({ content: `❌ ${r.error}`, flags: 64 });
  await i.reply(`🏡 Kamu membeli lahan baru seharga **${fmt(r.cost)}** 🪙. Sekarang punya **${r.plots} petak**!`);
}
