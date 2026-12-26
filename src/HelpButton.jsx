import { useRef } from 'react';
import GameGuide from './GameGuide';
import './HelpButton.css';

// The "?" beside a game's title. The text is always in the page, even while the
// window is closed, so search engines and AdSense can still read it.
export default function HelpButton({ game, title }) {
  const dialogRef = useRef(null);

  const show = () => dialogRef.current.showModal();
  const close = () => dialogRef.current.close();

  return (
    <>
      <button className="btn btn--quiet help-btn" onClick={show} aria-label={`How to play ${title}`} title="How to play">?</button>
      <dialog
        ref={dialogRef}
        className="help"
        aria-label={`How to play ${title}`}
        // Only the backdrop reports the dialog itself as the click target.
        onClick={(e) => { if (e.target === dialogRef.current) close(); }}
      >
        <div className="help-body">
          <div className="help-head">
            <p className="help-title">{title}</p>
            <button className="btn btn--quiet" onClick={close} aria-label="Close">×</button>
          </div>
          <div className="help-text">
            <GameGuide game={game} />
            <section className="guide prose">
              <h2>Streaks and past days</h2>
              <p>
                A new puzzle arrives every day at midnight UTC. Winning
                today's puzzle adds one to your streak, shown on the flame at
                the top. Losing it or skipping a day starts the streak again.
              </p>
              <p>
                Use the ‹ and › buttons to play the last two weeks. Those
                games don't change your streak. Your progress is saved in this
                browser only, so it won't follow you to another device.
              </p>
            </section>
          </div>
        </div>
      </dialog>
    </>
  );
}
