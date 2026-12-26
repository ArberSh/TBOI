import { Link } from 'react-router-dom';
import DailyProgress from './DailyProgress';
import fireLit from './assets/fire.webp';
import fireOut from './assets/fireimg.png';

export function SiteHeader({ currentPage, current, streak }) {
  return (
    <header className="site-header">
      <Link to="/" className="site-logo-link">
        <img className="site-logo" src="/logo.png" alt="Isaac Arcade home" />
      </Link>
      <DailyProgress currentPage={currentPage} current={current} />
      {streak !== undefined && (
        <div className="streak" role="img" aria-label={`${streak} day streak`} title={`${streak} day streak`}>
          <img className={streak > 0 ? 'streak-lit' : undefined} src={streak > 0 ? fireLit : fireOut} alt="" />
          <span className="streak-num">{streak}</span>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link to="/boss-guide">Boss guide</Link>
      <Link to="/past-puzzles">Past puzzles</Link>
      <Link to="/about">About</Link>
      <Link to="/privacy">Privacy policy</Link>
      <a className="kofi" href="https://ko-fi.com/E1E81M8I3S" target="_blank" rel="noopener noreferrer">
        <img src="https://storage.ko-fi.com/cdn/kofi5.png?v=6" alt="Buy me a coffee on Ko-fi" />
      </a>
    </footer>
  );
}

export function Room({ children, as = 'main', quiet = false }) {
  const Tag = as;
  return (
    <Tag className={quiet ? 'room room--quiet' : 'room'}>
      <div className="room-floor">{children}</div>
    </Tag>
  );
}

export function Pedestal({ children, lit = false, className = '' }) {
  return (
    <div className={`pedestal${lit ? ' pedestal--lit' : ''} ${className}`}>
      <div className="pedestal-item">{children}</div>
      <div className="pedestal-base" />
    </div>
  );
}

export function DateNav({ dateKey, isToday, isEarliest, onMove, onToday }) {
  const label = isToday ? 'Today' : new Date(`${dateKey}T00:00:00Z`)
    .toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return (
    <div className="date-nav">
      <button className="btn btn--quiet" onClick={() => onMove(-1)} disabled={isEarliest} aria-label="Previous day">‹</button>
      <span className="date-label">{label}</span>
      <button className="btn btn--quiet" onClick={() => onMove(1)} disabled={isToday} aria-label="Next day">›</button>
      {!isToday && <button className="btn btn--quiet" onClick={onToday}>Today</button>}
    </div>
  );
}
