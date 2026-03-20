import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getDb } from './db/schema';
import { insertProject, projectExists } from './db/queries';
import settingsRoute from './routes/settings';
import projectsRoute from './routes/projects';
import metricsRoute from './routes/metrics';
import deploymentsRoute from './routes/deployments';
import type { Project } from '../shared/types';

// Seed mock projects
const mockProjects: Project[] = [
  {
    id: 'mock-app-a',
    name: 'exampleAppA',
    appRepo: 'myorg/example-app-a',
    testRepo: 'myorg/example-app-a',
    jiraProjectKey: 'EXA',
    qtestProjectId: '12345',
  },
  {
    id: 'mock-app-b',
    name: 'exampleAppB',
    appRepo: 'myorg/example-app-b',
    testRepo: 'myorg/example-app-b-tests',
    jiraProjectKey: 'EXB',
    qtestProjectId: '67890',
  },
];

// Initialize DB and seed mock data
getDb();
for (const project of mockProjects) {
  if (!projectExists(project.id)) {
    insertProject(project);
    console.log(`Seeded mock project: ${project.name}`);
  }
}

const app = new Hono();

// CORS middleware - allow Vite dev server
app.use(
  '*',
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  }),
);

// Mount routes
app.route('/api/settings', settingsRoute);
app.route('/api/projects', projectsRoute);
app.route('/api/projects', metricsRoute);
app.route('/api/projects', deploymentsRoute);
app.route('/api', metricsRoute); // for /api/tickets/:key/annotation

// Health check
app.get('/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }));

const PORT = 3001;
console.log(`QA Dashboard server running on http://localhost:${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
};
