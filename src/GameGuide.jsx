import { Link } from 'react-router-dom';
import { Room } from './Room';
import './GameGuide.css';

const PIGGY = '/images/items/collectibles_227_piggybank.png';
const MONSTRO = '/images/items/boss-portraits/boss-portraits/monstro.png';

const STREAKS = {
  title: 'How do streaks and past days work?',
  body: (
    <>
      <p>
        A new puzzle arrives every day at midnight UTC. Win today's puzzle and
        the flame at the top grows by one. Lose or skip a day and it goes out.
      </p>
      <p>
        The ‹ and › buttons open the last two weeks. Those games don't change
        your streak. Progress is saved in this browser only.
      </p>
    </>
  ),
};

const GUIDES = {
  gti: {
    steps: [
      { image: '/images/howto/piggy-4.png', text: 'You start with a few blocks of color.' },
      { image: '/images/howto/piggy-8.png', text: 'A wrong guess sharpens them.' },
      { image: '/images/howto/piggy-16.png', text: 'So does the next one.' },
      { image: PIGGY, text: 'Name it before you see this.' },
    ],
    tips: [
      {
        title: 'What should I look at first?',
        body: (
          <>
            <p>
              Color, because it survives the blur better than shape. One strong
              color means a large, simple item. Muddy blocks usually mean
              several small details mixed together.
            </p>
            <p>
              Then look at which blocks are empty. A thin diagonal suggests a
              needle, knife or bone. A filled center with empty corners suggests
              something round, such as a pill, an eye or a head.
            </p>
          </>
        ),
      },
      {
        title: 'When should I guess?',
        body: (
          <p>
            Early. A wrong guess still sharpens the picture, so name any item
            that fits the main color. Type part of a name to see every item that
            contains it. Hard mode hides the colors, so you only have the outline.
          </p>
        ),
      },
      STREAKS,
    ],
    more: <>Want practice? <Link to="/past-puzzles">Try 30 past items</Link>.</>,
  },
  bf: {
    steps: [
      { clue: 'It makes small hops toward you.', text: 'Read how the boss fights.' },
      { clue: 'It leaps off the screen.', text: 'A wrong guess adds a clue.' },
      { image: MONSTRO, text: 'Name it within six guesses. This one is Monstro.' },
    ],
    tips: [
      {
        title: 'How do I turn clues into a name?',
        body: (
          <>
            <p>
              Start with movement. Does it leap, charge in straight lines,
              float, burrow, or never move? That question alone removes most
              bosses.
            </p>
            <p>
              Then compare attacks. Many bosses have a tougher relative with one
              added trick, so a clue that sounds almost right often points to
              the relative. Watch what a landing releases, whether shots leave
              creep, and whether smaller enemies appear.
            </p>
          </>
        ),
      },
      {
        title: 'What if I am stuck?',
        body: (
          <p>
            Picture the fight and ask where you would stand to stay safe. If you
            remember a similar boss, guess it. The next clue will usually
            separate the two.
          </p>
        ),
      },
      STREAKS,
    ],
    more: <>Forgot a boss? <Link to="/boss-guide">Open the boss guide</Link>. It contains spoilers.</>,
  },
  cm: {
    steps: [
      { image: '/images/howto/paint-gray.png', text: 'The gray part lost its color.' },
      { image: '/images/howto/paint-wrong.png', text: 'Repaint it with the three bars. This is too strong.' },
      { image: PIGGY, text: 'You get one try. 70% or closer wins.' },
    ],
    tips: [
      {
        title: 'What do the three bars do?',
        body: (
          <p>
            Hue picks the family, such as red, green or blue. Vivid runs from a
            pure color down to gray. Light runs from white to black. Set hue
            first, then light, and leave vivid for last, because it is the
            hardest to judge. If the color is nearly gray, hue hardly matters
            and light decides most of your score.
          </p>
        ),
      },
      {
        title: 'How do I get closer?',
        body: (
          <>
            <p>
              Isaac's sprites are mostly muted. If your color looks brighter than
              the rest of the item, lower Vivid before anything else. The pixels
              that still have color are your best reference.
            </p>
            <p>
              Look away, then back. If the repainted part is the first thing you
              notice, it is probably still too strong.
            </p>
          </>
        ),
      },
      STREAKS,
    ],
  },
};

export default function GameGuide({ game }) {
  const { steps, tips } = GUIDES[game];
  return (
    <>
      <ol className="steps">
        {steps.map((step) => (
          <li key={step.text}>
            <div className="step-picture">
              {step.image ? <img src={step.image} alt="" /> : <q>{step.clue}</q>}
            </div>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="tips">
        {tips.map((tip) => (
          <details key={tip.title} className="fold">
            <summary>{tip.title}</summary>
            <div className="fold-body">{tip.body}</div>
          </details>
        ))}
      </div>
    </>
  );
}

// The same guide under the game, where players and search engines can read it.
export function GuideRoom({ game }) {
  return (
    <Room as="section" quiet>
      <h2 className="subtitle">How to play</h2>
      <GameGuide game={game} />
      {GUIDES[game].more && <p className="guide-more">{GUIDES[game].more}</p>}
    </Room>
  );
}
