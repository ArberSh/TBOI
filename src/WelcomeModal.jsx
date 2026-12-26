import { Link } from 'react-router-dom';
import { useOnceFlag } from './useOnceFlag';
import './WelcomeModal.css';

export default function WelcomeModal() {
  const [show, dismiss] = useOnceFlag('isaacArcadeWelcomeSeen');

  if (!show) return null;

  return (
    <div className="wm-overlay" onClick={dismiss}>
      <div className="wm-card" onClick={(e) => e.stopPropagation()}>
        <button className="wm-close" onClick={dismiss} aria-label="Close">×</button>

        <h2 className="wm-title">Welcome to Isaac Arcade</h2>
        <p className="wm-text">
          Three free daily puzzles for <em>The Binding of Isaac</em> fans — a new
          item, boss, and color challenge every day, reset at midnight UTC.
        </p>

        <ul className="wm-list">
          <li><strong>Guess the Item</strong>: name the daily item before it fully sharpens from a pixelated blur.</li>
          <li><strong>Boss Finder</strong>: name the daily boss from clues about how it fights, not what it looks like.</li>
          <li><strong>Color Match</strong>: guess the daily item's real colors before they're revealed.</li>
        </ul>

        <p className="wm-text">Miss a day? The last two weeks are always in the archive.</p>

        <div className="wm-actions">
          <button className="btn" onClick={dismiss}>Play</button>
          <Link to="/about" onClick={dismiss}>About this site</Link>
        </div>
      </div>
    </div>
  );
}
