import { SlashCommandBuilder } from 'discord.js';
import { cropChoices } from '../crops.js';
import { fmtTime, plant } from '../game.js';

export const data = new SlashCommandBuilder()
  .setName('tanam')
  .setDescription('Tanam benih di lahanmu')
  .addStringOption((o) => o.setName('benih').setDescription('Benih yang ditanam').setRequired(true).addChoices(...cropChoices))
  .addIntegerOption((o) => o.setName('jumlah').setDescription('Jumlah petak (kosongkan = sebanyak mungkin)').setMinValue(1).setMaxValue(16));

export async function execute(i) {
  const r = plant(i.user.id, i.options.getString('benih'), i.options.getInteger('jumlah'));
  if (!r.ok) return i.reply({ content: `❌ ${r.error}`, flags: 64 });
  let msg = `🌱 Kamu menanam **${r.planted}× ${r.crop.emoji} ${r.crop.name}**. Siap panen dalam **${fmtTime(r.readyIn)}**.`;
  if (r.requested && r.planted < r.requested) msg += `\n_(Hanya ${r.planted} yang tertanam karena benih atau lahan kosong terbatas.)_`;
  await i.reply(msg);
}
