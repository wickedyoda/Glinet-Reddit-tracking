import { reddit } from '@devvit/web/server';

export const REPO = 'wickedyoda/glinet-wiki';
export const BRANCH = 'main';
export const EXPORT_DIR = 'reddit-wiki';
export const SYNC_REASON = 'Sync from github.com/wickedyoda/glinet-wiki';
const SKIP_FILES = new Set(['README.md', 'launch-post.md']);
const USER_AGENT = 'glinet-wiki-sync-devvit';

export type WikiVersionChoice = 'v1' | 'v2';

export type SyncSummary = {
  wikiVersion: WikiVersionChoice;
  created: string[];
  updated: string[];
  unchanged: string[];
  failed: string[];
};

/** Map an export file name to its wiki page name: index.md -> index, x.md -> index/pages/x */
export function pageNameFor(fileName: string): string {
  if (fileName === 'index.md') return 'index';
  return `index/pages/${fileName.replace(/\.md$/, '')}`;
}

/** Human-readable toast line for a sync run. */
export function formatSummary(summary: SyncSummary): string {
  const parts = [
    `${summary.wikiVersion} wiki`,
    `${summary.updated.length} updated`,
    `${summary.created.length} created`,
    `${summary.unchanged.length} unchanged`,
  ];
  if (summary.failed.length > 0) {
    parts.push(`${summary.failed.length} failed`);
  }
  return `Wiki sync (${parts.join(', ')})`;
}

type GitHubEntry = {
  name: string;
  type: string;
  download_url: string | null;
};

async function fetchListing(): Promise<GitHubEntry[]> {
  const res = await fetch(
    `https://api.github.com/repos/${REPO}/contents/${EXPORT_DIR}?ref=${BRANCH}`,
    { headers: { 'User-Agent': USER_AGENT } }
  );
  if (!res.ok) {
    throw new Error(`GitHub listing failed: HTTP ${res.status}`);
  }
  return (await res.json()) as GitHubEntry[];
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) {
    throw new Error(`GitHub fetch failed: HTTP ${res.status} (${url})`);
  }
  return await res.text();
}

/**
 * Copy every page of the reddit-wiki/ export into the subreddit wiki.
 * Uses wiki v2 when the subreddit has it enabled, otherwise v1.
 */
export async function syncWiki(
  subredditName: string,
  log: (msg: string) => void = console.log
): Promise<SyncSummary> {
  const useV2 = await reddit.isWikiV2Enabled(subredditName);
  const wikiVersion: WikiVersionChoice = useV2 ? 'v2' : 'v1';
  const summary: SyncSummary = {
    wikiVersion,
    created: [],
    updated: [],
    unchanged: [],
    failed: [],
  };

  const entries = await fetchListing();
  const files = entries
    .filter(
      (e) => e.type === 'file' && e.name.endsWith('.md') && !SKIP_FILES.has(e.name) && e.download_url
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  if (files.length === 0) {
    throw new Error('no markdown files found in the reddit-wiki export');
  }

  for (const file of files) {
    const page = pageNameFor(file.name);
    try {
      const content = await fetchText(file.download_url as string);
      let existing = null;
      try {
        existing = await reddit.getWikiPage(subredditName, page, { wikiVersion });
      } catch {
        existing = null;
      }

      if (existing && existing.content.trim() === content.trim()) {
        summary.unchanged.push(page);
        continue;
      }
      if (existing) {
        await existing.update(content, SYNC_REASON);
        summary.updated.push(page);
        log(`wiki-sync: updated ${page}`);
      } else {
        await reddit.createWikiPage({
          subredditName,
          page,
          content,
          reason: SYNC_REASON,
          wikiVersion,
        });
        summary.created.push(page);
        log(`wiki-sync: created ${page}`);
      }
    } catch (err) {
      summary.failed.push(page);
      log(`wiki-sync: ${page} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return summary;
}
