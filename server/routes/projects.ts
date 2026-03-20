import { Hono } from 'hono';
import { getAllProjects, getProjectById, insertProject, updateProject, deleteProject } from '../db/queries';
import type { Project } from '../../shared/types';

const projects = new Hono();

projects.get('/', (c) => {
  const data = getAllProjects();
  return c.json(data);
});

projects.post('/', async (c) => {
  try {
    const body = await c.req.json<Omit<Project, 'id'>>();
    if (!body.name || !body.appRepo) {
      return c.json({ error: 'name and appRepo are required' }, 400);
    }
    const project: Project = {
      id: crypto.randomUUID(),
      name: body.name,
      appRepo: body.appRepo,
      testRepo: body.testRepo ?? body.appRepo,
      jiraProjectKey: body.jiraProjectKey ?? '',
      qtestProjectId: body.qtestProjectId ?? '',
    };
    insertProject(project);
    return c.json(project, 201);
  } catch (err) {
    console.error('Error creating project:', err);
    return c.json({ error: 'Failed to create project' }, 500);
  }
});

projects.put('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const existing = getProjectById(id);
    if (!existing) {
      return c.json({ error: 'Project not found' }, 404);
    }
    const body = await c.req.json<Partial<Omit<Project, 'id'>>>();
    updateProject(id, body);
    const updated = getProjectById(id);
    return c.json(updated);
  } catch (err) {
    console.error('Error updating project:', err);
    return c.json({ error: 'Failed to update project' }, 500);
  }
});

projects.delete('/:id', (c) => {
  try {
    const id = c.req.param('id');
    const existing = getProjectById(id);
    if (!existing) {
      return c.json({ error: 'Project not found' }, 404);
    }
    deleteProject(id);
    return c.json({ success: true });
  } catch (err) {
    console.error('Error deleting project:', err);
    return c.json({ error: 'Failed to delete project' }, 500);
  }
});

export default projects;
