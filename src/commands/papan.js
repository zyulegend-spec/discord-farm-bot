import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { fmt, leaderboard, levelOf } from '../game.js';

export const data = new SlashCommandBuilder().setName('papan').setDescription('Papan peringkat petani terkaya');

export async function execute(i) {
  const rows = leaderboard(10);
  const medals = ['🥇', '🥈', '🥉'];
  const text = rows.length
    ? rows.map((r, n) => `${medals[n] ?? `**${n + 1}.**`} <@${r.user_id}> — ${fmt(r.coins)} 🪙 · Lv ${levelOf(r.xp)} · ${r.plots} lahan`).join('\n')
    : '_Belum ada pemain._';
  const embed = new EmbedBuilder().setColor(0xf1c40f).setTitle('🏆 Petani Terkaya').setDescription(text);
  await i.reply({ embeds: [embed], allowedMentions: { parse: [] } });
}
