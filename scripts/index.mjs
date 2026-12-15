// Writes one Obsidian note that lists every tool from every category in a single numbered table.
// Reads data.json (run `npm run build` first for a fresh list). Set INDEX_OUT to write it straight into the vault.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { indexNote } from './index-note.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.INDEX_OUT || join(ROOT, 'obsidian', '00 - All Tools.md');

const data = JSON.parse(readFileSync(join(ROOT, 'data.json'), 'utf8'));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, indexNote(data), 'utf8');
console.log(`${data.items.length} tools written to ${OUT}`);
