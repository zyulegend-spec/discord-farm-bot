# 🌾 Discord Farm Bot

Bot minigame Discord: **beli benih → tanam → panen → jual → beli lahan baru**.
Dibuat dengan discord.js v14 + SQLite (data tersimpan di file `farm.db`).

## Cara menjalankan

1. **Buat bot** di https://discord.com/developers/applications → *New Application*.
   - Tab **Bot** → *Reset Token* → salin tokennya.
   - Tab **General Information** → salin *Application ID*.
2. **Undang bot ke server**: tab *OAuth2 → URL Generator*, centang scope `bot` dan `applications.commands`,
   permission cukup *Send Messages* & *Embed Links*. Buka URL-nya, pilih server.
3. **Siapkan project** (butuh Node.js 18.17+):
   ```bash
   npm install
   cp .env.example .env     # lalu isi DISCORD_TOKEN, CLIENT_ID, (opsional) GUILD_ID
   npm run deploy           # daftarkan slash command (cukup sekali, atau saat command berubah)
   npm start                # jalankan bot
   ```
   > Isi `GUILD_ID` saat testing supaya slash command langsung muncul. Kalau kosong, command didaftarkan global dan bisa butuh waktu lama.
4. Cek logika game tanpa Discord: `npm test`

## Command

| Command | Fungsi |
|---|---|
| `/profil` | Koin, level, XP, jumlah lahan |
| `/toko` | Harga benih, harga jual hari ini, syarat level |
| `/beli benih [jumlah]` | Beli benih |
| `/tanam benih [jumlah]` | Tanam di petak kosong (kosongkan jumlah = sebanyak mungkin) |
| `/ladang` | Status tiap petak (kosong / tumbuh / siap panen) |
| `/panen` | Panen semua yang sudah siap (hasil 1-2 per petak + XP) |
| `/jual [hasil] [jumlah]` | Jual hasil panen; tanpa opsi = jual semua |
| `/beli-lahan` | Beli petak baru (harga naik tiap petak, maks 16) |
| `/inventaris` | Benih & hasil panen yang dimiliki |
| `/harian` | Hadiah koin tiap 24 jam |
| `/cuaca` | Cuaca harian yang memengaruhi peluang panen ganda |
| `/pupuk beli [jumlah]` | Beli pupuk seharga 35 koin per buah |
| `/pupuk pakai [petak]` | Pangkas 25% sisa waktu tumbuh tanaman di petak terpilih |
| `/papan` | 10 pemain terkaya |
| `/curi petani [hasil]` | Coba curi hasil panen (peluang berhasil 65%, cooldown 1 jam) |

## Mekanik singkat

- Mulai dengan **100 🪙** dan **2 petak** lahan.
- Naik level dari XP panen → membuka benih yang lebih mahal & untung besar.
- **Harga jual berubah tiap hari** (0.85×–1.15×), jadi ada momen "tunggu harga naik".
- Harga lahan: `250 × 1.6^(petak − 2)` (250, 400, 640, 1.020, ...).

## Catatan keamanan & pemeliharaan

- Jangan pernah membagikan file `.env` atau token bot. Jika token pernah terunggah/terbagikan, reset token melalui Discord Developer Portal.
- Simpan `farm.db` pada penyimpanan persisten saat memakai hosting.
- Backup `farm.db` secara berkala sebelum memperbarui bot.
- Gunakan Node.js versi 18.17 atau lebih baru.

## Menyesuaikan game

- **Tambah/ubah tanaman**: edit `src/crops.js` (harga, durasi tumbuh, XP, level). Lalu jalankan `npm run deploy` lagi karena pilihan dropdown ikut berubah (maks 25 tanaman).
- **Ekonomi lahan & hadiah harian**: `src/game.js` (`landPrice`, `claimDaily`, `MAX_PLOTS`).
- **Tambah command**: buat file baru di `src/commands/` yang meng-export `data` dan `execute`, otomatis terbaca.

## Ide pengembangan selanjutnya

Hama acak, `/kirim` koin antar pemain, tombol konfirmasi (button) untuk beli lahan,
notifikasi DM saat panen siap, dan hosting 24 jam (VPS / Railway / Fly.io — ingat simpan `farm.db` di volume persisten).


## Cuaca dan pupuk

- `/cuaca` menampilkan cuaca harian yang sama untuk semua pemain.
- Cuaca memengaruhi peluang mendapatkan hasil panen ganda saat `/panen`.
- `/pupuk beli [jumlah]` membeli pupuk dengan harga 35 koin per buah.
- `/pupuk pakai [petak]` mengurangi 25% sisa waktu tumbuh tanaman pada petak tersebut.
- Jumlah pupuk tersimpan di inventaris dan dapat dilihat melalui `/inventaris`.
