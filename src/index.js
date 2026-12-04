import 'dotenv/config';
import { Client, Collection, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { loadCommands } from './loadCommands.js';

if (!process.env.DISCORD_TOKEN) {
  console.error('DISCORD_TOKEN belum diisi. Salin .env.example menjadi .env dan isi nilainya.');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] }); // slash command tidak butuh intent khusus
client.commands = new Collection();
for (const cmd of await loadCommands()) client.commands.set(cmd.data.name, cmd);

client.once(Events.ClientReady, (c) => {
  console.log(`🌾 Bot online sebagai ${c.user.tag} (${client.commands.size} command)`);
  console.log(`📡 Terhubung ke ${c.guilds.cache.size} server`);
});

client.on(Events.Error, (err) => console.error('Discord client error:', err));
process.on('unhandledRejection', (reason) => console.error('Unhandled promise rejection:', reason));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    console.log(`\\nMenerima ${signal}, mematikan bot dengan aman...`);
    await client.destroy();
    process.exit(0);
  });
}

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const cmd = client.commands.get(interaction.commandName);
  if (!cmd) return;
  try {
    await cmd.execute(interaction);
  } catch (err) {
    console.error(`Error di /${interaction.commandName}:`, err);
    const msg = { content: '❌ Terjadi kesalahan di sisi bot. Coba lagi nanti.', flags: MessageFlags.Ephemeral };
    if (interaction.replied || interaction.deferred) await interaction.followUp(msg).catch(() => {});
    else await interaction.reply(msg).catch(() => {});
  }
});

client.login(process.env.DISCORD_TOKEN);
