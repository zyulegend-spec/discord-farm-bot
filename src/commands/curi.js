import { SlashCommandBuilder } from 'discord.js';
import { cropChoices } from '../crops.js';
import { fmt, steal } from '../game.js';

export const data = new SlashCommandBuilder()
  .setName('curi')
  .setDescription('Coba curi hasil panen pemain lain')
  .addUserOption((o) => o.setName('petani').setDescription('Pemain yang dituju').setRequired(true))
  .addStringOption((o) => o.setName('hasil').setDescription('Hasil yang ingin dicuri (kosongkan = acak)').addChoices(...cropChoices));

export async function execute(i) {
  const target = i.options.getUser('petani');
  if (target.bot) return i.reply({ content: '❌ Kamu tidak bisa mencuri dari akun bot.', flags: 64 });
  const r = steal(i.user.id, target.id, i.options.getString('hasil'));
  if (!r.ok) return i.reply({ content: `❌ ${r.error}`, flags: 64 });
  await i.reply(`🥷 Berhasil mencuri **${fmt(r.stolen)}× ${r.crop.emoji} ${r.crop.name}** dari ${target}!`);
}
