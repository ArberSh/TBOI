// Builds the site, then writes a real HTML file for every route. Without this
// every URL serves the same empty page, which crawlers and AdSense reviewers
// see as blank duplicates of the homepage.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { ROUTES, NOT_FOUND, canonicalUrl } from '../src/routeMeta.js';

const SSR_DIR = 'node_modules/.prerender';

await build({ build: { manifest: true } });
await build({
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.jsx', outDir: SSR_DIR, emptyOutDir: true, copyPublicDir: false },
});

// The pages read saved progress while rendering; give them an empty store with
// the one-time popups marked as seen, so those stay out of the static HTML.
globalThis.localStorage = {
  getItem: (key) => (key.startsWith('isaacArcade') ? 'true' : null),
  setItem() {},
  removeItem() {},
};

const { render } =
  await import(pathToFileURL(path.resolve(SSR_DIR, 'entry-server.js')).href);

const manifest = JSON.parse(await fs.readFile('dist/.vite/manifest.json', 'utf8'));
const template = await fs.readFile('dist/index.html', 'utf8');

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function replaceOnce(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`index.html no longer matches ${pattern}`);
  return html.replace(pattern, () => value);
}

function cssFor(source, seen = new Set()) {
  const chunk = manifest[source];
  if (!chunk) throw new Error(`${source} is not in the build manifest`);
  if (seen.has(source)) return [];
  seen.add(source);
  return [...(chunk.imports ?? []).flatMap(i => cssFor(i, seen)), ...(chunk.css ?? [])];
}

async function page(route, meta) {
  const body = await render(route);
  if (!body.includes('<h1')) throw new Error(`${route} rendered without a heading`);

  const title = escape(meta.title);
  const description = escape(meta.description);
  const url = canonicalUrl(route);
  let html = template;
  html = replaceOnce(html, /<title>.*?<\/title>/s, `<title>${title}</title>`);
  html = replaceOnce(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`);
  html = replaceOnce(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`);
  html = replaceOnce(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${description}" />`);
  for (const [attr, prefix] of [['property', 'og'], ['name', 'twitter']]) {
    html = replaceOnce(html, new RegExp(`<meta ${attr}="${prefix}:title"[^>]*>`), `<meta ${attr}="${prefix}:title" content="${title}" />`);
    html = replaceOnce(html, new RegExp(`<meta ${attr}="${prefix}:description"[^>]*>`), `<meta ${attr}="${prefix}:description" content="${description}" />`);
  }
  const css = [...new Set(cssFor(meta.source))]
    .filter(file => !html.includes(file))
    .map(file => `  <link rel="stylesheet" crossorigin href="/${file}">\n`).join('');
  html = replaceOnce(html, /<\/head>/, `${css}</head>`);
  return replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>`);
}

for (const [route, meta] of Object.entries(ROUTES)) {
  // about.html rather than about/index.html, so /about needs no redirect.
  const file = route === '/' ? 'index.html' : `${route.slice(1)}.html`;
  await fs.writeFile(path.join('dist', file), await page(route, meta));
  console.log(`prerendered ${route}`);
}

let missing = await page('/404', NOT_FOUND);
// No ads and no canonical on an error page.
missing = replaceOnce(missing, /<script[^>]*adsbygoogle[^>]*><\/script>/, '');
missing = replaceOnce(missing, /<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex" />');
await fs.writeFile('dist/404.html', missing);
await fs.rm('dist/.vite', { recursive: true });
console.log('prerendered 404');
