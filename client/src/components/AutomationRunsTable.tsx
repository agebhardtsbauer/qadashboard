import React from 'react';
import type { AutomationRun } from '../../../shared/types';

interface Props {
  runs: AutomationRun[];
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let cls = 'badge badge--gray';
  if (normalized === 'success') cls = 'badge badge--green';
  else if (normalized === 'failed' || normalized === 'failure') cls = 'badge badge--red';
  else if (normalized === 'running' || normalized === 'pending') cls = 'badge badge--yellow';
  else if (normalized === 'canceled' || normalized === 'skipped') cls = 'badge badge--gray';

  return <span className={cls}>{status}</span>;
}

function formatDuration(startedAt: string, finishedAt?: string): string {
  if (!finishedAt) return '—';
  const ms = new Date(finishedAt).getTime() - new Date(startedAt).getTime();
  const secs = Math.floor(ms / 1000);
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}m ${rem}s`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AutomationRunsTable({ runs }: Props) {
  if (runs.length === 0) {
    return <p className="empty-state">No automation runs found.</p>;
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Pipeline</th>
            <th>Ref</th>
            <th>Status</th>
            <th>Started</th>
            <th>Duration</th>
            <th>Cytest Status</th>
            <th>Environment</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr key={run.pipelineId}>
              <td>
                <a href={run.webUrl} target="_blank" rel="noopener noreferrer" className="table-link">
                  #{run.pipelineId}
                </a>
              </td>
              <td className="code-cell">{run.ref}</td>
              <td>
                <StatusBadge status={run.status} />
              </td>
              <td>{formatDate(run.startedAt)}</td>
              <td>{formatDuration(run.startedAt, run.finishedAt)}</td>
              <td>
                {run.cytestJobStatus ? <StatusBadge status={run.cytestJobStatus} /> : <span className="muted">—</span>}
              </td>
              <td>{run.environment ?? <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
