// Turns one Obsidian topic note into tool records. Pure: no file or network access.

const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
const REPO = /^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?(?:[#?].*)?$/i;

const isInstagram = (url) => /^https?:\/\/(?:www\.)?instagram\.com\//i.test(url);

function hostName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function plain(text) {
  return text
    .replace(LINK, '$1')
    .replace(/_\((?:likely|guess|unresolved)\)_/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[-–:,;]\s*/, '')
    .trim();
}

// Drops affiliate and tracking tags so the public page links to the plain tool address.
export function cleanUrl(url) {
  const out = url.replace(/\/via=[^/?#]*/i, '');
  const q = out.indexOf('?');
  if (q === -1) return out;
  const hashAt = out.indexOf('#', q);
  const hash = hashAt === -1 ? '' : out.slice(hashAt);
  const kept = out
    .slice(q + 1, hashAt === -1 ? undefined : hashAt)
    .split('&')
    .filter((pair) => pair && !/^(via|ref|referral|aff|utm_[^=]*)=/i.test(pair));
  return out.slice(0, q) + (kept.length ? `?${kept.join('&')}` : '') + hash;
}

function makeRecord(name, rawUrl, base) {
  const url = cleanUrl(rawUrl);
  const m = url.match(REPO);
  return {
    name: name.trim(),
    url,
    type: m ? 'repo' : 'site',
    repo: m ? `${m[1]}/${m[2]}` : null,
    stars: null,
    description: '',
    ...base,
  };
}

function parseEntry(line, base) {
  const body = line.replace(/^- /, '').trim();
  // The note marks links it could not match to a real page; those are not published.
  if (body.includes('_(unresolved)_')) return [];

  // "- <http://site> - 58,210 plays": the rest is post statistics, not a description.
  const bare = body.match(/^<(https?:\/\/[^>\s]+)>/);
  if (bare) {
    if (isInstagram(bare[1])) return [];
    return [makeRecord(hostName(bare[1]), bare[1], base)];
  }

  const links = [...body.matchAll(LINK)]
    .map((m) => ({ name: m[1], url: m[2], index: m.index, end: m.index + m[0].length }))
    .filter((l) => !isInstagram(l.url));
  if (links.length === 0) return [];

  // "- **Title** - [a](..), [b](..)": one record per link, described by the title.
  const titled = body.match(/^\*\*([^*]+)\*\*/);
  if (titled) {
    return links.map((l) => makeRecord(l.name, l.url, { ...base, description: plain(titled[1]) }));
  }

  // "- [name](url) - 1,234 stars - description"
  const first = links[0];
  if (first.index !== 0) return links.map((l) => makeRecord(l.name, l.url, base));
  let rest = body.slice(first.end);
  let stars = null;
  const s = rest.match(/^\s*-\s*([\d,]+)\s+stars?\b/i);
  if (s) {
    stars = Number(s[1].replace(/,/g, ''));
    rest = rest.slice(s[0].length);
  }
  const description = plain(rest);
  const records = [makeRecord(first.name, first.url, { ...base, description })];
  records[0].stars = stars;
  for (const l of links.slice(1)) records.push(makeRecord(l.name, l.url, { ...base, description }));
  return records;
}

export function parseNote(markdown, category) {
  const records = [];
  let section = '';
  let last = [];
  for (const raw of markdown.split(/\r?\n/)) {
    if (raw.startsWith('## ')) {
      section = raw.slice(3).trim().replace(/\s*\(auto-added\)\s*$/i, '');
      last = [];
    } else if (raw.startsWith('- ')) {
      last = parseEntry(raw, { category, section, found: null, via: null });
      records.push(...last);
    } else if (/^\s+<sub>/.test(raw)) {
      const f = raw.match(/<sub>found (\d{4}-\d{2}-\d{2}) via (.+?)<\/sub>/);
      if (f) for (const r of last) Object.assign(r, { found: f[1], via: f[2].trim() });
    } else if (raw.trim() !== '') {
      last = [];
    }
  }
  return records;
}

export function urlKey(url) {
  return url
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[#?].*$/, '')
    .replace(/\.git$/, '')
    .replace(/\/+$/, '');
}

// First occurrence wins; a later duplicate only fills in what the first one lacks.
export function dedupe(records) {
  const seen = new Map();
  for (const r of records) {
    const key = urlKey(r.url);
    const kept = seen.get(key);
    if (!kept) {
      seen.set(key, { ...r });
      continue;
    }
    if (!kept.description && r.description) kept.description = r.description;
    if (kept.stars == null && r.stars != null) kept.stars = r.stars;
    if (!kept.found && r.found) Object.assign(kept, { found: r.found, via: r.via });
  }
  return [...seen.values()];
}
