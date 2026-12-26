// Reads what the player has finished today from each game's saved state.
export function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function read(prefix, todayKey) {
  try {
    const s = JSON.parse(localStorage.getItem(`${prefix}_${todayKey}`) || '{}');
    return s.date === todayKey ? s : {};
  } catch { return {}; }
}

export function readDailyState() {
  const todayKey = getTodayKey();
  const gti = read('tboiGameState', todayKey);
  const bf = read('bossFinderState', todayKey);
  const cm = read('colorMatchState', todayKey);
  const gtiWon = gti.hasGuessedCorrectly === true;
  const bfWon = bf.won === true;
  return {
    gti: { won: gtiWon, done: gtiWon || gti.stepIndex >= 6 },
    bf: { won: bfWon, done: bfWon || (bf.wrongGuesses?.length ?? 0) >= 6 },
    cm: { won: (cm.finalScore ?? 0) >= 70, done: cm.submitted === true },
  };
}

export const GAMES = [
  {
    id: 'gti',
    to: '/guess-the-item',
    icon: '/images/items/collectibles_001_thesadonion.png',
    name: 'Guess the Item',
    short: 'Item',
    desc: 'Name a pixelated item. Every wrong guess sharpens it.',
  },
  {
    id: 'bf',
    to: '/boss-finder',
    icon: '/images/items/boss-portraits/boss-portraits/monstro.png',
    name: 'Boss Finder',
    short: 'Boss',
    desc: 'Work out the boss from how it moves and attacks.',
  },
  {
    id: 'cm',
    to: '/color-match',
    icon: '/images/items/collectibles_174_rainbowbaby.png',
    name: 'Color Match',
    short: 'Color',
    desc: 'Repaint the missing color of an item from memory.',
  },
];
