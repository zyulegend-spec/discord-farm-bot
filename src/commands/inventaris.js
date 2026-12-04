import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { getCrop } from '../crops.js';
import { getInventory } from '../game.js';

export const data = new SlashCommandBuilder().setName('inventaris').setDescription('Lihat benih & hasil panenmu');

export async function execute(i) {
  const items = getInventory(i.user.id);
  const fmtList = (prefix, label) =>
    items.filter((x) => x.item.startsWith(prefix))
      .map((x) => { const c = getCrop(x.item.split(':')[1]); return `${c.emoji} ${c.name} ×${x.qty}`; })
      .join('\n') || '_kosong_';
  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle('🎒 Inventaris')
    .addFields(
      { name: 'Benih', value: fmtList('seed:'), inline: true },
      { name: 'Hasil panen', value: fmtList('crop:'), inline: true },
      { name: '🧪 Pupuk', value: `${items.find((x) => x.item === 'fertilizer')?.qty ?? 0} buah`, inline: true },
    );
  await i.reply({ embeds: [embed] });
}
