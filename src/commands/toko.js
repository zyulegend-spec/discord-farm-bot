import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { CROPS } from '../crops.js';
import { fmt, getPlayer, landPrice, levelOf, marketMultiplier, sellPriceToday } from '../game.js';

export const data = new SlashCommandBuilder().setName('toko').setDescription('Lihat harga benih & harga jual hari ini');

export async function execute(i) {
  const p = getPlayer(i.user.id);
  const lvl = levelOf(p.xp);
  const lines = CROPS.map((c) => {
    const m = marketMultiplier(c.id);
    const trend = m > 1.05 ? '📈' : m < 0.95 ? '📉' : '➖';
    const lock = lvl < c.level ? ` 🔒 (Lv ${c.level})` : '';
    return `${c.emoji} **${c.name}**${lock}\n└ Benih **${fmt(c.seedPrice)}** 🪙 · Jual hari ini **${fmt(sellPriceToday(c))}** 🪙 ${trend} · Tumbuh ${c.growMin} mnt · +${c.xp} XP`;
  });
  const embed = new EmbedBuilder()
    .setColor(0xfee75c)
    .setTitle('🏪 Toko Benih')
    .setDescription(lines.join('\n\n'))
    .setFooter({ text: `Lahan baru: ${fmt(landPrice(p.plots))} 🪙 (/beli-lahan) · Harga jual berubah tiap hari` });
  await i.reply({ embeds: [embed] });
}
