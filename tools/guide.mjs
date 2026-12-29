import assert from 'node:assert/strict';

const art = {
  'get-started': [306, 292], workspaces: [320, 277], agents: [320, 219],
  notifications: [314, 292], remote: [301, 292], troubleshooting: [294, 292],
};
const groups = [
  ['Start here', ['get-started', 'workspaces', 'projects']],
  ['Daily work', ['chat', 'agents', 'files', 'browser', 'notifications']],
  ['Tools', ['appearance', 'monitor', 'remote', 'cli-reference']],
  ['Support', ['updates', 'troubleshooting']],
];
const pathFor = id => id === 'get-started' ? 'docs.html' : `guide/${id}.html`;
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  .replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

// Index the same chapter fragments readers see, including collapsed reference material.
function chapterBody(section, search) {
  const url = `/${pathFor(section.id)}`;
  const ids = new Set();
  function entry(label, html) {
    const id = label.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    assert(id && !ids.has(id), `Ambiguous heading in ${section.id}: ${label}`);
    ids.add(id);
    search.push({ chapter: section.title, label, href: `${url}#${id}`, text: plain(html).toLowerCase() });
    return id;
  }
  const body = section.content.replace(/<details class="cli-entry"><summary><code>(.*?)<\/code>([\s\S]*?)<\/details>/g,
    (all, title, rest) => all.replace('<details ', `<details id="${entry(plain(title), rest)}" `));
  const visible = body.replace(/<details id="[^"]+" class="cli-entry">[\s\S]*?<\/details>/g, '');
  const [intro, ...parts] = visible.split('<h3>');
  search.push({ chapter: section.title, label: section.title, href: url, text: plain(intro).toLowerCase() });
  const anchors = new Map();
  for (const part of parts) {
    const [title, text] = part.split('</h3>');
    anchors.set(title, entry(plain(title), text));
  }
  return body.replace(/<h3>(.*?)<\/h3>/g, (all, title) => {
    const id = anchors.get(title);
    return id ? `<h2 id="${id}">${title}<a class="heading-link" href="#${id}" aria-label="Link to this section">#</a></h2>` : all;
  });
}

export function renderGuide({ sections, index, version, repository, catalogue, escape, manuals }) {
  const byId = new Map(sections.map(section => [section.id, section]));
  const order = groups.flatMap(([, ids]) => ids);
  assert.deepEqual([...order].sort(), [...byId.keys()].sort(), 'Every chapter needs a place in the guide');
  const shared = index.match(/<head>[\s\S]*?<\/head>/)?.[0];
  const header = index.match(/<header class="site-header"[\s\S]*?<\/header>/)?.[0]
    .replace('class="docs-header-link"', 'class="docs-header-link" aria-current="page"');
  assert(shared && header, 'Missing homepage head or navigation');
  const release = `https://github.com/cloudboy-jh/compi/releases/tag/v${version}`;
  const pages = new Map();
  const search = [];
  function neighbor(id, rel, label) {
    return id ? `<a rel="${rel}" href="/${pathFor(id)}"><small>${label}</small>${escape(byId.get(id).title)}</a>` : '';
  }
  for (const [i, id] of order.entries()) {
    const section = byId.get(id);
    const title = escape(section.title);
    const pageTitle = `${title} · Compi documentation ${version}`;
    const description = escape(plain(section.content.match(/<p class="section-lead">(.*?)<\/p>/)[1]));
    const url = `https://compi.dev/${pathFor(id).replace(/\.html$/, '')}`;
    const head = shared.replace(/<title>.*?<\/title>/, `<title>${pageTitle}</title>`)
      .replace(/<link rel="canonical" href="[^"]+">/, `<link rel="canonical" href="${url}">`)
      .replace(/(<meta (?:name|property)="(?:og:|twitter:)?(title|description|url)" content=")[^"]+"/g,
        (_, prefix, key) => `${prefix}${{ title: pageTitle, description, url }[key]}"`)
      .replace('</head>', '<link rel="stylesheet" href="/docs.css?v=3">\n</head>');
    const nav = groups.map(([name, ids]) => `<div><strong>${name}</strong>${ids.map(key =>
      `<a href="/${pathFor(key)}" data-doc-link="${key}"${key === id ? ' aria-current="page"' : ''}>${escape(byId.get(key).title)}</a>`).join('\n')}</div>`).join('\n');
    const image = art[id] ? `<img src="/assets/guide/${id}.webp" width="${art[id][0]}" height="${art[id][1]}" alt="">` : '';
    const body = chapterBody(section, search);
    const html = `<!doctype html>
<html lang="en">
${head}
<body class="docs-page"><a class="skip" href="#docs-main">Skip to documentation</a>
${header}
<div class="docs-shell wrap">
<aside class="docs-sidebar" aria-label="Documentation tools">
  <div class="docs-search js-only" role="search">
    <div class="search-field"><input type="search" id="docs-search" aria-label="Search all chapters" placeholder="Search the guide" aria-keyshortcuts="/" autocomplete="off" aria-controls="search-results"><kbd>/</kbd><button id="clear-search" aria-label="Clear search" hidden>×</button></div>
    <div id="search-status" role="status"></div>
    <nav id="search-results" aria-label="Search results" hidden></nav>
  </div>
  <details class="docs-contents" id="docs-contents" open><summary>Chapters</summary><nav aria-label="Guide chapters">${nav}</nav></details>
</aside>
<main id="docs-main">
  <article id="${id}" class="docs-section">
    <header class="chapter-heading"><div><a href="${release}">Compi ${version}</a> <span>Field guide</span><h1>${title}</h1></div>${image}</header>
    ${body}
  </article>
  <nav class="chapter-turn" aria-label="Adjacent chapters">${neighbor(order[i-1], 'prev', '← Previous')}${neighbor(order[i+1], 'next', 'Next →')}</nav>
  <p class="docs-provenance"><a href="${repository}/docs/user">Release source · ${catalogue.commit.slice(0,7)}</a> · <a href="${repository}/docs/dev/DEVELOPMENT.md">Developer documentation ↗</a></p>
</main>
</div>
<footer><div class="wrap footer-inner"><a class="brand" href="/">Compi</a><div class="footer-links"><a href="/#downloads">Downloads</a><a href="/docs.html">Documentation</a><a href="https://github.com/cloudboy-jh/compi">GitHub</a><a href="${release}">Release ${version}</a></div></div></footer>
<script src="/theme.js" defer></script><script src="/docs.js?v=3" defer></script>
</body></html>\n`;
    pages.set(pathFor(id), html.replace(/(src|href)="(assets\/|style\.css)/g, '$1="/$2'));
  }
  assert.equal(search.filter(item => item.href.startsWith('/guide/cli-reference.html#compi-')).length, catalogue.entries.length);
  pages.set('guide/search.json', JSON.stringify([...search, ...manuals], null, 2) + '\n');
  return { pages, illustrations: Object.keys(art).map(id => `assets/guide/${id}.webp`) };
}
