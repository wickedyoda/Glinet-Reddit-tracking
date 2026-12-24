import { Hono } from 'hono';
import type { MenuItemRequest, UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { formatSummary, syncWiki } from '../core/wiki-sync';

export const menu = new Hono();

menu.post('/sync-wiki', async (c) => {
  await c.req.json<MenuItemRequest>();
  const subredditName = context.subredditName;
  if (!subredditName) {
    return c.json<UiResponse>({ showToast: 'No subreddit context for this action.' }, 200);
  }
  try {
    const summary = await syncWiki(subredditName);
    return c.json<UiResponse>({ showToast: formatSummary(summary) }, 200);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return c.json<UiResponse>({ showToast: `Wiki sync failed: ${message}` }, 200);
  }
});
