// The lists are in the game's own order, which made tomorrow's answer easy to
// predict. From this day on the daily picks follow a fixed shuffle instead.
// Earlier days keep their old pick, so the archive and saved games still match.
export const SHUFFLE_START = Date.UTC(2026, 11, 28) / 86_400_000 - Date.UTC(2024, 0, 1) / 86_400_000;

export function hashStr(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return h >>> 0;
}

export function mulberry32(seed) {
  let s = seed;
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// `oldPick(day)` is the entry a day had before the shuffle.
export function createDailyPicker(list, seed, oldPick) {
  // Recently played entries go to the back, so none returns too soon.
  const recentDays = Math.min(120, Math.floor(list.length / 3));
  const recent = new Set(Array.from({ length: recentDays }, (_, i) => oldPick(SHUFFLE_START - 1 - i)));
  const mixed = shuffle(list, mulberry32(hashStr(seed)));
  const order = [...mixed.filter(x => !recent.has(x)), ...mixed.filter(x => recent.has(x))];
  return (day) => (day < SHUFFLE_START ? oldPick(day) : order[(day - SHUFFLE_START) % order.length]);
}
