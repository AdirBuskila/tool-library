# Tool Library site - design

Approved by Adir on 2026-12-01.

## Intent

A public, browsable website of the repos, websites and tools kept in the Obsidian vault at
`C:\Users\Adir\Desktop\Adir\busi-notes\Claude`, so they can be filtered by category and sorted
by GitHub stars. The vault stays the source of truth. The daily tool-scout task updates the
vault, rebuilds the site and pushes it to GitHub.

## Goals

- Every named tool in the 10 topic notes appears as a card with name, link, category, description, stars.
- Filter by category and by type (GitHub repo / website); search; sort by stars, newest, name.
- One command rebuilds the site data from the vault; the result is identical for identical input.
- The scheduled task runs that command, commits and pushes.

## Non-goals and anti-goals

- No editing on the site; no backend; no framework or dependencies.
- Nothing personal goes public: `Instagram Saves - Personal`, `Sources`, `Update Log`, `Video Creation`,
  `_archive` and Instagram saved-post links are never published.
- Entries with no tool link ("tool not named in the caption") are skipped.

## Approaches

1. **Static page + Node build script, GitHub Pages (picked).** No build chain to break in a nightly job.
2. Framework site (Astro / Next). Rejected: extra tooling for a single filterable list.
3. Site reading the vault live. Rejected: a public site cannot reach local files.

## Design

- Folder `C:\Users\Adir\Desktop\Coding\Dev\tool-library`, public repo `AdirBuskila/tool-library`,
  served by GitHub Pages from the `main` branch root.
- `scripts/build.mjs` (Node, no dependencies): parses the topic notes into records
  `{name, url, category, section, description, stars, repo, found, via, type}` and writes `data.json`.
  Vault path comes from `VAULT_DIR` or the default above.
- Stars: refreshed through `gh api graphql` in batches; falls back to the number written in the note
  when the lookup fails.
- `index.html`, `styles.css`, `app.js`: one page that loads `data.json`.
- Scheduled task: one extra step after the log, with an exception to the "never touch files outside
  this folder" rule for the site folder only; the email gains a link to the site.

## Left to the builder (Claude's calls)

Visual direction, card layout, exact parsing rules for multi-link entries, the "new" window (7 days).
