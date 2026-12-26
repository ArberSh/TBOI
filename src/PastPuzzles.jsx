import { Link } from 'react-router-dom';
import { Room, SiteFooter, SiteHeader } from './Room';
import puzzles from './pastPuzzles.json';
import './PastPuzzles.css';

const total = (key) => puzzles.reduce((sum, p) => sum + p[key], 0);
const percent = (part, whole) => `${Math.round((part / whole) * 100)}%`;

const games = total('players');

export default function PastPuzzles() {
  return (
    <div className="page">
      <SiteHeader />
      <Room quiet>
        <h1 className="title">Can you name these?</h1>
        <p className="lead past-lead">
          {puzzles.length} past <Link to="/guess-the-item">Guess the Item</Link> puzzles, hardest
          first, with the average number of guesses. Name it from the blur, then check.
        </p>

        <ol className="past-list">
          {puzzles.map((p, i) => (
            <li key={p.name}>
              <details className="past">
                <summary>
                  <span className="past-pictures">
                    <img className="past-blur" src={p.firstLook} alt={`Blurry item ${i + 1}`} loading="lazy" />
                    <img className="past-real" src={p.image} alt="" loading="lazy" />
                  </span>
                  <span className="past-rate">{p.average.toFixed(1)} guesses</span>
                  <span className="past-open">Show item</span>
                </summary>
                <h2>{p.name}</h2>
                <p>{p.note}</p>
                <p className="past-count">
                  {percent(p.solved, p.players)} of {p.players} players solved it.
                </p>
              </details>
            </li>
          ))}
        </ol>

        <div className="past-about">
          <details className="fold">
            <summary>What makes an item hard?</summary>
            <div className="fold-body">
              <p>
                Shared colors. The two plain blue items here, Pandora&apos;s Box and Fate&apos;s
                Reward, are both among the five hardest. Unusual mixes, such as the yellow and pink
                of Mr. Dolly, were often named at once.
              </p>
              <p>
                Thin or gray sprites cause trouble too, because their lines fade into the
                background. For those, the second picture helps much more than the first.
              </p>
            </div>
          </details>
          <details className="fold">
            <summary>Where do these numbers come from?</summary>
            <div className="fold-body">
              <p>
                From {games} games finished on the day of each puzzle, between June 5 and July 3,
                2026. {percent(total('solved'), games)} ended with the right answer, and{' '}
                {percent(total('firstTry'), games)} were solved on the first picture.
              </p>
              <p>
                Only puzzles with at least ten finished games are listed, and the average counts
                wins only. Some groups are small, so treat close results as a tie.
              </p>
            </div>
          </details>
        </div>
      </Room>
      <SiteFooter />
    </div>
  );
}
