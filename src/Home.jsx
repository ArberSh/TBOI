import { Link } from 'react-router-dom';
import { GAMES, readDailyState } from './dailyState';
import { Pedestal, Room, SiteFooter } from './Room';
import DonationBar from './DonationBar';
import pastPuzzles from './pastPuzzles.json';
import './Home.css';

// Sorted hardest first.
const EXAMPLE = pastPuzzles[0];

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

      <DonationBar />

      <Room as="section" quiet>
        <div className="home-try">
          <div className="home-example">
            <img src={EXAMPLE.firstLook} alt="A few blue and black squares" />
            <img src={EXAMPLE.image} alt={EXAMPLE.name} />
          </div>
          <div>
            <h2 className="subtitle">Would you have known?</h2>
            <p>
              Only {EXAMPLE.firstTry} of {EXAMPLE.players} players named {EXAMPLE.name} from the
              picture on the left. <Link to="/past-puzzles">Try {pastPuzzles.length - 1} more</Link>.
            </p>
          </div>
        </div>
        <div className="home-about">
          <p>
            Isaac Arcade is a free fan site for <em>The Binding of Isaac</em>. Everyone gets the
            same three puzzles each day, and you don&apos;t need an account.
          </p>
          <p>
            Know the sprites? Start with Guess the Item. Know the fights? Try Boss Finder, or
            study the <Link to="/boss-guide">boss guide</Link> first. Color Match only needs a good
            eye.
          </p>
        </div>
      </Room>

      <SiteFooter />
    </div>
  );
}
