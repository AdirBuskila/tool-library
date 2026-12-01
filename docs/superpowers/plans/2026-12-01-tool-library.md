# Tool Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public static site listing every named tool in the Obsidian vault, rebuilt from the vault by one command and pushed by the daily scout.

**Architecture:** A dependency-free Node script parses the 10 topic notes into `data.json`, refreshing GitHub stars through the `gh` CLI. A single static page loads `data.json` and filters, searches and sorts in the browser. GitHub Pages serves the repo root.

**Tech Stack:** Node 22 (ESM, `node:test`), plain HTML/CSS/JS, `gh` CLI, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-01-tool-library-design.md`

## Global Constraints

- No npm dependencies, no framework.
- Vault path: `VAULT_DIR` env var, default `C:\Users\Adir\Desktop\Adir\busi-notes\Claude`. The build never writes to the vault.
- Only these notes are read: `Web Design & Frontend`, `Claude Code - Skills & Harness`, `AI Agents & Automation`, `Dev Tools, Backend & Self-hosted`, `Video, Audio & Motion`, `3D, CAD & Graphics`, `Local AI & Models`, `Business & Productivity`, `Learning & Resources`, `Misc - Hardware, Science & Fun`.
- No `instagram.com` URL may appear in `data.json`.
- Entries with no non-Instagram link are skipped.

## Review Focus

1. A note line with several links (`**Title** - [a](..), [b](..)`) yields one record per link, each described by the title.
2. A bare `<http://site>` entry gets its hostname as name and never "N plays" as description.
3. The same URL in two notes appears once (first occurrence wins); trailing slash, `www.` and case do not create duplicates.
4. `gh` missing, offline or a deleted repo: the build still succeeds and keeps the star count written in the note.
5. A repo entry with an empty note description takes the GitHub description when the lookup returns one.

---

### Task 1: Parser

**Files:** Create `scripts/parse.mjs`, `tests/parse.test.mjs`

**Interfaces:**
- Produces: `parseNote(markdown: string, category: string): Record[]` and `dedupe(records: Record[]): Record[]`.
  `Record = {name, url, type: 'repo'|'site', repo: string|null, category, section, description, stars: number|null, found: string|null, via: string|null}`

- [ ] Write tests covering: repo line with stars; link line without stars; multi-link title line; unnamed entry skipped; bare-URL entry; `_(likely)_` stripped; `found … via …` sub line; Instagram sub line ignored; section tracking incl. `New finds (auto-added)` -> `New finds`; `dedupe` normalisation (Review Focus 1-3).
- [ ] Run `node --test tests/` and see them fail.
- [ ] Implement, run again, all pass. Commit.

### Task 2: Stars and build

**Files:** Create `scripts/stars.mjs`, `scripts/build.mjs`, `package.json`, `.gitignore`; output `data.json`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces: `fetchRepoInfo(repos: string[]): Map<string, {stars, description, archived}>` (lower-cased `owner/name` keys; empty map on total failure); `applyRepoInfo(records, info): Record[]` (pure, tested).
  `data.json = {generatedAt: 'YYYY-MM-DD', categories: string[], items: Record[]}`; `npm run build` runs `node scripts/build.mjs`.

- [ ] Test `applyRepoInfo`: fresh stars override, missing repo keeps note stars, empty description filled (Review Focus 4-5).
- [ ] Implement `fetchRepoInfo` with `gh api graphql` in batches of 40 aliased `repository` fields; read partial data when gh exits non-zero.
- [ ] Run `npm run build`; check item count, zero `instagram.com` matches, star refresh count printed. Commit.

### Task 3: Page

**Files:** Create `index.html`, `styles.css`, `app.js`

- Consumes `data.json` as defined above.
- [ ] Search (name, description, repo), category filter with counts, type filter, sort by stars / newest / name, "new" view (found within 7 days of `generatedAt`), result count, empty state. State kept in the URL hash.
- [ ] Verify in the browser at desktop and mobile widths, no console errors. Commit.

### Task 4: Publish and wire the scout

- [ ] `gh repo create AdirBuskila/tool-library --public --source . --push`, enable Pages from `main` root, confirm the live URL returns 200.
- [ ] Update the `daily-tool-scout` task: new step (build, commit, push to this repo only), folder exception, site link in the email.
