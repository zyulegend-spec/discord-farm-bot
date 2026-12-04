import { SlashCommandBuilder } from 'discord.js';
import { claimDaily, fmt } from '../game.js';

export const data = new SlashCommandBuilder().setName('harian').setDescription('Ambil hadiah koin harian');

export async function execute(i) {
  const r = claimDaily(i.user.id);
  if (!r.ok) return i.reply({ content: `⏳ ${r.error}`, flags: 64 });
  await i.reply(`🎁 Hadiah harian: **+${fmt(r.reward)}** 🪙`);
}
