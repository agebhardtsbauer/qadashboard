import { Hono } from 'hono';
import { getProjectById, getSettings } from '../db/queries';
import { getDeploymentStatus } from '../services/gitlab';
import type { EnvironmentDeploymentStatus } from '../../shared/types';

const deployments = new Hono();

const MOCK_DEPLOYMENTS: Record<string, EnvironmentDeploymentStatus[]> = {
  'mock-app-a': [
    {
      environment: 'dev',
      tag: '4.52.0',
      deployedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      pipelineId: 10001,
      pipelineUrl: 'https://gitlab.example.com/myorg/example-app-a/-/pipelines/10001',
      cytestJob: {
        status: 'success',
        url: 'https://gitlab.example.com/myorg/example-app-a/-/jobs/20001',
        startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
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
        startedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 23.5 * 60 * 60 * 1000).toISOString(),
        duration: 1750,
      },
    },
  ],
  'mock-app-b': [
    {
      environment: 'dev',
      tag: '2.1.0',
      deployedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      pipelineId: 5001,
      pipelineUrl: 'https://gitlab.example.com/myorg/example-app-b/-/pipelines/5001',
      cytestJob: {
        status: 'success',
        url: 'https://gitlab.example.com/myorg/example-app-b/-/jobs/10001',
        startedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 3.5 * 60 * 60 * 1000).toISOString(),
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
        startedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 47.5 * 60 * 60 * 1000).toISOString(),
        duration: 870,
      },
    },
  ],
};

deployments.get('/:id/deployments', async (c) => {
  const id = c.req.param('id');
  const project = getProjectById(id);
  if (!project) {
    return c.json({ error: 'Project not found' }, 404);
  }

  const settings = getSettings();
  const hasToken = !!settings.gitlab.token;

  if (!hasToken) {
    const mock = MOCK_DEPLOYMENTS[id];
    if (mock) return c.json(mock);
    return c.json([]);
  }

  try {
    const status = await getDeploymentStatus(settings, project.appRepo, project.testRepo);
    return c.json(status);
  } catch (err) {
    console.error('Error fetching deployments:', err);
    const mock = MOCK_DEPLOYMENTS[id];
    if (mock) return c.json(mock);
    return c.json([]);
  }
});

export default deployments;
