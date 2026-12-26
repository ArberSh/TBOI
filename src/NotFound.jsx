import { Link } from 'react-router-dom';
import './About.css';

export default function NotFound() {
  return (
    <div className="ab-page">
      <div className="ab-card">
        <h1 className="ab-title">Page not found</h1>
        <p>There is nothing at this address.</p>
        <Link to="/" className="ab-back">← Back to Isaac Arcade</Link>
      </div>
    </div>
  );
}
