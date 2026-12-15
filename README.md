# Tool library

A browsable list of repos, websites and tools for building websites and working with Claude Code.
Live at https://adirbuskila.github.io/tool-library/

The list is generated from notes kept elsewhere; `data.json` is the published copy.

- `npm run build` rebuilds `data.json` from the notes and refreshes GitHub star counts (needs the `gh` CLI, logged in).
- `npm run index` writes `obsidian/00 - All Tools.md`: one Obsidian note listing every tool from every category in a single numbered table (#, tool, link, category, section). Set `INDEX_OUT` to a path inside the vault to write it there directly.
- `npm test` runs the parser tests.
- `npm run serve` previews the site at http://localhost:4173
