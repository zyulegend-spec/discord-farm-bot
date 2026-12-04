import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { getCrop } from '../crops.js';
import { fmtTime, getPlayer, getPlots } from '../game.js';

export const data = new SlashCommandBuilder().setName('ladang').setDescription('Lihat kondisi ladangmu');

export async function execute(i) {
  const p = getPlayer(i.user.id);
  const bySlot = new Map(getPlots(i.user.id).map((r) => [r.slot, r]));
  const now = Date.now();
  const lines = [];
  for (let s = 0; s < p.plots; s++) {
    const r = bySlot.get(s);
    if (!r) { lines.push(`\`#${s + 1}\` 🟫 Kosong`); continue; }
    const crop = getCrop(r.crop);
    lines.push(r.ready_at <= now
      ? `\`#${s + 1}\` ✅ ${crop.emoji} ${crop.name} — **siap panen!**`
      : `\`#${s + 1}\` 🌱 ${crop.emoji} ${crop.name} — ${fmtTime(r.ready_at - now)} lagi`);
  }
  const embed = new EmbedBuilder()
    .setColor(0x8b5a2b)
    .setTitle(`🌾 Ladang ${i.user.displayName}`)
    .setDescription(lines.join('\n'));
  await i.reply({ embeds: [embed] });
}
