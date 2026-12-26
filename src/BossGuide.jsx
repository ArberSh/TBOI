import { Link } from 'react-router-dom';
import { Room, SiteFooter, SiteHeader } from './Room';
import bosses from './bosses.json';
import './BossGuide.css';

const CHAPTERS = [
  { id: 'chapter-1', title: 'Chapter 1', text: 'Basement, Cellar and Burning Basement, plus Downpour and Dross on the alternate path. These fights teach the basics: watch for the leap, step off the charge line, and clear small enemies before they pile up.' },
  { id: 'chapter-2', title: 'Chapter 2', text: 'Caves, Catacombs and Flooded Caves, plus Mines and Ashpit. Creep, armor and burrowing show up here, so where you stand starts to matter as much as how fast you shoot.' },
  { id: 'chapter-3', title: 'Chapter 3', text: 'Depths, Necropolis and Dank Depths, plus Mausoleum and Gehenna. Expect Brimstone lasers and double leaps. The chapter ends with Mom.' },
  { id: 'chapter-4', title: 'Chapter 4', text: 'Womb, Utero and Scarred Womb, plus Corpse and the hidden Blue Womb. Many of these bosses split apart or change form halfway, so save some health for the second half.' },
  { id: 'chapter-5', title: 'Chapter 5', text: 'Sheol and the Cathedral. Each floor has a single final boss with three stages.' },
  { id: 'chapter-6', title: 'Chapter 6 and the endings', text: 'The Chest, Dark Room, The Void and Home. These are the longest fights in the game, and most of them have more than one form.' },
];

const VERSIONS = { rebirth: 'Rebirth', afterbirth: 'Afterbirth', 'afterbirth+': 'Afterbirth+', repentance: 'Repentance' };
const FACTS_PER_BOSS = 5;

const groups = CHAPTERS.map((chapter, i) => ({
  ...chapter,
  bosses: bosses
    .filter((b) => b.chapters[0] === i + 1)
    .sort((a, b) => a.name.localeCompare(b.name)),
}));

// Summaries too long to cut at a dash or semicolon.
const SHORT = {
  the_heretic: 'A demon that five Exorcists summon at the start of the fight',
  the_visage: 'A mask and a heart joined by a chain',
  clutch: 'A spirit from the Ashpit that takes over Clickety Clacks',
  colostomia: 'A poop boss that fills the room with explosive gas',
  the_matriarch: 'A Womb boss that turns into a Chub near the end',
  turdlet: 'A five-part worm that launches itself tail first',
  mega_fatty: 'A large creature from the Caves that pulls you in, then vomits',
  fistula: 'A giant blob from the Caves that keeps breaking apart',
  blighted_ovum: 'A two-bodied Cellar boss, half of it a ghost',
};

// Summaries read "what it is — what stands out". The first part is the short
// line under the name, and the rest opens with the attacks.
function split(boss) {
  const summary = boss.hints[boss.intro].text;
  if (SHORT[boss.id]) return [SHORT[boss.id], summary];
  const at = summary.search(/ — |; /);
  if (at < 0) return [summary, null];
  const more = summary.slice(at).replace(/^( — |; )/, '');
  return [summary.slice(0, at), more[0].toUpperCase() + more.slice(1)];
}

function Boss({ boss }) {
  const [short, more] = split(boss);
  const facts = boss.hints.filter((_, i) => i !== boss.intro).slice(0, FACTS_PER_BOSS);
  return (
    <article className="guide-boss" id={boss.id}>
      <div className="guide-portrait">
        {boss.image && !boss.image_missing && (
          <img src={boss.image} alt="" loading="lazy" decoding="async" />
        )}
      </div>
      <div>
        <h3>{boss.name}</h3>
        <p className="guide-where">{boss.location.length > 8 ? 'Any floor up to Sheol' : boss.location.join(', ')}</p>
        <p>{short}.</p>
        <details className="fold">
          <summary>How it fights</summary>
          <div className="fold-body">
            <ul>
              {more && <li>{more}</li>}
              {facts.map((fact) => <li key={fact.text}>{fact.text}</li>)}
            </ul>
            <p>
              First appeared in {VERSIONS[boss.dlc]}.{' '}
              <a href={boss.wiki} target="_blank" rel="noopener noreferrer">{boss.name} on the wiki</a>
            </p>
          </div>
        </details>
      </div>
    </article>
  );
}

export default function BossGuide() {
  return (
    <div className="page">
      <SiteHeader />
      <Room quiet>
        <div className="guide">
          <h1 className="title">Boss guide</h1>
          <p className="lead">
            Where {bosses.length} Binding of Isaac bosses appear and how they fight, grouped by the
            first chapter you can meet them in.
          </p>
          <p className="guide-warning">
            <strong>Spoiler warning:</strong> this page uses the same facts as our daily{' '}
            <Link to="/boss-finder">Boss Finder</Link> puzzle. Play today&apos;s puzzle first if you
            want a fair try.
          </p>

          <nav className="guide-nav" aria-label="Chapters">
            {groups.map((g) => <a key={g.id} href={`#${g.id}`}>{g.title}</a>)}
          </nav>

          <details className="fold">
            <summary>How to read a boss fight</summary>
            <div className="fold-body">
              <p>
                Most bosses repeat a small set of attacks. Learn how a boss moves first, because
                movement decides where you can stand. Then learn which attack leaves it still for a
                moment, because that is your time to shoot.
              </p>
            </div>
          </details>
          <details className="fold">
            <summary>Which floors are listed?</summary>
            <div className="fold-body">
              <p>
                The ones in the Repentance version of the game. Older versions place some bosses
                elsewhere. Bosses can also return in a double fight, in the Boss Rush or in The Void,
                and those extra places are not listed.
              </p>
            </div>
          </details>

          {groups.map((g) => (
            <section key={g.id} id={g.id} className="guide-chapter">
              <h2>{g.title}</h2>
              <p>{g.text}</p>
              <div className="guide-bosses">
                {g.bosses.map((b) => <Boss key={b.id} boss={b} />)}
              </div>
            </section>
          ))}
        </div>
      </Room>
      <SiteFooter />
    </div>
  );
}
