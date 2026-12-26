import { Link } from 'react-router-dom';
import { GAMES, readDailyState } from './dailyState';
import { Pedestal, Room, SiteFooter } from './Room';
import './Home.css';

export default function Home() {
  const state = readDailyState();
  const done = GAMES.filter(g => state[g.id].done).length;

  return (
    <div className="page">
      <header className="home-head">
        <img className="home-logo" src="/logo.png" alt="Isaac Arcade" />
        <h1 className="title">Three daily puzzles for Isaac fans</h1>
        <p className="lead">
          A new item, boss and color every day at midnight UTC. Missed a day?
          The last two weeks stay open.
        </p>
      </header>

      <Room>
        <div className="home-games">
          {GAMES.map(game => {
            const { done, won } = state[game.id];
            return (
              <Link key={game.id} className="home-game" to={game.to}>
                <Pedestal lit><img src={game.icon} alt="" /></Pedestal>
                <span className="home-game-text">
                  <span className="home-game-name">{game.name}</span>
                  <span className="home-game-desc">{game.desc}</span>
                  {done
                    ? <span className={`home-result ${won ? 'won' : 'lost'}`}>{won ? 'Solved today' : 'Missed today'}</span>
                    : <span className="btn">Play</span>}
                </span>
              </Link>
            );
          })}
        </div>
      </Room>

      {done > 0 && (
        <p className="home-count">
          {done === 3 ? 'All three done. Come back after midnight UTC.' : `${done} of 3 done today`}
        </p>
      )}

      <SiteFooter />
    </div>
  );
}
