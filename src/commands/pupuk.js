import { SlashCommandBuilder } from 'discord.js';
import { buyFertilizer, fertilize, fmt, fmtTime } from '../game.js';

export const data = new SlashCommandBuilder()
  .setName('pupuk').setDescription('Beli pupuk atau percepat pertumbuhan tanaman')
  .addSubcommand((s) => s.setName('beli').setDescription('Beli pupuk').addIntegerOption((o) => o.setName('jumlah').setDescription('Jumlah pupuk').setMinValue(1).setMaxValue(100)))
  .addSubcommand((s) => s.setName('pakai').setDescription('Gunakan pupuk pada petak').addIntegerOption((o) => o.setName('petak').setDescription('Nomor petak').setRequired(true).setMinValue(1).setMaxValue(16)));

export async function execute(i) {
  if (i.options.getSubcommand() === 'beli') {
    const qty = i.options.getInteger('jumlah') ?? 1;
    const r = buyFertilizer(i.user.id, qty);
    if (!r.ok) return i.reply({ content: `❌ ${r.error}`, ephemeral: true });
    return i.reply(`🧪 Berhasil membeli **${r.qty} pupuk** seharga **${fmt(r.cost)}** 🪙. Gunakan perintah /pupuk pakai untuk mempercepat tanaman.`);
  }
  const r = fertilize(i.user.id, i.options.getInteger('petak'));
  if (!r.ok) return i.reply({ content: `❌ ${r.error}`, ephemeral: true });
  await i.reply(`🧪 Petak **#${r.slot}** dipupuk! Waktu tumbuh dipangkas **${fmtTime(r.saved)}**. Sisa waktu: **${fmtTime(r.remaining)}**.`);
}
