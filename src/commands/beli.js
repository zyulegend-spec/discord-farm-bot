import { SlashCommandBuilder } from 'discord.js';
import { buySeed, fmt } from '../game.js';
import { cropChoices } from '../crops.js';

export const data = new SlashCommandBuilder()
  .setName('beli')
  .setDescription('Beli benih di toko')
  .addStringOption((o) => o.setName('benih').setDescription('Benih yang dibeli').setRequired(true).addChoices(...cropChoices))
  .addIntegerOption((o) => o.setName('jumlah').setDescription('Jumlah benih (default 1)').setMinValue(1).setMaxValue(500));

export async function execute(i) {
  const r = buySeed(i.user.id, i.options.getString('benih'), i.options.getInteger('jumlah') ?? 1);
  if (!r.ok) return i.reply({ content: `❌ ${r.error}`, flags: 64 });
  const qty = i.options.getInteger('jumlah') ?? 1;
  await i.reply(`🛒 Kamu membeli **${qty}× benih ${r.crop.emoji} ${r.crop.name}** seharga **${fmt(r.cost)}** 🪙.`);
}
