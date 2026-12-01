// Loads data.json and handles search, filters and sorting in the browser.
(() => {
  const HUES = ['#2447f9', '#e4572e', '#0f9d76', '#7b3fe4', '#d6336c', '#0a8fb5', '#b7791f', '#3d5a80', '#5a8f29', '#8d6e63'];
  const NEW_DAYS = 7;
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  const state = { q: '', cat: '', type: 'all', sort: 'stars' };
  let data = { items: [], categories: [], generatedAt: '' };
  let maxLog = 1;

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    state.q = p.get('q') || '';
    state.cat = data.categories.includes(p.get('cat')) ? p.get('cat') : '';
    state.type = ['all', 'repo', 'site', 'new'].includes(p.get('show')) ? p.get('show') : 'all';
    state.sort = ['stars', 'new', 'name'].includes(p.get('sort')) ? p.get('sort') : 'stars';
  }

  function writeHash() {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.cat) p.set('cat', state.cat);
    if (state.type !== 'all') p.set('show', state.type);
    if (state.sort !== 'stars') p.set('sort', state.sort);
    const next = p.toString();
    history.replaceState(null, '', next ? `#${next}` : location.pathname + location.search);
  }

  function isNew(item) {
    if (!item.found || !data.generatedAt) return false;
    const days = (Date.parse(data.generatedAt) - Date.parse(item.found)) / 86400000;
    return days >= 0 && days <= NEW_DAYS;
  }

  function matches(item, ignoreCategory) {
    if (!ignoreCategory && state.cat && item.category !== state.cat) return false;
    if (state.type === 'repo' && item.type !== 'repo') return false;
    if (state.type === 'site' && item.type !== 'site') return false;
    if (state.type === 'new' && !isNew(item)) return false;
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    return words.every((w) => item._text.includes(w));
  }

  const sorters = {
    stars: (a, b) => (b.stars ?? -1) - (a.stars ?? -1) || a.name.localeCompare(b.name),
    new: (a, b) => (b.found || '').localeCompare(a.found || '') || b._order - a._order,
    name: (a, b) => a._sortName.localeCompare(b._sortName),
  };

  function row(item) {
    const li = el('li', 'tool');
    li.style.setProperty('--hue', HUES[data.categories.indexOf(item.category) % HUES.length]);
    li.append(el('span', 'spine'));

    const main = el('div');
    const h2 = el('h2');
    const a = el('a');
    a.href = item.url;
    a.rel = 'noopener';
    if (item.repo && item.name.toLowerCase() === item.repo.toLowerCase()) {
      const [owner, name] = item.repo.split('/');
      a.append(el('span', 'owner', `${owner}/`), name);
    } else {
      a.textContent = item.name;
    }
    h2.append(a);
    main.append(h2);
    main.append(el('p', item.description ? 'desc' : 'desc none', item.description || 'No description in the notes yet.'));

    const meta = el('p', 'meta');
    meta.append(el('span', null, item.section ? `${item.category}, ${item.section}` : item.category));
    if (item.found) meta.append(el('span', isNew(item) ? 'fresh' : null, `Added ${item.found}`));
    if (item.archived) meta.append(el('span', null, 'Archived on GitHub'));
    main.append(meta);
    li.append(main);

    const stars = el('div', 'stars');
    if (item.stars != null) {
      stars.append(el('span', 'num', item.stars.toLocaleString('en-US')));
      const bar = el('span', 'bar');
      const fill = el('i');
      fill.style.setProperty('--w', `${Math.max(2, (Math.log10(item.stars + 1) / maxLog) * 100).toFixed(1)}%`);
      bar.append(fill);
      stars.append(bar);
    } else {
      stars.append(el('span', 'kind', item.type === 'repo' ? 'GitHub repo' : 'Website'));
    }
    li.append(stars);
    return li;
  }

  function renderCategories() {
    const list = $('categories');
    list.replaceChildren();
    const pool = data.items.filter((i) => matches(i, true));
    const add = (label, value, count, hue) => {
      const li = el('li');
      const b = el('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.cat === value));
      if (hue) b.style.setProperty('--hue', hue);
      b.append(el('span', 'spine'), el('span', null, label), el('span', 'n', String(count)));
      b.addEventListener('click', () => update({ cat: value }));
      li.append(b);
      list.append(li);
    };
    add('All categories', '', pool.length, null);
    data.categories.forEach((c, i) => add(c, c, pool.filter((p) => p.category === c).length, HUES[i % HUES.length]));
  }

  function render() {
    const shown = data.items.filter((i) => matches(i, false)).sort(sorters[state.sort]);
    $('tools').replaceChildren(...shown.map(row));
    $('empty').hidden = shown.length > 0;
    $('count').textContent =
      shown.length === data.items.length
        ? `${shown.length} tools`
        : `${shown.length} of ${data.items.length} tools`;
    document.querySelectorAll('.group button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === state.type)));
    if ($('q').value !== state.q) $('q').value = state.q;
    $('sort').value = state.sort;
    renderCategories();
  }

  function update(patch) {
    Object.assign(state, patch);
    writeHash();
    render();
  }

  async function start() {
    try {
      const res = await fetch('data.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(String(res.status));
      data = await res.json();
    } catch {
      $('count').textContent = 'The tool list could not be loaded. Reload the page to try again.';
      return;
    }
    data.items.forEach((item, i) => {
      item._order = i;
      item._sortName = (item.repo && item.name.toLowerCase() === item.repo.toLowerCase() ? item.repo.split('/')[1] : item.name).toLowerCase();
      item._text = [item.name, item.description, item.repo, item.category, item.section].filter(Boolean).join(' ').toLowerCase();
    });
    maxLog = Math.log10(Math.max(...data.items.map((i) => i.stars || 0)) + 1) || 1;
    const repos = data.items.filter((i) => i.type === 'repo').length;
    $('lede').textContent = `${data.items.length} repos, websites and tools collected for building websites and working with Claude Code. ${repos} are on GitHub, with live star counts.`;
    $('q').placeholder = `Search ${data.items.length} tools`;
    const built = $('built');
    built.append(`Rebuilt from Adir's notes on ${data.generatedAt}. Star counts come from GitHub. `);
    const src = el('a', null, 'Source on GitHub');
    src.href = 'https://github.com/AdirBuskila/tool-library';
    built.append(src);

    readHash();
    render();

    $('q').addEventListener('input', (e) => update({ q: e.target.value.trim() ? e.target.value : '' }));
    $('sort').addEventListener('change', (e) => update({ sort: e.target.value }));
    document.querySelectorAll('.group button').forEach((b) => b.addEventListener('click', () => update({ type: b.dataset.type })));
    $('reset').addEventListener('click', () => update({ q: '', cat: '', type: 'all' }));
    window.addEventListener('hashchange', () => { readHash(); render(); });
  }

  start();
})();
