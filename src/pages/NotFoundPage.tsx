import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="not-found-card">
      <div className="not-found-card__code">404</div>
      <h1 className="not-found-card__title">Page not found</h1>
      <p className="not-found-card__desc">
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link to="/rooms" className="btn btn--secondary">
        Go to Rooms
      </Link>
    </div>
  );
}
