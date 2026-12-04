import db from './db.js';
import { CROPS, getCrop } from './crops.js';

export const START_COINS = 100;
export const START_PLOTS = 2;
export const MAX_PLOTS = 16;
const DAY = 24 * 60 * 60 * 1000;
const STEAL_COOLDOWN = 60 * 60 * 1000;
const NEW_PLAYER_PROTECTION = 24 * 60 * 60 * 1000;
export const FERTILIZER_PRICE = 35;
const FERTILIZER_REDUCTION = 0.25;

/* ---------- Util ---------- */
export const levelOf = (xp) => Math.floor(Math.sqrt(xp / 40)) + 1;
export const xpForLevel = (lvl) => 40 * (lvl - 1) ** 2;
export const fmt = (n) => n.toLocaleString('id-ID');

export function fmtTime(ms) {
  if (ms <= 0) return 'siap';
  const s = Math.ceil(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}d` : `${s}d`;
}

// Harga jual naik-turun tiap hari (0.85x - 1.15x), sama untuk semua pemain.
export function marketMultiplier(cropId, now = Date.now()) {
  const day = Math.floor(now / DAY);
  let h = 0;
  for (const ch of `${cropId}${day}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return 0.85 + (h % 31) / 100;
}
export const sellPriceToday = (crop) => Math.round(crop.sellPrice * marketMultiplier(crop.id));

// Cuaca harian konsisten untuk semua pemain dan berubah setiap hari.
const WEATHER = [
  { id: 'cerah', name: 'Cerah', emoji: '☀️', bonus: 0.65, description: 'Peluang hasil panen ganda meningkat.' },
  { id: 'berawan', name: 'Berawan', emoji: '☁️', bonus: 0.50, description: 'Cuaca stabil, cocok untuk bertani.' },
  { id: 'hujan', name: 'Hujan', emoji: '🌧️', bonus: 0.75, description: 'Peluang hasil panen ganda meningkat.' },
  { id: 'badai', name: 'Badai', emoji: '⛈️', bonus: 0.35, description: 'Cuaca kurang bersahabat, hasil panen ganda lebih jarang.' },
];
export function weatherToday(now = Date.now()) {
  const day = Math.floor(now / DAY);
  let hash = 2166136261;
  for (const ch of String(day)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return WEATHER[hash % WEATHER.length];
}

export const landPrice = (plots) => Math.round((250 * 1.6 ** (plots - START_PLOTS)) / 10) * 10;

/* ---------- Pemain & inventaris ---------- */
export function getPlayer(userId) {
  db.prepare('INSERT OR IGNORE INTO players (user_id, coins, plots, created_at) VALUES (?, ?, ?, ?)')
    .run(userId, START_COINS, START_PLOTS, Date.now());
  return db.prepare('SELECT * FROM players WHERE user_id = ?').get(userId);
}

export const itemQty = (userId, item) =>
  db.prepare('SELECT qty FROM inventory WHERE user_id = ? AND item = ?').get(userId, item)?.qty ?? 0;

function addItem(userId, item, qty) {
  db.prepare(`INSERT INTO inventory (user_id, item, qty) VALUES (?, ?, ?)
              ON CONFLICT(user_id, item) DO UPDATE SET qty = qty + excluded.qty`).run(userId, item, qty);
}
function removeItem(userId, item, qty) {
  db.prepare('UPDATE inventory SET qty = qty - ? WHERE user_id = ? AND item = ?').run(qty, userId, item);
  db.prepare('DELETE FROM inventory WHERE user_id = ? AND qty <= 0').run(userId);
}

export const getInventory = (userId) =>
  db.prepare('SELECT item, qty FROM inventory WHERE user_id = ? AND qty > 0').all(userId);

export const getPlots = (userId) =>
  db.prepare('SELECT * FROM plots WHERE user_id = ? ORDER BY slot').all(userId);

/* ---------- Aksi game (semua atomic lewat transaction) ---------- */
export const buySeed = db.transaction((userId, cropId, qty) => {
  const crop = getCrop(cropId);
  if (!crop) return { ok: false, error: 'Jenis benih tidak dikenal.' };
  if (!Number.isSafeInteger(qty) || qty < 1 || qty > 500)
    return { ok: false, error: 'Jumlah pembelian harus 1–500 benih.' };
  const p = getPlayer(userId);
  if (levelOf(p.xp) < crop.level)
    return { ok: false, error: `Benih ${crop.name} butuh **level ${crop.level}**. Kamu baru level ${levelOf(p.xp)}.` };
  const cost = crop.seedPrice * qty;
  if (p.coins < cost)
    return { ok: false, error: `Koin kurang! Butuh **${fmt(cost)}** 🪙, kamu punya ${fmt(p.coins)} 🪙.` };
  db.prepare('UPDATE players SET coins = coins - ? WHERE user_id = ?').run(cost, userId);
  addItem(userId, `seed:${cropId}`, qty);
  return { ok: true, crop, cost };
});

export const plant = db.transaction((userId, cropId, qty, now = Date.now()) => {
  const crop = getCrop(cropId);
  if (!crop) return { ok: false, error: 'Jenis benih tidak dikenal.' };
  if (qty !== null && qty !== undefined && (!Number.isSafeInteger(qty) || qty < 1 || qty > MAX_PLOTS))
    return { ok: false, error: `Jumlah tanam harus 1–${MAX_PLOTS} petak.` };
  const p = getPlayer(userId);
  const have = itemQty(userId, `seed:${cropId}`);
  if (have === 0) return { ok: false, error: `Kamu tidak punya benih ${crop.name}. Beli dulu pakai \`/beli\`.` };

  const used = new Set(getPlots(userId).map((r) => r.slot));
  const free = [];
  for (let i = 0; i < p.plots; i++) if (!used.has(i)) free.push(i);
  if (free.length === 0) return { ok: false, error: 'Semua lahan sedang terisi. Tunggu panen atau beli lahan baru dengan `/beli-lahan`.' };

  const n = Math.min(qty ?? Infinity, have, free.length);
  const ins = db.prepare('INSERT INTO plots (user_id, slot, crop, planted_at, ready_at) VALUES (?, ?, ?, ?, ?)');
  for (let k = 0; k < n; k++) ins.run(userId, free[k], cropId, now, now + crop.growMin * 60_000);
  removeItem(userId, `seed:${cropId}`, n);
  return { ok: true, crop, planted: n, requested: qty, readyIn: crop.growMin * 60_000 };
});

export const harvest = db.transaction((userId, now = Date.now()) => {
  const before = levelOf(getPlayer(userId).xp);
  const ready = db.prepare('SELECT * FROM plots WHERE user_id = ? AND ready_at <= ?').all(userId, now);
  if (ready.length === 0) return { ok: false, error: 'Belum ada tanaman yang siap panen. Cek `/ladang`.' };

  const got = {};
  let xp = 0;
  const weather = weatherToday(now);
  for (const r of ready) {
    const crop = getCrop(r.crop);
    const amount = 1 + (Math.random() < weather.bonus ? 1 : 0); // cuaca memengaruhi peluang hasil ganda
    got[r.crop] = (got[r.crop] ?? 0) + amount;
    xp += crop.xp;
  }
  for (const [id, n] of Object.entries(got)) addItem(userId, `crop:${id}`, n);
  db.prepare('DELETE FROM plots WHERE user_id = ? AND ready_at <= ?').run(userId, now);
  db.prepare('UPDATE players SET xp = xp + ? WHERE user_id = ?').run(xp, userId);
  const after = levelOf(getPlayer(userId).xp);
  return { ok: true, got, xp, weather, levelUp: after > before ? after : null };
});

// cropId null = jual semua hasil panen. qty null = jual semua stok tanaman itu.
export const sell = db.transaction((userId, cropId, qty, now = Date.now()) => {
  getPlayer(userId);
  if (cropId && !getCrop(cropId)) return { ok: false, error: 'Jenis hasil panen tidak dikenal.' };
  if (qty !== null && qty !== undefined && (!Number.isSafeInteger(qty) || qty < 1))
    return { ok: false, error: 'Jumlah penjualan minimal 1.' };
  if (!cropId && qty !== null && qty !== undefined)
    return { ok: false, error: 'Pilih jenis hasil panen jika ingin menentukan jumlah. Kosongkan jumlah untuk menjual semua.' };
  const targets = cropId ? [getCrop(cropId)] : CROPS;
  const lines = [];
  let total = 0;
  for (const crop of targets) {
    const have = itemQty(userId, `crop:${crop.id}`);
    if (have === 0) continue;
    const n = Math.min(qty ?? have, have);
    const earned = n * Math.round(crop.sellPrice * marketMultiplier(crop.id, now));
    removeItem(userId, `crop:${crop.id}`, n);
    total += earned;
    lines.push({ crop, n, earned });
  }
  if (lines.length === 0) return { ok: false, error: 'Tidak ada hasil panen yang bisa dijual.' };
  db.prepare('UPDATE players SET coins = coins + ? WHERE user_id = ?').run(total, userId);
  return { ok: true, lines, total };
});

// Mencuri hasil panen pemain lain. cropId null = pilih stok acak.
export const steal = db.transaction((attackerId, victimId, cropId = null, now = Date.now()) => {
  if (attackerId === victimId)
    return { ok: false, error: 'Kamu tidak bisa mencuri dari dirimu sendiri.' };

  const attacker = getPlayer(attackerId);
  const victim = getPlayer(victimId);
  const stealLeft = attacker.last_steal + STEAL_COOLDOWN - now;
  if (stealLeft > 0)
    return { ok: false, error: `Curi lagi dalam **${Math.ceil(stealLeft / 60_000)} menit**.`, cooldown: true };
  if (now < victim.created_at + NEW_PLAYER_PROTECTION)
    return { ok: false, error: 'Pemain itu masih dalam perlindungan pemain baru selama 24 jam.' };

  const crops = getInventory(victimId)
    .filter((x) => x.item.startsWith('crop:'))
    .map((x) => ({ crop: getCrop(x.item.slice(5)), qty: x.qty }))
    .filter((x) => x.crop);

  const candidates = cropId
    ? crops.filter((x) => x.crop.id === cropId)
    : crops;
  if (candidates.length === 0)
    return { ok: false, error: 'Target tidak punya hasil panen yang bisa dicuri.' };

  db.prepare('UPDATE players SET last_steal = ? WHERE user_id = ?').run(now, attackerId);

  if (Math.random() >= 0.65)
    return { ok: false, error: 'Pencurian gagal! Target mendeteksi gerak-gerikmu.' };

  const target = candidates[Math.floor(Math.random() * candidates.length)];
  const percent = 10 + Math.floor(Math.random() * 16);
  const stolen = Math.max(1, Math.min(target.qty, Math.floor(target.qty * percent / 100)));
  removeItem(victimId, `crop:${target.crop.id}`, stolen);
  addItem(attackerId, `crop:${target.crop.id}`, stolen);

  return {
    ok: true,
    crop: target.crop,
    stolen,
    percent,
  };
});

export const buyFertilizer = db.transaction((userId, qty = 1) => {
  const p = getPlayer(userId);
  const cost = FERTILIZER_PRICE * qty;
  if (!Number.isInteger(qty) || qty < 1 || qty > 100) return { ok: false, error: 'Jumlah pupuk harus 1–100.' };
  if (p.coins < cost) return { ok: false, error: `Koin kurang! Butuh **${fmt(cost)}** 🪙, kamu punya ${fmt(p.coins)} 🪙.` };
  db.prepare('UPDATE players SET coins = coins - ? WHERE user_id = ?').run(cost, userId);
  addItem(userId, 'fertilizer', qty);
  return { ok: true, qty, cost };
});

export const fertilize = db.transaction((userId, slotNumber, now = Date.now()) => {
  const p = getPlayer(userId);
  if (!Number.isInteger(slotNumber) || slotNumber < 1 || slotNumber > p.plots)
    return { ok: false, error: `Pilih petak 1 sampai ${p.plots}.` };
  const have = itemQty(userId, 'fertilizer');
  if (have < 1) return { ok: false, error: 'Pupukmu habis. Beli dulu melalui `/pupuk beli`.' };
  const plot = db.prepare('SELECT * FROM plots WHERE user_id = ? AND slot = ?').get(userId, slotNumber - 1);
  if (!plot) return { ok: false, error: 'Petak itu masih kosong.' };
  if (plot.ready_at <= now) return { ok: false, error: 'Tanaman sudah siap panen, tidak perlu dipupuk lagi.' };
  const remaining = plot.ready_at - now;
  const saved = Math.max(1_000, Math.floor(remaining * FERTILIZER_REDUCTION));
  const newReadyAt = Math.max(now, plot.ready_at - saved);
  db.prepare('UPDATE plots SET ready_at = ? WHERE user_id = ? AND slot = ?').run(newReadyAt, userId, slotNumber - 1);
  removeItem(userId, 'fertilizer', 1);
  return { ok: true, saved, remaining: newReadyAt - now, slot: slotNumber };
});

export const buyLand = db.transaction((userId) => {
  const p = getPlayer(userId);
  if (p.plots >= MAX_PLOTS) return { ok: false, error: `Lahanmu sudah maksimal (${MAX_PLOTS} petak) 🎉` };
  const cost = landPrice(p.plots);
  if (p.coins < cost) return { ok: false, error: `Koin kurang! Lahan berikutnya **${fmt(cost)}** 🪙, kamu punya ${fmt(p.coins)} 🪙.` };
  db.prepare('UPDATE players SET coins = coins - ?, plots = plots + 1 WHERE user_id = ?').run(cost, userId);
  return { ok: true, cost, plots: p.plots + 1 };
});

export const claimDaily = db.transaction((userId, now = Date.now()) => {
  const p = getPlayer(userId);
  const left = p.last_daily + DAY - now;
  if (left > 0) return { ok: false, error: `Hadiah harian sudah diambil. Coba lagi dalam **${Math.ceil(left / 3_600_000)} jam**.` };
  const reward = 50 + 10 * levelOf(p.xp);
  db.prepare('UPDATE players SET coins = coins + ?, last_daily = ? WHERE user_id = ?').run(reward, now, userId);
  return { ok: true, reward };
});

export const leaderboard = (limit = 10) =>
  db.prepare('SELECT user_id, coins, xp, plots FROM players ORDER BY coins DESC, xp DESC LIMIT ?')
    .all(Math.max(1, Math.min(50, Number.isSafeInteger(limit) ? limit : 10)));
