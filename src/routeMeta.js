export const SITE_URL = 'https://isaacarcade.com';

// One entry per real page. The build writes an HTML file for each, so a new
// route must be added here as well as in App.jsx.
export const ROUTES = {
  '/': {
    source: 'src/Home.jsx',
    title: 'Isaac Arcade: Daily Binding of Isaac Puzzles',
    description: 'Three free daily puzzles for The Binding of Isaac fans: guess the pixelated item, name the boss from combat clues, and match a missing color.',
  },
  '/guess-the-item': {
    source: 'src/GuessTheItem.jsx',
    title: 'Guess the Item: Daily Binding of Isaac Pixel Puzzle',
    description: 'A new pixelated Binding of Isaac item every day. Each wrong guess sharpens the picture. Includes strategy tips and Hard Mode.',
  },
  '/boss-finder': {
    source: 'src/BossFinder.jsx',
    title: 'Boss Finder: Name the Binding of Isaac Boss from Clues',
    description: 'Identify the daily Binding of Isaac boss from how it moves and attacks. Six guesses, one new clue at a time.',
  },
  '/color-match': {
    source: 'src/ColorMatch.jsx',
    title: 'Color Match: Daily Binding of Isaac Color Puzzle',
    description: 'One color is missing from a Binding of Isaac item. Repaint it from memory with three sliders and see how close you got.',
  },
  '/boss-guide': {
    source: 'src/BossGuide.jsx',
    title: 'Binding of Isaac Boss Guide: Where Bosses Appear and How They Fight',
    description: 'All 94 bosses from Boss Finder by chapter: the floors they appear on, their attacks, and how each fight changes. Contains puzzle spoilers.',
  },
  '/past-puzzles': {
    source: 'src/PastPuzzles.jsx',
    title: 'Hardest Isaac Items to Guess: Results from Past Puzzles',
    description: 'How players did on 30 past Guess the Item puzzles: the blurry first picture, the real sprite, the share who solved it and what gave it away.',
  },
  '/about': {
    source: 'src/About.jsx',
    title: 'About Isaac Arcade: How the Daily Puzzles Work',
    description: 'How the three Isaac Arcade daily puzzles, streaks and the archive work, plus contact details.',
  },
  '/privacy': {
    source: 'src/PrivacyPolicy.jsx',
    title: 'Privacy Policy: Isaac Arcade',
    description: 'What data Isaac Arcade, Google Analytics and Google AdSense use, and the choices you have.',
  },
};

export const NOT_FOUND = {
  source: 'src/NotFound.jsx',
  title: 'Page not found: Isaac Arcade',
  description: 'This page does not exist.',
};

export const canonicalUrl = (path) => SITE_URL + path;
