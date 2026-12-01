// Looks up current star counts through the gh CLI (uses the login already on this machine).
import { execFileSync } from 'node:child_process';

const BATCH = 40;

function runBatch(repos) {
  const fields = repos
    .map((full, i) => {
      const [owner, name] = full.split('/');
      return `r${i}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { stargazerCount description isArchived }`;
    })
    .join('\n');
  let out;
  try {
    out = execFileSync('gh', ['api', 'graphql', '-f', `query=query {\n${fields}\n}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024,
    });
  } catch (err) {
    // gh exits non-zero when any repo in the batch is missing, but still prints the rest.
    out = err.stdout || '';
  }
  try {
    return JSON.parse(out).data || {};
  } catch {
    return {};
  }
}

export function fetchRepoInfo(repos) {
  const info = new Map();
  const unique = [...new Set(repos.map((r) => r.toLowerCase()))];
  for (let i = 0; i < unique.length; i += BATCH) {
    const batch = unique.slice(i, i + BATCH);
    const data = runBatch(batch);
    batch.forEach((full, j) => {
      const d = data[`r${j}`];
      if (d) info.set(full, { stars: d.stargazerCount, description: d.description || '', archived: d.isArchived });
    });
  }
  return info;
}

export function applyRepoInfo(records, info) {
  return records.map((r) => {
    const d = r.repo && info.get(r.repo.toLowerCase());
    if (!d) return r;
    return { ...r, stars: d.stars, description: r.description || d.description, archived: d.archived };
  });
}
