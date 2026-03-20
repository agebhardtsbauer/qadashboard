import React from 'react';
import type { Project } from '../../../shared/types';

interface Props {
  projects: Project[];
  selectedId: string;
  onChange: (id: string) => void;
}

export default function ProjectSelector({ projects, selectedId, onChange }: Props) {
  if (projects.length === 0) {
    return <span className="project-selector-empty">No projects</span>;
  }

  return (
    <div className="project-selector">
      <label htmlFor="project-select" className="project-selector-label">
        Project:
      </label>
      <select
        id="project-select"
        className="project-selector-select"
        value={selectedId}
        onChange={(e) => onChange(e.target.value)}
      >
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
}
