import { Room } from './Room';
import './DonationBar.css';

// Ko-fi can't report the total to this page, so update RAISED by hand
// (in whole dollars) after each donation.
const RAISED = 0;
const GOAL = 10;
const DOLLAR = '/images/items/collectibles_018_adollar.png';

const KOFI_URL = 'https://ko-fi.com/E1E81M8I3S';

export default function DonationBar() {
  const reached = RAISED >= GOAL;
  return (
    <Room as="section" quiet>
      <div className="donate">
        <div>
          <h2 className="subtitle">{reached ? 'The domain is paid for' : 'Keep Isaac Arcade online'}</h2>
          <p>
            {reached
              ? 'Thank you! The site stays online for another year.'
              : `The domain costs $${GOAL} for the year. Every dollar lights one up.`}
          </p>
        </div>
        <div className="donate-bar" role="img" aria-label={`$${RAISED} of $${GOAL} raised`}>
          {Array.from({ length: GOAL }, (_, i) => (
            <img key={i} className={i < RAISED ? undefined : 'donate-empty'} src={DOLLAR} alt="" />
          ))}
        </div>
        <div className="donate-foot">
          <strong>${RAISED} of ${GOAL}</strong>
          {!reached && (
            <a className="btn" href={KOFI_URL} target="_blank" rel="noopener noreferrer">Donate on Ko-fi</a>
          )}
        </div>
      </div>
    </Room>
  );
}
