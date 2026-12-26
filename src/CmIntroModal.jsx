import { useOnceFlag } from './useOnceFlag';
import './WelcomeModal.css';

export default function CmIntroModal() {
  const [show, dismiss] = useOnceFlag('isaacArcadeCmIntroSeen');

  if (!show) return null;

  return (
    <div className="wm-overlay" onClick={dismiss}>
      <div className="wm-card" onClick={(e) => e.stopPropagation()}>
        <button className="wm-close" onClick={dismiss} aria-label="Close">×</button>

        <h2 className="wm-title">Color Match</h2>
        <p className="wm-text">
          Every day one color is missing from an <em>Isaac</em> item. Use the
          three bars (hue, vividness and lightness) to repaint the outlined area.
          It updates live as you drag.
        </p>

        <ul className="wm-list">
          <li>You get one guess, scored by how close it is to the real color.</li>
          <li>Confirm your guess to reveal the true color and see your score.</li>
          <li>Use the ‹ › arrows to replay items from the last two weeks.</li>
        </ul>

        <div className="wm-actions">
          <button className="btn" onClick={dismiss}>Play</button>
        </div>
      </div>
    </div>
  );
}
