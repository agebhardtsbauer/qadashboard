import type {
  IntegrationSettings,
  Project,
  ProjectMetrics,
  EnvironmentDeploymentStatus,
} from '../../../shared/types';

const BASE_URL = 'http://localhost:3001';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => 'Unknown error');
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ─── Settings ───────────────────────────────────────────────────────────────

export const settingsApi = {
  get: (): Promise<IntegrationSettings> => apiFetch('/api/settings'),
  put: (settings: IntegrationSettings): Promise<{ success: boolean }> =>
    apiFetch('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
};

// ─── Projects ────────────────────────────────────────────────────────────────

export const projectsApi = {
  list: (): Promise<Project[]> => apiFetch('/api/projects'),
  create: (project: Omit<Project, 'id'>): Promise<Project> =>
    apiFetch('/api/projects', { method: 'POST', body: JSON.stringify(project) }),
  update: (id: string, project: Partial<Omit<Project, 'id'>>): Promise<Project> =>
    apiFetch(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(project) }),
  delete: (id: string): Promise<{ success: boolean }> =>
    apiFetch(`/api/projects/${id}`, { method: 'DELETE' }),
};

// ─── Metrics ─────────────────────────────────────────────────────────────────

export const metricsApi = {
  get: (projectId: string): Promise<ProjectMetrics> =>
    apiFetch(`/api/projects/${projectId}/metrics`),
  refresh: (projectId: string): Promise<ProjectMetrics> =>
    apiFetch(`/api/projects/${projectId}/metrics/refresh`, { method: 'POST' }),
  annotateTicket: (
    key: string,
    isAutomatable: boolean,
    qtestCaseIds: string[],
  ): Promise<{ success: boolean }> =>
    apiFetch(`/api/tickets/${key}/annotation`, {
      method: 'PATCH',
      body: JSON.stringify({ isAutomatable, qtestCaseIds }),
    }),
};

// ─── Deployments ─────────────────────────────────────────────────────────────

export const deploymentsApi = {
  get: (projectId: string): Promise<EnvironmentDeploymentStatus[]> =>
    apiFetch(`/api/projects/${projectId}/deployments`),
};
