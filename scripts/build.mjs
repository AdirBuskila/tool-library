// Rebuilds data.json from the Obsidian vault. The vault is only read, never written.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseNote, dedupe } from './parse.mjs';
import { fetchRepoInfo, applyRepoInfo } from './stars.mjs';

const VAULT = process.env.VAULT_DIR || 'C:\\Users\\Adir\\Desktop\\Adir\\busi-notes\\Claude';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'data.json');

// Only these notes are published. Personal notes, sources and the log are deliberately absent.
const NOTES = [
  'Web Design & Frontend',
  'Claude Code - Skills & Harness',
  'AI Agents & Automation',
  'Dev Tools, Backend & Self-hosted',
  'Video, Audio & Motion',
  '3D, CAD & Graphics',
  'Local AI & Models',
  'Business & Productivity',
  'Learning & Resources',
  'Misc - Hardware, Science & Fun',
];

if (!existsSync(VAULT)) {
  console.error(`Vault folder not found: ${VAULT}`);
  process.exit(1);
}

let records = [];
for (const note of NOTES) {
  const file = join(VAULT, `${note}.md`);
  if (!existsSync(file)) {
    console.warn(`Skipped missing note: ${note}`);
    continue;
  }
  records.push(...parseNote(readFileSync(file, 'utf8'), note));
}
records = dedupe(records);

const repos = records.filter((r) => r.repo).map((r) => r.repo);
const info = process.env.SKIP_STARS ? new Map() : fetchRepoInfo(repos);
records = applyRepoInfo(records, info);

const leaked = records.filter((r) => /instagram\.com/i.test(JSON.stringify(r)));
if (leaked.length) {
  console.error(`Refusing to write: ${leaked.length} record(s) contain an Instagram link.`);
  process.exit(1);
}
if (records.length === 0) {
  console.error('Refusing to write: no tools were parsed from the vault.');
  process.exit(1);
}

const today = new Date().toLocaleDateString('sv-SE');
const data = { generatedAt: today, categories: NOTES, items: records };
writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n', 'utf8');

const uniqueRepos = new Set(repos.map((r) => r.toLowerCase())).size;
console.log(`${records.length} tools written (${uniqueRepos} GitHub repos, stars refreshed for ${info.size}).`);
