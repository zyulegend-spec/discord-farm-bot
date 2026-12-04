import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { MAX_PLOTS, fmt, getPlayer, getPlots, landPrice, levelOf, xpForLevel } from '../game.js';

export const data = new SlashCommandBuilder().setName('profil').setDescription('Lihat profil petanimu');

export async function execute(i) {
  const p = getPlayer(i.user.id);
  const lvl = levelOf(p.xp);
  const embed = new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle(`🧑‍🌾 Petani ${i.user.displayName}`)
    .addFields(
      { name: '🪙 Koin', value: fmt(p.coins), inline: true },
      { name: '⭐ Level', value: `${lvl} (${fmt(p.xp)}/${fmt(xpForLevel(lvl + 1))} XP)`, inline: true },
      { name: '🟫 Lahan', value: `${getPlots(i.user.id).length}/${p.plots} terisi (maks ${MAX_PLOTS})`, inline: true },
      { name: '🏷️ Lahan berikutnya', value: p.plots >= MAX_PLOTS ? 'Maksimal' : `${fmt(landPrice(p.plots))} 🪙`, inline: true },
    );
  await i.reply({ embeds: [embed] });
}
