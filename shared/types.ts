export interface IntegrationSettings {
  gitlab: { baseUrl: string; token: string };
  jira:   { baseUrl: string; email: string; token: string };
  qtest:  { baseUrl: string; token: string };
}

export interface Project {
  id: string;
  name: string;
  appRepo: string;      // GitLab project path e.g. "group/find-a-provider"
  testRepo: string;     // may equal appRepo
  jiraProjectKey: string;
  qtestProjectId: string;
}

export interface EnvironmentDeploymentStatus {
  environment: string;  // "dev" | "test"
  tag: string;
  deployedAt: string;
  pipelineId: number;
  pipelineUrl: string;
  cytestJob?: {
    status: string;
    url: string;
    startedAt?: string;
    finishedAt?: string;
    duration?: number;
  };
}

export interface JiraTicket {
  id: string;
  key: string;
  summary: string;
  status: string;
  assignee?: string;
  isAutomatable?: boolean;
  qtestCaseIds: string[];
  url: string;
}

export interface QtestCase {
  id: string;
  name: string;
  url: string;
  jiraKeys: string[];
}

export interface AutomationRun {
  pipelineId: number;
  ref: string;
  status: string;
  startedAt: string;
  finishedAt?: string;
  webUrl: string;
  cytestJobStatus?: string;
  environment?: string;
}

export interface ProjectMetrics {
  projectId: string;
  jiraTicketCount: number;
  automatableCount: number;
  qtestCaseCount: number;
  automationCoverage: number;
  recentRuns: AutomationRun[];
  deploymentStatus: EnvironmentDeploymentStatus[];
  cachedAt: string;
}

export interface CacheEntry<T> {
  data: T;
  cachedAt: number; // unix ms
}
