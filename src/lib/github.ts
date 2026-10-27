// Reads a GitHub repository (public, or private with a read-only token) for code review.
import { getGithubToken } from './store';

export interface RepoFile {
  path: string;
  content: string;
}
export interface RepoSnapshot {
  owner: string;
  repo: string;
  branch: string;
  commit: string;
  commits: string[]; // recent commit messages, newest first
  tree: { path: string; size: number }[];
  files: RepoFile[];
  omitted: string[];
  chars: number;
}

const SKIP_DIRS = /(^|\/)(node_modules|\.git|venv|\.venv|env|__pycache__|dist|build|target|out|\.idea|\.vscode|\.pytest_cache|\.mypy_cache|coverage|\.gradle|\.next|bin|obj)\//;
const TEXT_EXT = /\.(py|java|js|mjs|cjs|ts|tsx|jsx|md|txt|toml|cfg|ini|json|ya?ml|html|css|scss|sql|sh|bat|ps1|gradle|kts|xml|properties|ipynb|c|cpp|h|cs|go|rb|rs)$/i;
const TEXT_NAMES = /(^|\/)(Dockerfile|Makefile|Procfile|\.gitignore|\.gitattributes|\.editorconfig|LICENSE|README|\.env\.example|requirements[\w.-]*\.txt|Pipfile)$/;
const LOCKFILES = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|Pipfile\.lock|gradle\.lockfile)$/;
const SECRETS = /(^|\/)\.env(\.[\w-]+)?$/; // never read; listed in the tree so the reviewer can flag it
const MAX_FILE = 60_000;
const MAX_TOTAL = 250_000;

export function parseRepoUrl(url: string): { owner: string; repo: string } | null {
  const m = url.trim().match(/^https?:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return m ? { owner: m[1], repo: m[2] } : null;
}

function priority(path: string): number {
  const p = path.toLowerCase();
  if (/(^|\/)readme/.test(p)) return 0;
  if (/(^|\/)(requirements|pyproject|setup\.py|package\.json|pom\.xml|build\.gradle|\.gitignore|dockerfile)/.test(p)) return 1;
  if (/(^|\/)(tests?|spec|__tests__)\/|(_test|\.test|\.spec|test_)/.test(p)) return 3;
  if (/\.(md|txt|json|ya?ml|toml|cfg|ini)$/.test(p)) return 4;
  return 2; // source code
}

async function gh<T>(path: string): Promise<T> {
  const token = getGithubToken();
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (res.status === 404) throw new Error(token ? 'Repository not found (check the URL and token access).' : 'Repository not found. If it is private, add a GitHub token in Profile.');
  if (res.status === 403 || res.status === 429) throw new Error('GitHub rate limit reached. Try again later, or add a GitHub token in Profile.');
  if (!res.ok) throw new Error(`GitHub error ${res.status}.`);
  return res.json() as Promise<T>;
}

async function fileText(owner: string, repo: string, sha: string, path: string): Promise<string> {
  const token = getGithubToken();
  const enc = path.split('/').map(encodeURIComponent).join('/');
  const res = token
    ? await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${enc}?ref=${sha}`, {
        headers: { Accept: 'application/vnd.github.raw', Authorization: `Bearer ${token}` },
      })
    : await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${sha}/${enc}`);
  if (!res.ok) throw new Error(`Could not read ${path} (${res.status})`);
  return res.text();
}

export async function fetchRepo(url: string, onProgress?: (msg: string) => void): Promise<RepoSnapshot> {
  const parsed = parseRepoUrl(url);
  if (!parsed) throw new Error('Use a URL like https://github.com/you/project');
  const { owner, repo } = parsed;
  onProgress?.('Reading repository…');
  const info = await gh<{ default_branch: string }>(`/repos/${owner}/${repo}`);
  const branch = info.default_branch;
  const commitsRaw = await gh<{ sha: string; commit: { message: string } }[]>(`/repos/${owner}/${repo}/commits?per_page=30&sha=${encodeURIComponent(branch)}`);
  if (!commitsRaw.length) throw new Error('This repository has no commits yet.');
  const commit = commitsRaw[0].sha;
  const treeRes = await gh<{ tree: { path: string; type: string; size?: number }[]; truncated: boolean }>(
    `/repos/${owner}/${repo}/git/trees/${commit}?recursive=1`,
  );
  const blobs = treeRes.tree.filter((t) => t.type === 'blob').map((t) => ({ path: t.path, size: t.size ?? 0 }));
  // Show the real tree, but collapse dependency/build folders into one line each (committing them is itself a finding).
  const tree = blobs.filter((b) => !SKIP_DIRS.test(b.path));
  const collapsed = new Map<string, number>();
  for (const b of blobs) {
    const m = b.path.match(SKIP_DIRS);
    if (m) {
      const dir = b.path.slice(0, (m.index ?? 0) + m[0].length);
      collapsed.set(dir, (collapsed.get(dir) ?? 0) + 1);
    }
  }
  for (const [dir, n] of collapsed) tree.push({ path: `${dir} (${n} files committed)`, size: 0 });

  const candidates = blobs
    .filter((b) => !SKIP_DIRS.test(b.path) && !LOCKFILES.test(b.path) && !SECRETS.test(b.path))
    .filter((b) => TEXT_EXT.test(b.path) || TEXT_NAMES.test(b.path))
    .sort((a, b) => priority(a.path) - priority(b.path) || a.path.localeCompare(b.path));

  const files: RepoFile[] = [];
  const omitted: string[] = [];
  let chars = 0;
  const chosen: typeof candidates = [];
  for (const c of candidates) {
    if (c.size > MAX_FILE || chars + c.size > MAX_TOTAL) omitted.push(`${c.path} (${Math.round(c.size / 1024)} KB)`);
    else {
      chosen.push(c);
      chars += c.size;
    }
  }
  for (let i = 0; i < chosen.length; i += 6) {
    onProgress?.(`Reading files… ${Math.min(i + 6, chosen.length)}/${chosen.length}`);
    const batch = await Promise.all(
      chosen.slice(i, i + 6).map(async (c) => ({ path: c.path, content: await fileText(owner, repo, commit, c.path) })),
    );
    files.push(...batch);
  }
  return {
    owner,
    repo,
    branch,
    commit,
    commits: commitsRaw.map((c) => c.commit.message.split('\n')[0]),
    tree: tree.slice(0, 500),
    files,
    omitted,
    chars: files.reduce((n, f) => n + f.content.length, 0),
  };
}
