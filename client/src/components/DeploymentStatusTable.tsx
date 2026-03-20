import React from 'react';
import type { EnvironmentDeploymentStatus } from '../../../shared/types';

interface Props {
  deployments: EnvironmentDeploymentStatus[];
}

function CytestBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let cls = 'badge badge--gray';
  if (normalized === 'success') cls = 'badge badge--green';
  else if (normalized === 'failed' || normalized === 'failure') cls = 'badge badge--red';
  else if (normalized === 'running' || normalized === 'pending') cls = 'badge badge--yellow';

  return <span className={cls}>{status}</span>;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(secs?: number): string {
  if (secs === undefined) return '—';
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}m ${rem}s`;
}

export default function DeploymentStatusTable({ deployments }: Props) {
  if (deployments.length === 0) {
    return <p className="empty-state">No deployment data available.</p>;
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Environment</th>
            <th>Tag</th>
            <th>Deployed At</th>
            <th>Pipeline</th>
            <th>Cytest Status</th>
            <th>Cytest Duration</th>
            <th>Cytest Job</th>
          </tr>
        </thead>
        <tbody>
          {deployments.map((dep) => (
            <tr key={dep.environment}>
              <td>
                <span className={`env-badge env-badge--${dep.environment}`}>
                  {dep.environment}
                </span>
              </td>
              <td className="code-cell">{dep.tag}</td>
              <td>{formatDate(dep.deployedAt)}</td>
              <td>
                <a
                  href={dep.pipelineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="table-link"
                >
                  #{dep.pipelineId}
                </a>
              </td>
              <td>
                {dep.cytestJob ? (
                  <CytestBadge status={dep.cytestJob.status} />
                ) : (
                  <span className="muted">N/A</span>
                )}
              </td>
              <td>{dep.cytestJob ? formatDuration(dep.cytestJob.duration) : <span className="muted">—</span>}</td>
              <td>
                {dep.cytestJob ? (
                  <a
                    href={dep.cytestJob.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="table-link"
                  >
                    View job
                  </a>
                ) : (
                  <span className="muted">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
