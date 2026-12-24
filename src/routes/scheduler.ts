import { Hono } from 'hono';
import type { TaskRequest, TaskResponse } from '@devvit/web/server';
import { context } from '@devvit/web/server';
import { formatSummary, syncWiki } from '../core/wiki-sync';

export const scheduler = new Hono();

scheduler.post('/wiki-sync', async (c) => {
  await c.req.json<TaskRequest>();
  const subredditName = context.subredditName;
  if (!subredditName) {
    console.log('wiki-sync: no subreddit context, skipping');
    return c.json<TaskResponse>({}, 200);
  }
  try {
    const summary = await syncWiki(subredditName);
    console.log(`wiki-sync: ${subredditName} ${formatSummary(summary)}`);
  } catch (err) {
    console.log(`wiki-sync: ${subredditName} failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  return c.json<TaskResponse>({}, 200);
});
