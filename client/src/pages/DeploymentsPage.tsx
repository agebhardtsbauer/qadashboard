import React, { useEffect, useState } from 'react';
import { deploymentsApi } from '../api/client';
import DeploymentStatusTable from '../components/DeploymentStatusTable';
import type { Project, EnvironmentDeploymentStatus } from '../../../shared/types';

interface Props {
  project: Project | null;
}

export default function DeploymentsPage({ project }: Props) {
  const [deployments, setDeployments] = useState<EnvironmentDeploymentStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!project) {
      setDeployments([]);
      return;
    }

    setLoading(true);
    setError(null);
    deploymentsApi
      .get(project.id)
      .then(setDeployments)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load deployments');
      })
      .finally(() => setLoading(false));
  }, [project]);

  if (!project) {
    return (
      <div className="page">
        <div className="empty-state-center">
          <p>Select a project to view deployments.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">Environment Deployments</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading && <div className="loading-state">Loading deployments...</div>}

      {!loading && (
        <section className="section">
          <DeploymentStatusTable deployments={deployments} />
        </section>
      )}
    </div>
  );
}
