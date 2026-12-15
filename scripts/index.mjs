// Writes one Obsidian note that lists every tool from every category in a single numbered table.
// Reads data.json (run `npm run build` first for a fresh list) and summaries.json.
// Writes the repo copy and, when the vault is on this computer, the vault copy. INDEX_OUT writes to that one path instead.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { indexNote, missingSummaries } from './index-note.mjs';
import { urlKey } from './parse.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VAULT = process.env.VAULT_DIR || 'C:\\Users\\Adir\\Desktop\\Adir\\busi-notes\\Claude';
const NAME = '00 - All Tools.md';

const read = (file) => JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
const data = read('data.json');
const summaries = read('summaries.json');
const note = indexNote(data, summaries);

// The repo is public, so the same rule as in build.mjs applies here.
if (/instagram\.com/i.test(note)) {
  console.error('Refusing to write: the note contains an Instagram link.');
  process.exit(1);
}

const outs = process.env.INDEX_OUT ? [process.env.INDEX_OUT] : [join(ROOT, 'obsidian', NAME)];
if (!process.env.INDEX_OUT && existsSync(VAULT)) outs.push(join(VAULT, NAME));
for (const out of outs) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, note, 'utf8');
  console.log(`${data.items.length} tools written to ${out}`);
}

const missing = missingSummaries(data.items, summaries);
console.log(`${missing.length} tools without a summary.`);
for (const item of missing) console.log(`MISSING "${urlKey(item.url)}" - ${item.name} - ${item.description}`);
