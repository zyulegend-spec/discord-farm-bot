import { SlashCommandBuilder } from 'discord.js';
import { getCrop } from '../crops.js';
import { harvest } from '../game.js';

export const data = new SlashCommandBuilder().setName('panen').setDescription('Panen semua tanaman yang sudah siap');

export async function execute(i) {
  const r = harvest(i.user.id);
  if (!r.ok) return i.reply({ content: `❌ ${r.error}`, flags: 64 });
  const list = Object.entries(r.got).map(([id, n]) => `${getCrop(id).emoji} ${getCrop(id).name} ×${n}`).join('\n');
  let msg = `🧺 **Panen berhasil!**\n${list}\n\n+${r.xp} XP\n${r.weather.emoji} Cuaca ${r.weather.name}: peluang hasil ganda ${Math.round(r.weather.bonus * 100)}%.`;
  if (r.levelUp) msg += `\n🎉 **Naik ke level ${r.levelUp}!** Cek \`/toko\` untuk benih baru.`;
  await i.reply(msg);
}
