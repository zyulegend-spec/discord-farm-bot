import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { loadCommands } from './loadCommands.js';

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error('Isi DISCORD_TOKEN dan CLIENT_ID di file .env dulu.');
  process.exit(1);
}

const body = (await loadCommands()).map((c) => c.data.toJSON());
const rest = new REST().setToken(DISCORD_TOKEN);

if (GUILD_ID) {
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body });
  console.log(`✅ ${body.length} command didaftarkan ke server ${GUILD_ID} (langsung aktif).`);
} else {
  await rest.put(Routes.applicationCommands(CLIENT_ID), { body });
  console.log(`✅ ${body.length} command didaftarkan global (bisa butuh waktu sampai ~1 jam).`);
}
