import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { projectsApi } from './api/client';
import ProjectSelector from './components/ProjectSelector';
import DashboardPage from './pages/DashboardPage';
import DeploymentsPage from './pages/DeploymentsPage';
import SettingsPage from './pages/SettingsPage';
import type { Project } from '../../shared/types';

const STORAGE_KEY = 'qa_selected_project';

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  });
  const [loadingProjects, setLoadingProjects] = useState(true);

  useEffect(() => {
    projectsApi
      .list()
      .then((data) => {
        setProjects(data);
        if (!selectedProjectId && data.length > 0) {
          setSelectedProjectId(data[0].id);
        }
      })
      .catch(console.error)
      .finally(() => setLoadingProjects(false));
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      localStorage.setItem(STORAGE_KEY, selectedProjectId);
    }
  }, [selectedProjectId]);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;

  return (
    <BrowserRouter>
      <div className="app-layout">
        <header className="app-header">
          <div className="header-left">
            <span className="app-logo">QA Dashboard</span>
          </div>
          <div className="header-center">
            <nav className="app-nav">
              <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                Dashboard
              </NavLink>
              <NavLink to="/deployments" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                Deployments
              </NavLink>
              <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                Settings
              </NavLink>
            </nav>
          </div>
          <div className="header-right">
            {!loadingProjects && (
              <ProjectSelector
                projects={projects}
                selectedId={selectedProjectId}
                onChange={setSelectedProjectId}
              />
            )}
          </div>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={<DashboardPage project={selectedProject} />}
            />
            <Route
              path="/deployments"
              element={<DeploymentsPage project={selectedProject} />}
            />
            <Route path="/settings" element={<SettingsPage onProjectsChange={setProjects} />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
