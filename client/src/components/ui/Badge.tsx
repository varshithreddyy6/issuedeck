import type { IssuePriority, IssueStatus, IssueType } from '../../types';
import { PRIORITY_LABELS, STATUS_LABELS, TYPE_LABELS } from '../../utils/format';

export function StatusBadge({ status }: { status: IssueStatus }) {
  return (
    <span className={`badge badge--${status}`}>
      <span className="badge__dot" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: IssuePriority }) {
  return (
    <span className={`badge badge--${priority}`}>
      {PRIORITY_LABELS[priority] ?? priority}
    </span>
  );
}

export function TypeBadge({ type }: { type: IssueType }) {
  return (
    <span className="badge badge--type">
      {TYPE_LABELS[type] ?? type}
    </span>
  );
}

export function LabelBadge({ label }: { label: string }) {
  return <span className="badge badge--label">{label}</span>;
}
