import React, { useEffect, useState, useCallback } from 'react';
import { metricsApi } from '../api/client';
import MetricCard from '../components/MetricCard';
import AutomationRunsTable from '../components/AutomationRunsTable';
import type { Project, ProjectMetrics } from '../../../shared/types';

interface Props {
  project: Project | null;
}

export default function DashboardPage({ project }: Props) {
  const [metrics, setMetrics] = useState<ProjectMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async (projectId: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await metricsApi.get(projectId);
      setMetrics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load metrics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (project) {
      loadMetrics(project.id);
    } else {
      setMetrics(null);
    }
  }, [project, loadMetrics]);

  const handleRefresh = async () => {
    if (!project) return;
    setRefreshing(true);
    setError(null);
    try {
      const data = await metricsApi.refresh(project.id);
      setMetrics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh metrics');
    } finally {
      setRefreshing(false);
    }
  };

  if (!project) {
    return (
      <div className="page">
        <div className="empty-state-center">
          <p>Select a project to view the dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">QA Metrics Dashboard</p>
        </div>
        <div className="page-actions">
          {metrics && (
            <span className="last-refreshed">
              Last refreshed: {new Date(metrics.cachedAt).toLocaleString()}
            </span>
          )}
          <button
            className="btn btn-primary"
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading && !metrics && (
        <div className="loading-state">Loading metrics...</div>
      )}

      {metrics && (
        <>
          <div className="metrics-grid">
            <MetricCard label="Jira Tickets" value={metrics.jiraTicketCount} color="default" />
            <MetricCard label="Automatable" value={metrics.automatableCount} color="blue" />
            <MetricCard label="QTest Cases" value={metrics.qtestCaseCount} color="blue" />
            <MetricCard
              label="Coverage"
              value={metrics.automationCoverage}
              unit="%"
              color={metrics.automationCoverage >= 80 ? 'green' : metrics.automationCoverage >= 50 ? 'yellow' : 'red'}
            />
          </div>

          <section className="section">
            <h2 className="section-title">Recent Automation Runs</h2>
            <AutomationRunsTable runs={metrics.recentRuns} />
          </section>
        </>
      )}
    </div>
  );
}
