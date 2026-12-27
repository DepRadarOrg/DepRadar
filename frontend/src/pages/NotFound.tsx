import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="state">
      <div className="card" style={{ textAlign: 'center', maxWidth: '28rem', margin: '0 auto' }}>
        <h1 style={{ fontSize: '3rem', margin: 0 }}>404</h1>
        <p style={{ margin: '0.75rem 0 1.5rem' }}>
          Page not found.
        </p>
        <Link to="/" className="btn">
          Back to the board
        </Link>
      </div>
    </div>
  );
}

export default NotFound;