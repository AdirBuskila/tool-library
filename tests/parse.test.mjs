import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNote, dedupe, cleanUrl } from '../scripts/parse.mjs';
import { applyRepoInfo } from '../scripts/stars.mjs';

const NOTE = `# Web Design & Frontend

Intro line. Back to [[00 - Tools Index]].

## UI components

- [shadcn-ui/ui](https://github.com/shadcn-ui/ui) - 121,247 stars - Accessible components. _(likely)_
  <sub>[reel](https://www.instagram.com/reel/abc/)</sub>
- [21st.dev](https://21st.dev) - React UI component registry
  <sub>[saved post](https://www.instagram.com/p/xyz/) · @someone</sub>
- **CSS tools** - [hamburgers](https://jonsuh.com/hamburgers), [neumorphism.io](https://neumorphism.io/)
- **Powerful websites: animated components** - tool not named in the caption, open the post
  <sub>[saved post](https://www.instagram.com/p/nope/) · @x</sub>
- <http://featurenest.com> - 58,210 plays
  <sub>Here are some standout tools: **Formscn** http://formscn.space</sub>
- [sandunppt/svgstudio](https://github.com/sandunppt/svgstudio) - 5 stars -  _(likely)_

## New finds (auto-added)

<!-- The daily tool-scout task appends here -->
- [AlexjComeau/marmalade](https://github.com/AlexjComeau/marmalade) - 55 stars - Asks AI engines which brands they recommend.
  <sub>found 2026-12-01 via GitHub search (topic:mcp)</sub>
`;

const recs = parseNote(NOTE, 'Web Design & Frontend');
const by = (name) => recs.find((r) => r.name === name);

test('repo line with stars', () => {
  const r = by('shadcn-ui/ui');
  assert.equal(r.type, 'repo');
  assert.equal(r.repo, 'shadcn-ui/ui');
  assert.equal(r.stars, 121247);
  assert.equal(r.description, 'Accessible components.');
  assert.equal(r.category, 'Web Design & Frontend');
  assert.equal(r.section, 'UI components');
  assert.equal(r.found, null);
});

test('site line without stars', () => {
  const r = by('21st.dev');
  assert.equal(r.type, 'site');
  assert.equal(r.stars, null);
  assert.equal(r.description, 'React UI component registry');
});

test('titled multi-link line gives one record per link', () => {
  assert.equal(by('hamburgers').description, 'CSS tools');
  assert.equal(by('neumorphism.io').url, 'https://neumorphism.io/');
});

test('unnamed entry is skipped and no instagram url survives', () => {
  assert.equal(recs.length, 7);
  assert.ok(!JSON.stringify(recs).includes('instagram.com'));
});

test('bare url entry uses hostname and has no plays text', () => {
  const r = by('featurenest.com');
  assert.equal(r.url, 'http://featurenest.com');
  assert.equal(r.description, '');
});

test('empty description stays empty', () => {
  assert.equal(by('sandunppt/svgstudio').description, '');
  assert.equal(by('sandunppt/svgstudio').stars, 5);
});

test('found line and section rename', () => {
  const r = by('AlexjComeau/marmalade');
  assert.equal(r.found, '2026-12-01');
  assert.equal(r.via, 'GitHub search (topic:mcp)');
  assert.equal(r.section, 'New finds');
});

test('dedupe ignores scheme, www, case and trailing slash', () => {
  const a = { name: 'A', url: 'https://www.Example.com/tool/', description: '', stars: null, found: null, via: null };
  const b = { name: 'B', url: 'http://example.com/tool', description: 'filled', stars: 3, found: '2026-12-01', via: 'x' };
  const out = dedupe([a, b]);
  assert.equal(out.length, 1);
  assert.equal(out[0].name, 'A');
  assert.equal(out[0].description, 'filled');
  assert.equal(out[0].stars, 3);
});

test('applyRepoInfo refreshes stars, keeps note stars when lookup misses, fills empty description', () => {
  const info = new Map([
    ['shadcn-ui/ui', { stars: 130000, description: 'From GitHub', archived: false }],
    ['sandunppt/svgstudio', { stars: 9, description: 'SVG studio', archived: true }],
  ]);
  const out = applyRepoInfo(recs, info);
  const get = (n) => out.find((r) => r.name === n);
  assert.equal(get('shadcn-ui/ui').stars, 130000);
  assert.equal(get('shadcn-ui/ui').description, 'Accessible components.');
  assert.equal(get('sandunppt/svgstudio').description, 'SVG studio');
  assert.equal(get('sandunppt/svgstudio').archived, true);
  assert.equal(get('AlexjComeau/marmalade').stars, 55);
  assert.equal(get('21st.dev').stars, null);
});

test('unresolved entries are skipped, guess marker is stripped', () => {
  const out = parseNote(
    '## S\n- [Omma](https://github.com/Omma) - 0 stars -  _(unresolved)_  \n- [dylang/shortid](https://github.com/dylang/shortid) - 5,712 stars - Short id generator. _(guess)_  \n',
    'C',
  );
  assert.equal(out.length, 1);
  assert.equal(out[0].description, 'Short id generator.');
});

test('cleanUrl removes affiliate and tracking tags only', () => {
  assert.equal(cleanUrl('https://blink.new/?via=marc'), 'https://blink.new/');
  assert.equal(cleanUrl('https://app.emergent.sh/via=marckaz'), 'https://app.emergent.sh');
  assert.equal(cleanUrl('https://x.dev/page?utm_source=a&id=3#top'), 'https://x.dev/page?id=3#top');
  assert.equal(cleanUrl('https://21st.dev'), 'https://21st.dev');
  assert.equal(cleanUrl('https://github.com/shadcn-ui/ui'), 'https://github.com/shadcn-ui/ui');
});

test('index note numbers every tool across categories in one table', async () => {
  const { indexNote, missingSummaries } = await import('../scripts/index-note.mjs');
  const data = {
    generatedAt: '2026-12-15',
    categories: ['A', 'B'],
    items: [
      { name: 'beta', url: 'https://b.dev', repo: null, stars: null, description: 'From | note', category: 'B', section: 'S' },
      { name: 'x|y', url: 'https://github.com/o/r', repo: 'o/r', stars: 1200, category: 'A', section: 'T' },
    ],
  };
  const summaries = { 'github.com/o/r': 'Does x.' };
  const md = indexNote(data, summaries);
  assert.match(md, /\| 1 \| x\\\|y ⭐ 1,200 \| Does x\. \| \[o\/r\]\(https:\/\/github\.com\/o\/r\) \| \[\[A\]\] \| T \|/);
  assert.match(md, /\| 2 \| beta \| From \\\| note \| \[b\.dev\]\(https:\/\/b\.dev\) \| \[\[B\]\] \| S \|/);
  assert.match(md, /- \[\[A\]\] \(1\)/);
  assert.deepEqual(missingSummaries(data.items, summaries).map((i) => i.name), ['beta']);
});
