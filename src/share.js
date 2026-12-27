import { canonicalUrl } from './routeMeta.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// One square per guess, then dark squares for the guesses left over.
export function guessGrid(wrong, won, max) {
  const used = '🟥'.repeat(wrong) + (won ? '🟩' : '');
  return used + '⬛'.repeat(Math.max(0, max - wrong - (won ? 1 : 0)));
}

// Ten squares, one for every full 10%.
export function scoreGrid(score, won) {
  const filled = Math.floor(score / 10);
  return (won ? '🟩' : '🟥').repeat(filled) + '⬛'.repeat(10 - filled);
}

// The text friends see. It never names the answer.
export function shareMessage({ icon, game, path, dateKey, result, grid, comment, streak, won }) {
  const [, month, day] = dateKey.split('-').map(Number);
  return [
    `${icon} ${game}, ${MONTHS[month - 1]} ${day}: ${result}`,
    grid,
    '',
    comment,
    ...(streak > 1 ? [`🔥 ${streak} days in a row`] : []),
    '',
    won ? 'Think you can beat me?' : 'Go on, do better than me:',
    canonicalUrl(path),
  ].join('\n');
}
