import { Hono } from 'hono';
import { getProjectById, getSettings, getCachedMetrics, setCachedMetrics, upsertAnnotation } from '../db/queries';
import { getTickets } from '../services/jira';
import { getTestCases } from '../services/qtest';
import { getRecentPipelines, getDeploymentStatus } from '../services/gitlab';
import type { ProjectMetrics, AutomationRun, EnvironmentDeploymentStatus } from '../../shared/types';

const metrics = new Hono();

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

const MOCK_METRICS: Record<string, ProjectMetrics> = {
  'mock-app-a': {
    projectId: 'mock-app-a',
    jiraTicketCount: 24,
    automatableCount: 18,
    qtestCaseCount: 12,
    automationCoverage: Math.round((12 / 18) * 100),
    recentRuns: [
      {
        pipelineId: 10001,
        ref: 'v4.52.0',
        status: 'success',
        startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
        webUrl: 'https://gitlab.example.com/myorg/example-app-a/-/pipelines/10001',
        cytestJobStatus: 'success',
        environment: 'dev',
      },
      {
        pipelineId: 9900,
        ref: 'v4.51.2',
        status: 'failed',
        startedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 23.5 * 60 * 60 * 1000).toISOString(),
        webUrl: 'https://gitlab.example.com/myorg/example-app-a/-/pipelines/9900',
        cytestJobStatus: 'failed',
        environment: 'test',
      },
      {
        pipelineId: 9800,
        ref: 'v4.51.1',
        status: 'success',
        startedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 47 * 60 * 60 * 1000).toISOString(),
        webUrl: 'https://gitlab.example.com/myorg/example-app-a/-/pipelines/9800',
        cytestJobStatus: 'success',
        environment: 'dev',
      },
    ],
    deploymentStatus: [
      {
        environment: 'dev',
        tag: '4.52.0',
        deployedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        pipelineId: 10001,
        pipelineUrl: 'https://gitlab.example.com/myorg/example-app-a/-/pipelines/10001',
        cytestJob: {
          status: 'success',
          url: 'https://gitlab.example.com/myorg/example-app-a/-/jobs/20001',
          duration: 1800,
        },
      },
      {
        environment: 'test',
        tag: '4.51.2',
        deployedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        pipelineId: 9900,
        pipelineUrl: 'https://gitlab.example.com/myorg/example-app-a/-/pipelines/9900',
        cytestJob: {
          status: 'failed',
          url: 'https://gitlab.example.com/myorg/example-app-a/-/jobs/19800',
          duration: 1750,
        },
      },
    ],
    cachedAt: new Date().toISOString(),
  },
  'mock-app-b': {
    projectId: 'mock-app-b',
    jiraTicketCount: 15,
    automatableCount: 10,
    qtestCaseCount: 8,
    automationCoverage: Math.round((8 / 10) * 100),
    recentRuns: [
      {
        pipelineId: 5001,
        ref: 'v2.1.0',
        status: 'success',
        startedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 3.5 * 60 * 60 * 1000).toISOString(),
        webUrl: 'https://gitlab.example.com/myorg/example-app-b/-/pipelines/5001',
        cytestJobStatus: 'success',
        environment: 'dev',
      },
      {
        pipelineId: 4900,
        ref: 'v2.0.9',
        status: 'success',
        startedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 47.5 * 60 * 60 * 1000).toISOString(),
        webUrl: 'https://gitlab.example.com/myorg/example-app-b/-/pipelines/4900',
        cytestJobStatus: 'success',
        environment: 'test',
      },
    ],
    deploymentStatus: [
      {
        environment: 'dev',
        tag: '2.1.0',
        deployedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        pipelineId: 5001,
        pipelineUrl: 'https://gitlab.example.com/myorg/example-app-b/-/pipelines/5001',
        cytestJob: {
          status: 'success',
          url: 'https://gitlab.example.com/myorg/example-app-b/-/jobs/10001',
          duration: 900,
        },
      },
      {
        environment: 'test',
        tag: '2.0.9',
        deployedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        pipelineId: 4900,
        pipelineUrl: 'https://gitlab.example.com/myorg/example-app-b/-/pipelines/4900',
        cytestJob: {
          status: 'success',
          url: 'https://gitlab.example.com/myorg/example-app-b/-/jobs/9800',
          duration: 870,
        },
      },
    ],
    cachedAt: new Date().toISOString(),
  },
};

async function fetchMetrics(projectId: string): Promise<ProjectMetrics> {
  const project = getProjectById(projectId);
  if (!project) throw new Error('Project not found');

  const settings = getSettings();
  const hasGitlab = !!settings.gitlab.token;
  const hasJira = !!settings.jira.token && !!settings.jira.email;
  const hasQtest = !!settings.qtest.token;

  // If no tokens configured and this is a mock project, return mock data
  if (!hasGitlab && !hasJira && !hasQtest) {
    const mock = MOCK_METRICS[projectId];
    if (mock) return { ...mock, cachedAt: new Date().toISOString() };
  }

  // Fetch real data from APIs (with graceful fallback per service)
  const [jiraTickets, qtestCases, recentRuns, deploymentStatus] = await Promise.all([
    hasJira ? getTickets(settings, project.jiraProjectKey).catch(() => []) : Promise.resolve([]),
    hasQtest ? getTestCases(settings, project.qtestProjectId).catch(() => []) : Promise.resolve([]),
    hasGitlab ? getRecentPipelines(settings, project.testRepo).catch(() => []) : Promise.resolve([] as AutomationRun[]),
    hasGitlab ? getDeploymentStatus(settings, project.appRepo, project.testRepo).catch(() => []) : Promise.resolve([] as EnvironmentDeploymentStatus[]),
  ]);

  const automatableCount = jiraTickets.filter((t) => t.isAutomatable).length;
  const coveredByQtest = qtestCases.filter((tc) => tc.jiraKeys.length > 0).length;
  const automationCoverage = automatableCount > 0
    ? Math.round((coveredByQtest / automatableCount) * 100)
    : 0;

  // If no real data returned but mock exists, supplement with mock
  const mock = MOCK_METRICS[projectId];
  const finalRuns = recentRuns.length > 0 ? recentRuns : (mock?.recentRuns ?? []);
  const finalDeployments = deploymentStatus.length > 0 ? deploymentStatus : (mock?.deploymentStatus ?? []);

  return {
    projectId,
    jiraTicketCount: jiraTickets.length > 0 ? jiraTickets.length : (mock?.jiraTicketCount ?? 0),
    automatableCount: jiraTickets.length > 0 ? automatableCount : (mock?.automatableCount ?? 0),
    qtestCaseCount: qtestCases.length > 0 ? qtestCases.length : (mock?.qtestCaseCount ?? 0),
    automationCoverage: jiraTickets.length > 0 ? automationCoverage : (mock?.automationCoverage ?? 0),
    recentRuns: finalRuns,
    deploymentStatus: finalDeployments,
    cachedAt: new Date().toISOString(),
  };
}

metrics.get('/:id/metrics', async (c) => {
  const id = c.req.param('id');
  const project = getProjectById(id);
  if (!project) {
    return c.json({ error: 'Project not found' }, 404);
  }

  const cached = getCachedMetrics(id);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return c.json(cached.data);
  }

  try {
    const data = await fetchMetrics(id);
    setCachedMetrics(id, data);
    return c.json(data);
  } catch (err) {
    console.error('Error fetching metrics:', err);
    if (cached) return c.json(cached.data);
    const mock = MOCK_METRICS[id];
    if (mock) return c.json({ ...mock, cachedAt: new Date().toISOString() });
    return c.json({ error: 'Failed to fetch metrics' }, 500);
  }
});

metrics.post('/:id/metrics/refresh', async (c) => {
  const id = c.req.param('id');
  const project = getProjectById(id);
  if (!project) {
    return c.json({ error: 'Project not found' }, 404);
  }

  try {
    const data = await fetchMetrics(id);
    setCachedMetrics(id, data);
    return c.json(data);
  } catch (err) {
    console.error('Error refreshing metrics:', err);
    return c.json({ error: 'Failed to refresh metrics' }, 500);
  }
});

metrics.patch('/tickets/:key/annotation', async (c) => {
  try {
    const key = c.req.param('key');
    const body = await c.req.json<{ isAutomatable?: boolean; qtestCaseIds?: string[] }>();
    const isAutomatable = body.isAutomatable ?? false;
    const qtestCaseIds = body.qtestCaseIds ?? [];
    upsertAnnotation(key, isAutomatable, qtestCaseIds);
    return c.json({ success: true });
  } catch (err) {
    console.error('Error updating annotation:', err);
    return c.json({ error: 'Failed to update annotation' }, 500);
  }
});

export default metrics;
