import { getDb } from './schema';
import type { IntegrationSettings, Project, ProjectMetrics } from '../../shared/types';

// ─── Settings ───────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: IntegrationSettings = {
  gitlab: { baseUrl: '', token: '' },
  jira:   { baseUrl: '', email: '', token: '' },
  qtest:  { baseUrl: '', token: '' },
};

export function getSettings(): IntegrationSettings {
  const db = getDb();
  const row = db.query<{ value: string }, []>('SELECT value FROM settings WHERE key = ?').get('integrations');
  if (!row) return DEFAULT_SETTINGS;
  try {
    return JSON.parse(row.value) as IntegrationSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: IntegrationSettings): void {
  const db = getDb();
  db.query('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
    'integrations',
    JSON.stringify(settings),
  );
}

// ─── Projects ────────────────────────────────────────────────────────────────

interface ProjectRow {
  id: string;
  name: string;
  app_repo: string;
  test_repo: string;
  jira_project_key: string;
  qtest_project_id: string;
}

function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    appRepo: row.app_repo,
    testRepo: row.test_repo,
    jiraProjectKey: row.jira_project_key,
    qtestProjectId: row.qtest_project_id,
  };
}

export function getAllProjects(): Project[] {
  const db = getDb();
  const rows = db.query<ProjectRow, []>('SELECT * FROM projects ORDER BY name').all();
  return rows.map(rowToProject);
}

export function getProjectById(id: string): Project | null {
  const db = getDb();
  const row = db.query<ProjectRow, [string]>('SELECT * FROM projects WHERE id = ?').get(id);
  return row ? rowToProject(row) : null;
}

export function insertProject(project: Project): void {
  const db = getDb();
  db.query(
    `INSERT INTO projects (id, name, app_repo, test_repo, jira_project_key, qtest_project_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(project.id, project.name, project.appRepo, project.testRepo, project.jiraProjectKey, project.qtestProjectId);
}

export function updateProject(id: string, project: Partial<Omit<Project, 'id'>>): void {
  const db = getDb();
  const fields: string[] = [];
  const values: (string)[] = [];

  if (project.name !== undefined) { fields.push('name = ?'); values.push(project.name); }
  if (project.appRepo !== undefined) { fields.push('app_repo = ?'); values.push(project.appRepo); }
  if (project.testRepo !== undefined) { fields.push('test_repo = ?'); values.push(project.testRepo); }
  if (project.jiraProjectKey !== undefined) { fields.push('jira_project_key = ?'); values.push(project.jiraProjectKey); }
  if (project.qtestProjectId !== undefined) { fields.push('qtest_project_id = ?'); values.push(project.qtestProjectId); }

  if (fields.length === 0) return;
  values.push(id);

  db.query(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`).run(...values);
}

export function deleteProject(id: string): void {
  const db = getDb();
  db.query('DELETE FROM projects WHERE id = ?').run(id);
}

export function projectExists(id: string): boolean {
  const db = getDb();
  const row = db.query<{ id: string }, [string]>('SELECT id FROM projects WHERE id = ?').get(id);
  return row !== null;
}

// ─── Metrics Cache ───────────────────────────────────────────────────────────

interface MetricsCacheRow {
  project_id: string;
  data: string;
  cached_at: number;
}

export function getCachedMetrics(projectId: string): { data: ProjectMetrics; cachedAt: number } | null {
  const db = getDb();
  const row = db.query<MetricsCacheRow, [string]>('SELECT * FROM metrics_cache WHERE project_id = ?').get(projectId);
  if (!row) return null;
  try {
    return { data: JSON.parse(row.data) as ProjectMetrics, cachedAt: row.cached_at };
  } catch {
    return null;
  }
}

export function setCachedMetrics(projectId: string, metrics: ProjectMetrics): void {
  const db = getDb();
  db.query(
    'INSERT OR REPLACE INTO metrics_cache (project_id, data, cached_at) VALUES (?, ?, ?)',
  ).run(projectId, JSON.stringify(metrics), Date.now());
}

// ─── Jira Annotations ────────────────────────────────────────────────────────

interface JiraAnnotationRow {
  ticket_key: string;
  is_automatable: number;
  qtest_case_ids: string;
}

export interface JiraAnnotation {
  ticketKey: string;
  isAutomatable: boolean;
  qtestCaseIds: string[];
}

export function getAnnotation(ticketKey: string): JiraAnnotation | null {
  const db = getDb();
  const row = db.query<JiraAnnotationRow, [string]>(
    'SELECT * FROM jira_annotations WHERE ticket_key = ?',
  ).get(ticketKey);
  if (!row) return null;
  return {
    ticketKey: row.ticket_key,
    isAutomatable: row.is_automatable === 1,
    qtestCaseIds: JSON.parse(row.qtest_case_ids) as string[],
  };
}

export function getAllAnnotations(): Map<string, JiraAnnotation> {
  const db = getDb();
  const rows = db.query<JiraAnnotationRow, []>('SELECT * FROM jira_annotations').all();
  const map = new Map<string, JiraAnnotation>();
  for (const row of rows) {
    map.set(row.ticket_key, {
      ticketKey: row.ticket_key,
      isAutomatable: row.is_automatable === 1,
      qtestCaseIds: JSON.parse(row.qtest_case_ids) as string[],
    });
  }
  return map;
}

export function upsertAnnotation(ticketKey: string, isAutomatable: boolean, qtestCaseIds: string[]): void {
  const db = getDb();
  db.query(
    `INSERT OR REPLACE INTO jira_annotations (ticket_key, is_automatable, qtest_case_ids)
     VALUES (?, ?, ?)`,
  ).run(ticketKey, isAutomatable ? 1 : 0, JSON.stringify(qtestCaseIds));
}
