import { Hono } from 'hono';
import { getSettings, saveSettings } from '../db/queries';
import type { IntegrationSettings } from '../../shared/types';

const settings = new Hono();

settings.get('/', (c) => {
  const data = getSettings();
  return c.json(data);
});

settings.put('/', async (c) => {
  try {
    const body = await c.req.json<IntegrationSettings>();
    if (!body.gitlab || !body.jira || !body.qtest) {
      return c.json({ error: 'Invalid settings format' }, 400);
    }
    saveSettings(body);
    return c.json({ success: true });
  } catch (err) {
    console.error('Error saving settings:', err);
    return c.json({ error: 'Failed to save settings' }, 500);
  }
});

export default settings;
