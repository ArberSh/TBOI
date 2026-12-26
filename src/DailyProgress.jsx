import { Link } from 'react-router-dom';
import { GAMES, readDailyState } from './dailyState';
import './DailyProgress.css';

// Today's three puzzles drawn as rooms on the game's minimap. `current` takes
// the live state of the open game, which may be ahead of what is saved.
export default function DailyProgress({ currentPage, current }) {
  const state = { ...readDailyState(), ...(currentPage && { [currentPage]: current }) };
  const done = GAMES.filter(g => state[g.id].done).length;

  return (
    <nav className="minimap" aria-label={`Today's puzzles, ${done} of 3 done`}>
      {GAMES.map(({ id, to, icon, name, short }) => {
        const { done, won } = state[id];
        const result = done ? (won ? 'solved' : 'missed') : 'not played yet';
        return (
          <Link
            key={id}
            to={to}
            className={`minimap-room${done ? (won ? ' minimap-room--won' : ' minimap-room--lost') : ''}`}
            aria-current={id === currentPage ? 'page' : undefined}
            aria-label={`${name}, ${result}`}
          >
            <span className="minimap-cell">
              <img src={icon} alt="" />
              {done && <span className="minimap-mark">{won ? '✓' : '✗'}</span>}
            </span>
            <span className="minimap-name">{short}</span>
          </Link>
        );
      })}
    </nav>
  );
}
