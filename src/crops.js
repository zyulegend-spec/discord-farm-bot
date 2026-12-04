// Semua data tanaman ada di sini. Mau tambah/ubah tanaman? Edit saja array ini.
// growMin = lama tumbuh (menit), level = level minimal untuk membeli benih.
export const CROPS = [
  { id: 'wortel',    name: 'Wortel',    emoji: '🥕', seedPrice: 10,  sellPrice: 18,  growMin: 2,  xp: 5,   level: 1 },
  { id: 'jagung',    name: 'Jagung',    emoji: '🌽', seedPrice: 25,  sellPrice: 48,  growMin: 5,  xp: 12,  level: 2 },
  { id: 'tomat',     name: 'Tomat',     emoji: '🍅', seedPrice: 50,  sellPrice: 100, growMin: 10, xp: 25,  level: 3 },
  { id: 'semangka',  name: 'Semangka',  emoji: '🍉', seedPrice: 120, sellPrice: 260, growMin: 20, xp: 60,  level: 5 },
  { id: 'stroberi',  name: 'Stroberi',  emoji: '🍓', seedPrice: 300, sellPrice: 700, growMin: 45, xp: 120, level: 7 },
];

export const getCrop = (id) => CROPS.find((c) => c.id === id);

// Dipakai di opsi slash command (pilihan dropdown)
export const cropChoices = CROPS.map((c) => ({ name: `${c.emoji} ${c.name}`, value: c.id }));
