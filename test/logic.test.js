// Tes logika game tanpa perlu koneksi ke Discord (pakai database in-memory).
process.env.DB_PATH = ':memory:';
import assert from 'node:assert/strict';
// import dinamis supaya DB_PATH sudah terset sebelum db.js dimuat
const { default: db } = await import('../src/db.js');
const g = await import('../src/game.js');
const { loadCommands } = await import('../src/loadCommands.js');

const U = 'user1';
const T0 = Date.now();

// pemain baru
let p = g.getPlayer(U);
assert.equal(p.coins, 100); assert.equal(p.plots, 2);

// validasi input defensif
assert.ok(!g.buySeed(U, 'wortel', 0).ok);
assert.ok(!g.buySeed(U, 'tidak-ada', 1).ok);
assert.ok(!g.plant(U, 'wortel', 0, T0).ok);
assert.ok(!g.sell(U, null, 1, T0).ok);

// beli benih: sukses, level terkunci, koin kurang
assert.ok(g.buySeed(U, 'wortel', 3).ok);
assert.equal(g.getPlayer(U).coins, 70);
assert.ok(!g.buySeed(U, 'stroberi', 1).ok);
assert.ok(!g.buySeed(U, 'wortel', 100).ok);

// tanam: dibatasi jumlah lahan (2), sisa benih 1
const pl = g.plant(U, 'wortel', null, T0);
assert.ok(pl.ok); assert.equal(pl.planted, 2);
assert.equal(g.itemQty(U, 'seed:wortel'), 1);
assert.ok(!g.plant(U, 'wortel', 1, T0).ok); // lahan penuh

// panen sebelum waktunya gagal, sesudahnya berhasil
assert.ok(!g.harvest(U, T0 + 1000).ok);
const h = g.harvest(U, T0 + 3 * 60_000);
assert.ok(h.ok); assert.equal(h.xp, 10);
const crops = g.itemQty(U, 'crop:wortel');
assert.ok(crops >= 2 && crops <= 4);
assert.equal(g.getPlots(U).length, 0);

// jual
const s = g.sell(U, 'wortel', null, T0);
assert.ok(s.ok); assert.equal(g.itemQty(U, 'crop:wortel'), 0);
assert.equal(g.getPlayer(U).coins, 70 + s.total);
assert.ok(!g.sell(U, null, null).ok);

// beli lahan
db.prepare('UPDATE players SET coins = 100000 WHERE user_id = ?').run(U);
const bl = g.buyLand(U);
assert.ok(bl.ok); assert.equal(bl.plots, 3); assert.equal(bl.cost, 250);

// harian: sekali per 24 jam
assert.ok(g.claimDaily(U, T0).ok);
assert.ok(!g.claimDaily(U, T0 + 1000).ok);
assert.ok(g.claimDaily(U, T0 + 25 * 3_600_000).ok);

// pupuk: beli dan gunakan untuk mempercepat tanaman
const fertPlayer = 'farmer-fertilizer';
g.getPlayer(fertPlayer);
db.prepare('UPDATE players SET coins = 500 WHERE user_id = ?').run(fertPlayer);
assert.ok(g.buySeed(fertPlayer, 'wortel', 1).ok);
assert.ok(g.buyFertilizer(fertPlayer, 2).ok);
assert.equal(g.itemQty(fertPlayer, 'fertilizer'), 2);
const plantedFert = g.plant(fertPlayer, 'wortel', 1, T0);
assert.ok(plantedFert.ok);
const beforeFert = g.getPlots(fertPlayer)[0].ready_at;
const usedFert = g.fertilize(fertPlayer, 1, T0);
assert.ok(usedFert.ok);
assert.ok(g.getPlots(fertPlayer)[0].ready_at < beforeFert);
assert.equal(g.itemQty(fertPlayer, 'fertilizer'), 1);
assert.ok(g.fertilize(fertPlayer, 1, T0).ok);
assert.equal(g.itemQty(fertPlayer, 'fertilizer'), 0);
assert.ok(!g.fertilize(fertPlayer, 1, T0).ok);
assert.ok(g.weatherToday(T0).name);

// level
assert.equal(g.levelOf(0), 1); assert.equal(g.levelOf(40), 2); assert.equal(g.levelOf(160), 3);

// papan peringkat & semua command termuat
assert.ok(g.leaderboard().length >= 2);
const cmds = await loadCommands();
assert.equal(cmds.length, 14);
cmds.forEach((c) => c.data.toJSON()); // validasi builder slash command

console.log(`✅ Semua tes lolos (${cmds.length} command valid)`);
