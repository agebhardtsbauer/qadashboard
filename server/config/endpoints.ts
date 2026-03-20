export const ENDPOINTS = {
  gitlab: {
    // GET /projects/:projectPath/environments
    environments: (baseUrl: string, projectPath: string) =>
      `${baseUrl}/api/v4/projects/${encodeURIComponent(projectPath)}/environments`,
    // GET /projects/:projectPath/environments/:envId
    environment: (baseUrl: string, projectPath: string, envId: number) =>
      `${baseUrl}/api/v4/projects/${encodeURIComponent(projectPath)}/environments/${envId}`,
    // GET /projects/:projectPath/pipelines
    pipelines: (baseUrl: string, projectPath: string) =>
      `${baseUrl}/api/v4/projects/${encodeURIComponent(projectPath)}/pipelines`,
    // GET /projects/:projectPath/pipelines/:pipelineId/jobs
    pipelineJobs: (baseUrl: string, projectPath: string, pipelineId: number) =>
      `${baseUrl}/api/v4/projects/${encodeURIComponent(projectPath)}/pipelines/${pipelineId}/jobs`,
  },
  jira: {
    // GET /rest/api/3/search?jql=project=KEY
    search: (baseUrl: string) => `${baseUrl}/rest/api/3/search`,
    // GET /rest/api/3/issue/:issueKey
    issue: (baseUrl: string, issueKey: string) => `${baseUrl}/rest/api/3/issue/${issueKey}`,
  },
  qtest: {
    // GET /api/v3/projects/:projectId/test-cases
    testCases: (baseUrl: string, projectId: string) =>
      `${baseUrl}/api/v3/projects/${projectId}/test-cases`,
    // GET /api/v3/projects/:projectId/test-cases/:testCaseId
    testCase: (baseUrl: string, projectId: string, testCaseId: string) =>
      `${baseUrl}/api/v3/projects/${projectId}/test-cases/${testCaseId}`,
  },
};
