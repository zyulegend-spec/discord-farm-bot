import { SlashCommandBuilder } from 'discord.js';
import { cropChoices } from '../crops.js';
import { fmt, sell } from '../game.js';

export const data = new SlashCommandBuilder()
  .setName('jual')
  .setDescription('Jual hasil panen; jumlah hanya berlaku jika jenis hasil dipilih')
  .addStringOption((o) => o.setName('hasil').setDescription('Hasil panen yang dijual').addChoices(...cropChoices))
  .addIntegerOption((o) => o.setName('jumlah').setDescription('Jumlah (kosongkan = semua stok)').setMinValue(1));

export async function execute(i) {
  const r = sell(i.user.id, i.options.getString('hasil'), i.options.getInteger('jumlah'));
  if (!r.ok) return i.reply({ content: `❌ ${r.error}`, flags: 64 });
  const list = r.lines.map((l) => `${l.crop.emoji} ${l.crop.name} ×${l.n} → ${fmt(l.earned)} 🪙`).join('\n');
  await i.reply(`💰 **Terjual!**\n${list}\n\n**Total: ${fmt(r.total)}** 🪙`);
}
