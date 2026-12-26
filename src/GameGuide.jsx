import './GameGuide.css';

const GUIDES = {
  gti: (
    <>
      <h2>How Guess the Item works</h2>
      <p>
        The day's item starts as a 4×4 grid of colored blocks, far too coarse to
        show a shape. Every wrong guess redraws it at a higher resolution, and
        the seventh step is the full sprite. The number of reveals you used is
        your score, so an early guess is worth more than a certain one.
      </p>
      <h2>Reading a blurry sprite</h2>
      <p>
        Start with color, because it survives pixelation much better than shape.
        At the first step each block is an average of everything beneath it: a
        strong single color means a large, simple item, while muddy blocks
        usually mean several small details blended together.
      </p>
      <p>
        Next, look at which blocks are empty. A thin diagonal suggests something
        long, such as a needle, knife or bone. A filled center with empty corners
        suggests something round, such as a pill, an eye or a head. By the third
        or fourth step, outlines begin to separate from fill, and that is the
        best moment to commit to a guess.
      </p>
      <h2>Using guesses well</h2>
      <p>
        A wrong guess still buys information, so on the first step name any item
        that fits the main color rather than waiting. Type part of a name to
        see every item that contains it, which helps when you remember the
        sprite but not the exact title. Hard Mode removes color completely, so
        you have to rely on the silhouette.
      </p>
    </>
  ),
  bf: (
    <>
      <h2>How Boss Finder works</h2>
      <p>
        You never see the boss. You get written clues about how it moves, what
        it fires and how it uses the room, and each wrong guess adds another
        clue. You have six guesses, and the portrait appears when the round ends.
      </p>
      <h2>Turning clues into a name</h2>
      <p>
        Movement is the best first filter. Ask whether the boss leaps, charges
        in straight lines, floats around the room, burrows, or never moves at
        all. That one question removes most of the roster before you think
        about its shots.
      </p>
      <p>
        Then compare the attack with bosses that share the movement. Many bosses
        have a tougher relative with one added trick, so a clue that sounds
        almost right often points to the variant instead of the original. Watch
        for details such as what a landing releases, whether shots
        leave creep behind, and whether the boss calls in smaller enemies.
      </p>
      <h2>When you are stuck</h2>
      <p>
        Picture the fight from the player's side and ask where you would stand
        to stay safe. Clues about safe spots and timing often describe a fight
        you remember even when the name escapes you. Guess a close relative if
        you have one, because the next clue will usually separate the two.
      </p>
    </>
  ),
  cm: (
    <>
      <h2>How Color Match works</h2>
      <p>
        One color is removed from the item, along with any shades close enough to
        give it away. The gray checkered area shows where it was. Your score
        measures the distance between your color and the original: an exact match
        is 100%, and 70% or more counts as a win.
      </p>
      <h2>Setting the three bars</h2>
      <p>
        Hue chooses the family, such as red, green or blue. Vivid runs from a
        pure color down to gray. Light runs from white to black. Set the hue
        first, then fix the lightness, and leave vividness for last, because it
        is the hardest of the three to judge by eye.
      </p>
      <h2>Getting closer to the real color</h2>
      <p>
        Isaac's sprites are mostly muted. If your color looks brighter than the
        rest of the item, lower Vivid before you change anything else. The
        untouched pixels are your best reference: highlights and shadows are
        normally lighter and darker versions of the color beside them.
      </p>
      <p>
        Colors also look different depending on what surrounds them, so judge the
        sprite as a whole instead of staring at the repainted area. Glance away
        and look back. If the repainted part is the first thing you notice, it
        is probably still too strong.
      </p>
    </>
  ),
};

export default function GameGuide({ game }) {
  return <section className="guide prose">{GUIDES[game]}</section>;
}
