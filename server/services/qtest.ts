import { ENDPOINTS } from '../config/endpoints';
import type { IntegrationSettings, QtestCase } from '../../shared/types';

interface QtestTestCase {
  id: number;
  name: string;
  links?: Array<{ rel: string; href: string }>;
  properties?: Array<{ field_name: string; field_value: string | string[] }>;
}

interface QtestListResponse {
  items: QtestTestCase[];
  page: number;
  pageSize: number;
  total: number;
}

function qtestHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

async function qtestFetch<T>(url: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: qtestHeaders(token) });
    if (!res.ok) {
      console.warn(`qTest fetch failed: ${res.status} ${url}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`qTest fetch error: ${url}`, err);
    return null;
  }
}

function extractJiraKeys(testCase: QtestTestCase): string[] {
  const keys: string[] = [];
  if (!testCase.properties) return keys;

  for (const prop of testCase.properties) {
    if (
      prop.field_name.toLowerCase().includes('jira') ||
      prop.field_name.toLowerCase().includes('requirement')
    ) {
      if (Array.isArray(prop.field_value)) {
        keys.push(...prop.field_value);
      } else if (typeof prop.field_value === 'string' && prop.field_value) {
        keys.push(prop.field_value);
      }
    }
  }
  return keys;
}

export async function getTestCases(
  settings: IntegrationSettings,
  qtestProjectId: string,
): Promise<QtestCase[]> {
  if (!settings.qtest.token) return [];

  const allCases: QtestTestCase[] = [];
  let page = 1;
  const pageSize = 100;

  while (true) {
    const url =
      ENDPOINTS.qtest.testCases(settings.qtest.baseUrl, qtestProjectId) +
      `?page=${page}&pageSize=${pageSize}`;

    const data = await qtestFetch<QtestListResponse>(url, settings.qtest.token);
    if (!data || !data.items || data.items.length === 0) break;

    allCases.push(...data.items);
    if (allCases.length >= data.total) break;
    page++;
  }

  return allCases.map((tc) => {
    const selfLink = tc.links?.find((l) => l.rel === 'self');
    return {
      id: String(tc.id),
      name: tc.name,
      url: selfLink?.href ?? `${settings.qtest.baseUrl}/p/${qtestProjectId}/portal/project#tab=testdesign&object=1&id=${tc.id}`,
      jiraKeys: extractJiraKeys(tc),
    };
  });
}
