/** Skeleton placeholders shown while data loads. */

export function SkeletonText({ width }: { width?: string }) {
  return <div className="skeleton skeleton--text" style={width ? { width } : undefined} />;
}

export function SkeletonIssueCard() {
  return (
    <div className="card" aria-hidden="true">
      <div className="card__body">
        <SkeletonText width="60%" />
        <SkeletonText width="90%" />
        <SkeletonText width="35%" />
      </div>
    </div>
  );
}

export function SkeletonIssueList({ count = 4 }: { count?: number }) {
  return (
    <div className="issue-list" role="status" aria-label="Loading issues">
      {Array.from({ length: count }, (_, index) => (
        <SkeletonIssueCard key={index} />
      ))}
    </div>
  );
}
