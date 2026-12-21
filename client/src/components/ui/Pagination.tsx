import { Button } from './Button';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onChange: (page: number) => void;
}

/** Page navigation for the issue list. */
export function Pagination({ page, totalPages, total, limit, onChange }: PaginationProps) {
  if (total === 0) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav className="pagination" aria-label="Issue list pagination">
      <span className="pagination__info">
        Showing {from}–{to} of {total} issue{total === 1 ? '' : 's'}
      </span>
      <div className="pagination__controls">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          ← Prev
        </Button>
        <span className="pagination__page">
          Page {page} of {Math.max(totalPages, 1)}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          Next →
        </Button>
      </div>
    </nav>
  );
}
