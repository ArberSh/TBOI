import { useRef, useState } from 'react';
import GameGuide from './GameGuide';
import './HelpButton.css';

// The "?" beside a game's title. The same text is always on the page below the
// game, so the window only holds its copy while open.
export default function HelpButton({ game, title }) {
  const dialogRef = useRef(null);

  const [open, setOpen] = useState(false);

  const show = () => { setOpen(true); dialogRef.current.showModal(); };
  const close = () => dialogRef.current.close();

  return (
    <>
      <button className="btn btn--quiet help-btn" onClick={show} aria-label={`How to play ${title}`} title="How to play">?</button>
      <dialog
        ref={dialogRef}
        className="help"
        onClose={() => setOpen(false)}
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
            {open && <div className="help-guide"><GameGuide game={game} /></div>}
          </div>
        </div>
      </dialog>
    </>
  );
}
