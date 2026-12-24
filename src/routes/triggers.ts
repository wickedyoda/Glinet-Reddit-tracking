import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  const input = await c.req.json<OnAppInstallRequest>();
  console.log(`App installed to subreddit: r/${input.subreddit?.name ?? '(unknown)'}`);
  return c.json<TriggerResponse>({}, 200);
});
