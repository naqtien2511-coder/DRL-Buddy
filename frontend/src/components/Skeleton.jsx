/** Skeleton loading, dùng cho MỌI lúc chờ API. */
export default function Skeleton({ className = "" }) {
  return <div className={`skel ${className}`} />;
}

export function CardSkeleton({ h = "h-40" }) {
  return (
    <div className="card p-5">
      <Skeleton className="h-4 w-32" />
      <div className="mt-4 space-y-3">
        <Skeleton className={h} />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line bg-slate-50 px-4 py-3">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="divide-y divide-line">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid gap-4 px-4 py-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
            {Array.from({ length: cols }).map((_, c) => (
              <Skeleton key={c} className="h-3.5" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
