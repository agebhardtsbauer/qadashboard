import React, { useEffect, useState } from 'react';
import { settingsApi, projectsApi } from '../api/client';
import type { IntegrationSettings, Project } from '../../../shared/types';

interface Props {
  onProjectsChange: (projects: Project[]) => void;
}

const defaultSettings: IntegrationSettings = {
  gitlab: { baseUrl: '', token: '' },
  jira:   { baseUrl: '', email: '', token: '' },
  qtest:  { baseUrl: '', token: '' },
};

type ToastType = 'success' | 'error';

interface Toast {
  message: string;
  type: ToastType;
}

export default function SettingsPage({ onProjectsChange }: Props) {
  const [settings, setSettings] = useState<IntegrationSettings>(defaultSettings);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  // Project management state
  const [projects, setProjects] = useState<Project[]>([]);
  const [showAddProject, setShowAddProject] = useState(false);
  const [newProject, setNewProject] = useState<Omit<Project, 'id'>>({
    name: '',
    appRepo: '',
    testRepo: '',
    jiraProjectKey: '',
    qtestProjectId: '',
  });
  const [addingProject, setAddingProject] = useState(false);

  useEffect(() => {
    settingsApi.get().then(setSettings).catch(console.error);
    projectsApi.list().then(setProjects).catch(console.error);
  }, []);

  const showToast = (message: string, type: ToastType) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingsApi.put(settings);
      showToast('Settings saved successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingProject(true);
    try {
      const created = await projectsApi.create({
        ...newProject,
        testRepo: newProject.testRepo || newProject.appRepo,
      });
      const updated = [...projects, created];
      setProjects(updated);
      onProjectsChange(updated);
      setNewProject({ name: '', appRepo: '', testRepo: '', jiraProjectKey: '', qtestProjectId: '' });
      setShowAddProject(false);
      showToast('Project added successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add project.', 'error');
    } finally {
      setAddingProject(false);
    }
  };

  const handleDeleteProject = async (id: string, name: string) => {
    if (!confirm(`Delete project "${name}"?`)) return;
    try {
      await projectsApi.delete(id);
      const updated = projects.filter((p) => p.id !== id);
      setProjects(updated);
      onProjectsChange(updated);
      showToast('Project deleted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete project.', 'error');
    }
  };

  return (
    <div className="page">
      {toast && (
        <div className={`toast toast--${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure integrations and projects</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="settings-form">
        {/* GitLab Section */}
        <section className="settings-section">
          <h2 className="settings-section-title">GitLab</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="gitlab-url" className="form-label">Base URL</label>
              <input
                id="gitlab-url"
                type="url"
                className="form-input"
                placeholder="https://gitlab.example.com"
                value={settings.gitlab.baseUrl}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, gitlab: { ...s.gitlab, baseUrl: e.target.value } }))
                }
              />
            </div>
            <div className="form-group">
              <label htmlFor="gitlab-token" className="form-label">Personal Access Token</label>
              <input
                id="gitlab-token"
                type="password"
                className="form-input"
                placeholder="glpat-..."
                value={settings.gitlab.token}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, gitlab: { ...s.gitlab, token: e.target.value } }))
                }
              />
            </div>
          </div>
        </section>

        {/* Jira Section */}
        <section className="settings-section">
          <h2 className="settings-section-title">Jira</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="jira-url" className="form-label">Base URL</label>
              <input
                id="jira-url"
                type="url"
                className="form-input"
                placeholder="https://yourorg.atlassian.net"
                value={settings.jira.baseUrl}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, jira: { ...s.jira, baseUrl: e.target.value } }))
                }
              />
            </div>
            <div className="form-group">
              <label htmlFor="jira-email" className="form-label">Email</label>
              <input
                id="jira-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={settings.jira.email}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, jira: { ...s.jira, email: e.target.value } }))
                }
              />
            </div>
            <div className="form-group">
              <label htmlFor="jira-token" className="form-label">API Token</label>
              <input
                id="jira-token"
                type="password"
                className="form-input"
                placeholder="API token from Atlassian account settings"
                value={settings.jira.token}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, jira: { ...s.jira, token: e.target.value } }))
                }
              />
            </div>
          </div>
        </section>

        {/* qTest Section */}
        <section className="settings-section">
          <h2 className="settings-section-title">qTest</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="qtest-url" className="form-label">Base URL</label>
              <input
                id="qtest-url"
                type="url"
                className="form-input"
                placeholder="https://yourorg.qtestnet.com"
                value={settings.qtest.baseUrl}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, qtest: { ...s.qtest, baseUrl: e.target.value } }))
                }
              />
            </div>
            <div className="form-group">
              <label htmlFor="qtest-token" className="form-label">API Token</label>
              <input
                id="qtest-token"
                type="password"
                className="form-input"
                placeholder="Bearer token"
                value={settings.qtest.token}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, qtest: { ...s.qtest, token: e.target.value } }))
                }
              />
            </div>
          </div>
        </section>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Projects Management */}
      <section className="settings-section projects-section">
        <div className="section-header-row">
          <h2 className="settings-section-title">Projects</h2>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAddProject((v) => !v)}
          >
            {showAddProject ? 'Cancel' : '+ Add Project'}
          </button>
        </div>

        {showAddProject && (
          <form onSubmit={handleAddProject} className="add-project-form">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Project Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="My App"
                  value={newProject.name}
                  onChange={(e) => setNewProject((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">App Repo (GitLab path) *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="myorg/my-app"
                  value={newProject.appRepo}
                  onChange={(e) => setNewProject((p) => ({ ...p, appRepo: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Test Repo (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="defaults to App Repo"
                  value={newProject.testRepo}
                  onChange={(e) => setNewProject((p) => ({ ...p, testRepo: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Jira Project Key</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="MYAPP"
                  value={newProject.jiraProjectKey}
                  onChange={(e) => setNewProject((p) => ({ ...p, jiraProjectKey: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">qTest Project ID</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="12345"
                  value={newProject.qtestProjectId}
                  onChange={(e) => setNewProject((p) => ({ ...p, qtestProjectId: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={addingProject}>
                {addingProject ? 'Adding...' : 'Add Project'}
              </button>
            </div>
          </form>
        )}

        <div className="projects-list">
          {projects.length === 0 ? (
            <p className="empty-state">No projects configured.</p>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>App Repo</th>
                    <th>Test Repo</th>
                    <th>Jira Key</th>
                    <th>qTest ID</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td className="code-cell">{p.appRepo}</td>
                      <td className="code-cell">{p.testRepo}</td>
                      <td className="code-cell">{p.jiraProjectKey || <span className="muted">—</span>}</td>
                      <td className="code-cell">{p.qtestProjectId || <span className="muted">—</span>}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteProject(p.id, p.name)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
