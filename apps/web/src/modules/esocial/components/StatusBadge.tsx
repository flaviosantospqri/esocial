import { ESocialStatus, statusColors, statusLabels } from '../types/esocial';

export function StatusBadge({ status }: { status: ESocialStatus }) {
  return (
    <span className="status-badge" style={{ color: statusColors[status], backgroundColor: `${statusColors[status]}14` }}>
      <span className="status-dot" style={{ backgroundColor: statusColors[status] }} />
      {statusLabels[status]}
    </span>
  );
}
