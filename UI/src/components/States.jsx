import clsx from 'clsx';

// Empty, error and loading placeholders used across pages

export function EmptyState({ title, children, action, tone, className }) {
  return (
    <div className={clsx('empty-state', className)} data-tone={tone} role={tone === 'error' ? 'alert' : undefined}>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "Couldn't load this" }) {
  return (
    <EmptyState
      tone="error"
      title={title}
      action={
        onRetry && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            Try again
          </button>
        )
      }
    >
      {error?.message ?? 'Something went wrong.'}
    </EmptyState>
  );
}

export function Skeleton({ width = '100%', height = 14, radius, style, className }) {
  return (
    <span
      className={className ? `skeleton ${className}` : 'skeleton'}
      aria-hidden="true"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

// Placeholder rows that match the height of a .link-row (so nothing jumps when data arrives)
export function SkeletonRows({ count = 5, height = 52 }) {
  return (
    <ul className="card-list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="link-row" style={{ height }}>
          <Skeleton width={72} height={12} />
          <Skeleton width={`${40 + ((index * 17) % 30)}%`} height={14} />
        </li>
      ))}
    </ul>
  );
}
