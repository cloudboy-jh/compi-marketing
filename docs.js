(() => {
  'use strict';
  const input = document.getElementById('docs-search');
  const clear = document.getElementById('clear-search');
  const status = document.getElementById('search-status');
  const results = document.getElementById('search-results');
  const contents = document.getElementById('docs-contents');
  const mobile = matchMedia('(max-width: 900px)');
  const syncContents = () => { contents.open = !mobile.matches; };
  mobile.addEventListener('change', syncContents);
  syncContents();

  function followFragment() {
    const id = location.hash.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (target instanceof HTMLDetailsElement) {
      const group = target.closest('.cli-group');
      if (group) group.open = true;
      target.open = true;
      target.scrollIntoView();
    } else if (!target && document.getElementById('get-started')) {
      // Preserve bookmarks from the original single-page guide.
      const chapter = [...contents.querySelectorAll('a')].find(link => link.dataset.docLink === id);
      if (chapter) location.replace(chapter.href);
    }
  }
  addEventListener('hashchange', followFragment);

  let pending;
  async function loadIndex() {
    const response = await fetch('/guide/search.json');
    if (!response.ok) throw new Error(`Search index: ${response.status}`);
    return response.json();
  }
  async function search() {
    const query = input.value.trim().toLowerCase();
    results.replaceChildren();
    clear.hidden = results.hidden = !query;
    contents.hidden = !!query;
    status.textContent = query ? 'Searching…' : '';
    if (!query) return;
    let index;
    try {
      pending ??= loadIndex();
      index = await pending;
    } catch {
      pending = null;
      status.textContent = input.value.trim() ? 'Search unavailable. Browse the chapters below.' : '';
      contents.hidden = false;
      return;
    }
    if (query !== input.value.trim().toLowerCase()) return;
    const words = query.split(/\s+/);
    const matches = [];
    for (const item of index) {
      const title = item.label.toLowerCase();
      if (!words.every(word => title.includes(word) || item.text.includes(word))) continue;
      const rank = item.href.startsWith('https:') ? 5 : title === query ? 0 : title.includes(query) ? 1 : words.every(word => title.includes(word)) ? 2 : item.text.includes(query) ? 3 : 4;
      matches.push({ item, rank });
    }
    matches.sort((a, b) => a.rank - b.rank);
    status.textContent = matches.length ? `${matches.length} result${matches.length === 1 ? '' : 's'}` : 'No results. Try a feature or command.';
    const links = matches.map(({ item }) => {
      const link = document.createElement('a');
      link.href = item.href;
      link.textContent = item.href.startsWith('https:') ? `${item.label} ↗` : item.label;
      if (item.chapter !== item.label) {
        const chapter = document.createElement('small');
        chapter.textContent = item.chapter;
        link.prepend(chapter);
      }
      return link;
    });
    results.replaceChildren(...links);
    results.scrollTop = 0;
  }
  function reset() {
    input.value = '';
    search();
  }
  input.addEventListener('input', search);
  clear.addEventListener('click', () => { reset(); input.focus(); });
  results.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const url = new URL(link.href);
    if (url.pathname.replace(/\.html$/, '') !== location.pathname.replace(/\.html$/, '')) return;
    event.preventDefault();
    reset();
    if (url.hash === location.hash) {
      document.getElementById(url.hash.slice(1) || 'docs-main')?.scrollIntoView();
      followFragment();
    } else location.hash = url.hash;
  });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '/' && !event.target.matches('input, textarea, select, [contenteditable]')) {
      event.preventDefault();
      input.focus();
    } else if (event.key === 'Escape' && input.closest('.docs-search').contains(event.target)) {
      if (input.value) { reset(); input.focus(); }
      else input.blur();
    } else if (event.target === input && results.firstElementChild) {
      if (event.key === 'Enter') results.firstElementChild.click();
      if (event.key === 'ArrowDown') { event.preventDefault(); results.firstElementChild.focus(); }
    }
  });

  document.querySelectorAll('#docs-main pre').forEach(pre => {
    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';
    pre.before(wrapper);
    wrapper.append(pre);
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'code-copy';
    copy.textContent = 'Copy';
    copy.setAttribute('aria-label', 'Copy code block');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent.replace(/\n$/, ''));
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Select to copy';
      }
    });
    wrapper.prepend(copy);
  });
  document.documentElement.classList.add('enhanced');
  followFragment();
  if (input.value) search();
})();
