import { useRef, useState } from 'react';
import GameGuide from './GameGuide';
import './HelpButton.css';

// The "?" beside a game's title. The text is only rendered while the window is
// open, so it isn't duplicated with the guide below the game.
export default function HelpButton({ game, title }) {
  const dialogRef = useRef(null);
  const [open, setOpen] = useState(false);

  const show = () => {
    setOpen(true);
    dialogRef.current.showModal();
  };
  const close = () => dialogRef.current.close();

  return (
    <>
      <button className="btn btn--quiet help-btn" onClick={show} aria-label={`How to play ${title}`} title="How to play">?</button>
      <dialog
        ref={dialogRef}
        className="help"
        aria-label={`How to play ${title}`}
        onClose={() => setOpen(false)}
        // Only the backdrop reports the dialog itself as the click target.
        onClick={(e) => { if (e.target === dialogRef.current) close(); }}
      >
        <div className="help-body">
          <div className="help-head">
            <p className="help-title">{title}</p>
            <button className="btn btn--quiet" onClick={close} aria-label="Close">×</button>
          </div>
          {open && (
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
          )}
        </div>
      </dialog>
    </>
  );
}
