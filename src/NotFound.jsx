import { Link } from 'react-router-dom';
import { Room, SiteFooter, SiteHeader } from './Room';

export default function NotFound() {
  return (
    <div className="page">
      <SiteHeader />
      <Room>
        <h1 className="title">This room is empty</h1>
        <p className="lead">There is no page at this address. Pick a puzzle from the map above, or go back to the start.</p>
        <p><Link className="btn" to="/">Go to the start</Link></p>
      </Room>
      <SiteFooter />
    </div>
  );
}
