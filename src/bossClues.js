import { SHUFFLE_START, hashStr, mulberry32, shuffle } from './dailyOrder.js';

const MAX_PER_TYPE = 2;

function pickFive(pool, dateKey) {
  const order = shuffle(pool.map((_, i) => i), mulberry32(hashStr(dateKey + '|hints')));
  const typeCounts = {};
  const picks = [];
  for (const idx of order) {
    if (picks.length >= 5) break;
    const { type } = pool[idx];
    const n = typeCounts[type] ?? 0;
    if (n < MAX_PER_TYPE) { picks.push(idx); typeCounts[type] = n + 1; }
  }
  return picks.sort((a, b) => a - b).map(idx => pool[idx]);
}

// How much a clue gives away: names of enemies and attacks count most, then
// exact numbers, then length.
function giveaway({ text }) {
  const names = (text.match(/(?<![.:—;] )(?<!^)\b[A-Z][a-z]+/g) ?? [])
    .filter(word => !['Isaac', 'Phase', 'Chapter'].includes(word)).length;
  const numbers = (text.match(/\d+/g) ?? []).length;
  return names * 3 + numbers + text.length / 80;
}

// Six clues for the day: five from the pool, then the one that sums up the boss.
export function selectDailyHints(boss, dateKey, dayIndex) {
  const { hints } = boss;
  const lastIndex = dayIndex < SHUFFLE_START ? hints.length - 1 : boss.intro;
  const pool = hints.filter((_, i) => i !== lastIndex);
  if (dayIndex < SHUFFLE_START) {
    return pool.length <= 5 ? hints : [...pickFive(pool, dateKey), hints[lastIndex]];
  }
  // Vague clues first, so the opening guess is a real guess.
  return [...pickFive(pool, dateKey).sort((a, b) => giveaway(a) - giveaway(b)), hints[lastIndex]];
}
