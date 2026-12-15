// Builds the "all tools" Obsidian note from data.json content. Pure: no file or network access.

// Pipes split table cells and brackets break links, so both are escaped inside cells.
const cell = (text) => String(text ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const linkText = (text) => cell(text).replace(/([[\]])/g, '\\$1');

export function indexNote({ generatedAt, categories, items }) {
  const order = new Map(categories.map((c, i) => [c, i]));
  const sorted = items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => (order.get(a.item.category) ?? 99) - (order.get(b.item.category) ?? 99) || a.i - b.i)
    .map(({ item }) => item);

  const counts = new Map();
  for (const item of sorted) counts.set(item.category, (counts.get(item.category) || 0) + 1);

  const lines = [
    '# All Tools',
    '',
    `Every tool from every category, in one numbered list. ${items.length} tools, updated ${generatedAt}.`,
    'Back to [[00 - Tools Index]].',
    '',
    '## Categories',
    '',
    ...categories.map((c) => `- [[${c}]] (${counts.get(c) || 0})`),
    '',
    '## Tools',
    '',
    '| # | Tool | Link | Category | Section |',
    '|--:|------|------|----------|---------|',
  ];
  sorted.forEach((item, i) => {
    const stars = item.stars != null ? ` ⭐ ${item.stars.toLocaleString('en-US')}` : '';
    lines.push(
      `| ${i + 1} | ${cell(item.name)}${stars} | [${linkText(item.repo || new URL(item.url).hostname.replace(/^www\./, ''))}](${item.url.replace(/ /g, '%20').replace(/\)/g, '%29')}) | [[${item.category}]] | ${cell(item.section)} |`,
    );
  });
  return lines.join('\n') + '\n';
}
