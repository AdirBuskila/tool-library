# Tool library

A browsable list of repos, websites and tools for building websites and working with Claude Code.
Live at https://adirbuskila.github.io/tool-library/

The list is generated from notes kept elsewhere; `data.json` is the published copy.

- `npm run build` rebuilds `data.json` from the notes and refreshes GitHub star counts (needs the `gh` CLI, logged in).
- `npm run index` writes `00 - All Tools.md`, one Obsidian note listing every tool in a single numbered table (#, tool, summary, link, category, section). It writes `obsidian/` here and the vault copy when the vault is on this computer; `INDEX_OUT` writes to one other path instead.
- `summaries.json` holds the one-line summary of each tool, keyed by its address without `https://`. `npm run index` lists the tools that still need one.
- `npm test` runs the parser tests.
- `npm run serve` previews the site at http://localhost:4173
