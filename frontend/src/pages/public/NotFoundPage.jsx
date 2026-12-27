import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <p className="font-display text-7xl font-bold text-brand-500">404</p>
      <h1 className="font-display text-2xl font-semibold text-ink-900 mt-4">We couldn’t find that page</h1>
      <p className="text-neutral-500 mt-2">The link may be old, or the item may have been removed.</p>
      <div className="flex justify-center gap-3 mt-8">
        <Link to="/" className="btn-secondary">Go home</Link>
        <Link to="/products" className="btn-primary">Shop all</Link>
      </div>
    </div>
  );
}
