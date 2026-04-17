export function LoadingState({ label = "Загрузка" }: { label?: string }) {
  return (
    <div className="state-box" role="status">
      <div className="skeleton-line wide" />
      <div className="skeleton-line" />
      <p>{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="state-box">
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

export function ErrorState({
  title = "Не удалось загрузить данные",
  error,
}: {
  title?: string;
  error?: unknown;
}) {
  return (
    <div className="alert-box" role="alert">
      <strong>{title}</strong>
      <span>{error instanceof Error ? error.message : "Повторите запрос позже."}</span>
    </div>
  );
}

export function ListingSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className="listing-grid">
      {Array.from({ length: count }).map((_, index) => (
        <div className="listing-card skeleton-card" key={index}>
          <div className="skeleton-image" />
          <div className="listing-card-content">
            <div className="skeleton-line wide" />
            <div className="skeleton-line" />
            <div className="skeleton-line short" />
          </div>
        </div>
      ))}
    </div>
  );
}
