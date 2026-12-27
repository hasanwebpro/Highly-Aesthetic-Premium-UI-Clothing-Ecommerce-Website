/**
 * Building blocks shared by the admin pages, in the panel's glass style.
 * Styles live in styles/admin-components.css and only apply inside .admin-shell.
 */
import { useEffect, useRef } from 'react';
import clsx from 'clsx';

export const formatPKR = (amount) => `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const ORDER_STATUS_TONE = {
  pending: 'warning',
  confirmed: 'info',
  processing: 'info',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'error',
  refunded: undefined,
};

export const PAYMENT_STATUS_TONE = { paid: 'success', pending: 'warning', failed: 'error' };

export const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.detail || fallback;

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="fire-text">{title}</h1>
        {subtitle && <p className="md-supporting mt-1">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Button({ variant = 'filled', small, className, type = 'button', ...props }) {
  return (
    <button type={type} className={clsx('md-btn', `md-btn--${variant}`, small && 'md-btn--sm', className)} {...props} />
  );
}

export function Chip({ tone, children }) {
  return <span className={clsx('md-chip', tone && `md-chip--${tone}`)}>{children}</span>;
}

export function Avatar({ name, src, size = 36 }) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  if (src) return <img src={src} alt="" className="rounded-full object-cover flex-shrink-0" style={style} />;
  return (
    <span
      aria-hidden="true"
      className="rounded-full flex items-center justify-center font-medium flex-shrink-0"
      style={{ ...style, background: 'var(--md-secondary-container)', color: 'var(--md-on-secondary-container)' }}
    >
      {(name || '?').trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function ProductThumb({ src, alt = '', size = 44 }) {
  return (
    <span
      className="rounded-lg overflow-hidden flex-shrink-0 block"
      style={{ width: size, height: size * 1.25, background: 'var(--md-surface-high)' }}
    >
      {src && <img src={src} alt={alt} loading="lazy" className="w-full h-full object-cover" />}
    </span>
  );
}

export function SearchField({ value, onChange, placeholder, label }) {
  return (
    <input
      type="search"
      className="md-field w-full sm:w-72"
      aria-label={label || placeholder}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function Dialog({ title, supporting, onClose, actions, wide, children }) {
  const ref = useRef(null);

  // Keep the latest onClose without re-running the focus effect on each render.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="md-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={clsx('md-dialog', wide && 'md-dialog--wide')}>
        <div className="px-6 pt-6 pb-4">
          <h2 style={{ fontSize: 22, lineHeight: '28px' }}>{title}</h2>
          {supporting && <p className="md-supporting mt-1">{supporting}</p>}
        </div>
        <div className="md-dialog__body">{children}</div>
        <div className="flex justify-end gap-2 px-6 py-4">{actions}</div>
      </div>
    </div>
  );
}

/** One place for the loading, error and empty states of a list. */
export function ListState({ isLoading, isError, onRetry, isEmpty, emptyText, children }) {
  if (isLoading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Loading">
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className="md-card h-14 animate-pulse" />)}
      </div>
    );
  }
  if (isError) {
    return (
      <div className="md-card py-12 text-center space-y-3" role="alert">
        <p className="md-body">Could not load this list.</p>
        <Button variant="tonal" onClick={onRetry}>Try again</Button>
      </div>
    );
  }
  if (isEmpty) {
    return <div className="md-card py-16 text-center md-supporting">{emptyText}</div>;
  }
  return children;
}

export function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-end gap-3" aria-label="Pagination">
      <Button variant="outlined" small disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="md-supporting tabular-nums">Page {page} of {totalPages}</span>
      <Button variant="outlined" small disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</Button>
    </nav>
  );
}
