import { ENDPOINTS } from '../config/endpoints';
import type { IntegrationSettings, EnvironmentDeploymentStatus, AutomationRun } from '../../shared/types';

interface GitLabEnvironment {
  id: number;
  name: string;
  state: string;
  last_deployment?: {
    id: number;
    ref: string;
    tag: boolean;
    created_at: string;
    deployable: {
      id: number;
      pipeline: {
        id: number;
        web_url: string;
        created_at: string;
      };
    };
  };
}

interface GitLabPipeline {
  id: number;
  ref: string;
  status: string;
  created_at: string;
  updated_at: string;
  web_url: string;
  started_at?: string;
  finished_at?: string;
}

interface GitLabJob {
  id: number;
  name: string;
  status: string;
  web_url: string;
  started_at?: string;
  finished_at?: string;
  duration?: number;
  pipeline: {
    id: number;
  };
}

function gitlabHeaders(token: string): HeadersInit {
  return {
    'PRIVATE-TOKEN': token,
    'Content-Type': 'application/json',
  };
}

async function gitlabFetch<T>(url: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: gitlabHeaders(token) });
    if (!res.ok) {
      console.warn(`GitLab fetch failed: ${res.status} ${url}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`GitLab fetch error: ${url}`, err);
    return null;
  }
}

export async function getEnvironments(
  settings: IntegrationSettings,
  projectPath: string,
): Promise<GitLabEnvironment[]> {
  if (!settings.gitlab.token) return [];
  const url = ENDPOINTS.gitlab.environments(settings.gitlab.baseUrl, projectPath) + '?states=available&per_page=20';
  const result = await gitlabFetch<GitLabEnvironment[]>(url, settings.gitlab.token);
  return result ?? [];
}

export async function getPipelineJobs(
  settings: IntegrationSettings,
  projectPath: string,
  pipelineId: number,
): Promise<GitLabJob[]> {
  if (!settings.gitlab.token) return [];
  const url = ENDPOINTS.gitlab.pipelineJobs(settings.gitlab.baseUrl, projectPath, pipelineId) + '?per_page=100';
  const result = await gitlabFetch<GitLabJob[]>(url, settings.gitlab.token);
  return result ?? [];
}

export async function getCytestJobStatus(
  settings: IntegrationSettings,
  projectPath: string,
  pipelineId: number,
  env: string,
): Promise<{ status: string; url: string; startedAt?: string; finishedAt?: string; duration?: number } | undefined> {
  const jobs = await getPipelineJobs(settings, projectPath, pipelineId);
  const jobName = `cytest-e2e-${env}`;
  const job = jobs.find((j) => j.name === jobName);
  if (!job) return undefined;
  return {
    status: job.status,
    url: job.web_url,
    startedAt: job.started_at,
    finishedAt: job.finished_at,
    duration: job.duration,
  };
}

export async function getRecentPipelines(
  settings: IntegrationSettings,
  projectPath: string,
  limit = 10,
): Promise<AutomationRun[]> {
  if (!settings.gitlab.token) return [];
  const url = ENDPOINTS.gitlab.pipelines(settings.gitlab.baseUrl, projectPath) + `?per_page=${limit}&order_by=id&sort=desc`;
  const pipelines = await gitlabFetch<GitLabPipeline[]>(url, settings.gitlab.token);
  if (!pipelines) return [];

  const runs: AutomationRun[] = await Promise.all(
    pipelines.map(async (p) => {
      const jobs = await getPipelineJobs(settings, projectPath, p.id);
      const cytestJob = jobs.find((j) => j.name.startsWith('cytest-e2e-'));
      const env = cytestJob?.name.replace('cytest-e2e-', '');

      return {
        pipelineId: p.id,
        ref: p.ref,
        status: p.status,
        startedAt: p.started_at ?? p.created_at,
        finishedAt: p.finished_at,
        webUrl: p.web_url,
        cytestJobStatus: cytestJob?.status,
        environment: env,
      };
    }),
  );

  return runs;
}

export async function getDeploymentStatus(
  settings: IntegrationSettings,
  appRepo: string,
  testRepo: string,
  targetEnvs: string[] = ['dev', 'test'],
): Promise<EnvironmentDeploymentStatus[]> {
  const environments = await getEnvironments(settings, appRepo);
  const results: EnvironmentDeploymentStatus[] = [];

  for (const envName of targetEnvs) {
    const env = environments.find(
      (e) => e.name.toLowerCase() === envName || e.name.toLowerCase().includes(envName),
    );
    if (!env || !env.last_deployment) continue;

    const dep = env.last_deployment;
    const pipelineId = dep.deployable.pipeline.id;
    const pipelineUrl = dep.deployable.pipeline.web_url;

    const cytestJob = await getCytestJobStatus(settings, testRepo, pipelineId, envName);

    results.push({
      environment: envName,
      tag: dep.ref,
      deployedAt: dep.created_at,
      pipelineId,
      pipelineUrl,
      cytestJob,
    });
  }

  return results;
}
