import { ENDPOINTS } from '../config/endpoints';
import { getAllAnnotations } from '../db/queries';
import type { IntegrationSettings, JiraTicket } from '../../shared/types';

interface JiraSearchResponse {
  issues: JiraIssue[];
  total: number;
  maxResults: number;
  startAt: number;
}

interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    status: { name: string };
    assignee?: { displayName: string } | null;
  };
}

function jiraHeaders(email: string, token: string): HeadersInit {
  const credentials = Buffer.from(`${email}:${token}`).toString('base64');
  return {
    Authorization: `Basic ${credentials}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

async function jiraFetch<T>(url: string, email: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: jiraHeaders(email, token) });
    if (!res.ok) {
      console.warn(`Jira fetch failed: ${res.status} ${url}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`Jira fetch error: ${url}`, err);
    return null;
  }
}

export async function getTickets(
  settings: IntegrationSettings,
  projectKey: string,
): Promise<JiraTicket[]> {
  if (!settings.jira.token || !settings.jira.email) return [];

  const annotations = getAllAnnotations();
  const allIssues: JiraIssue[] = [];
  let startAt = 0;
  const maxResults = 100;

  while (true) {
    const url =
      ENDPOINTS.jira.search(settings.jira.baseUrl) +
      `?jql=${encodeURIComponent(`project=${projectKey} ORDER BY created DESC`)}&startAt=${startAt}&maxResults=${maxResults}&fields=summary,status,assignee`;

    const data = await jiraFetch<JiraSearchResponse>(url, settings.jira.email, settings.jira.token);
    if (!data || data.issues.length === 0) break;

    allIssues.push(...data.issues);
    startAt += data.issues.length;

    if (startAt >= data.total) break;
  }

  return allIssues.map((issue) => {
    const annotation = annotations.get(issue.key);
    return {
      id: issue.id,
      key: issue.key,
      summary: issue.fields.summary,
      status: issue.fields.status.name,
      assignee: issue.fields.assignee?.displayName,
      isAutomatable: annotation?.isAutomatable,
      qtestCaseIds: annotation?.qtestCaseIds ?? [],
      url: `${settings.jira.baseUrl}/browse/${issue.key}`,
    };
  });
}
