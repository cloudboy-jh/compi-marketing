import { cp, mkdir, readFile, rm, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guideFiles } from './generate-docs.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'dist');
// Only public page files go to Pages. Never upload the repository directory:
// it contains local skills, design drafts and other non-public working files.
const files = [
  'index.html',
  'style.css',
  'showcase.js',
  'theme.js',
  ...guideFiles,
  'docs.css',
  'docs.js',
  'assets/eye.png',
  'assets/eye.ico',
  'assets/mark-github.svg',
  'assets/claude.svg',
  'assets/omp.svg',
  'assets/pi.svg',
  'assets/openai.svg',
  'assets/opencode.svg',
  'assets/lobehub-LICENSE.txt',
  'assets/split.webp',
  'assets/alerts.webp',
  'assets/files-browser.webp',
  'assets/day.webp',
  'assets/night.webp',
  'assets/day-motion.webp',
  'assets/night-motion.webp',
  'assets/agent-peeks.webp',
  'assets/sleeper.webp',
  'assets/worktrees.webp',
  'assets/checklist.webp',
  'assets/omp.webp',
  'assets/review.webp',
  'assets/review-detail.webp',
  'assets/heartbeat.webp',
  'assets/reconnect.mp4',
  'assets/neutral.webp',
  'assets/light.webp',
  'assets/carbon.webp',
  'assets/tokyo.webp',
  'assets/compi-social-preview.png',
];
const allowed = new Set(files);
const pages = new Map(await Promise.all(files.filter(file => file.endsWith('.html')).map(async file =>
  [file, await readFile(join(root, file), 'utf8')])));
const ids = new Map([...pages].map(([file, html]) => [file, new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]))]));
function checkLink(file, ref) {
  if (/^(?:https?:|mailto:|data:)/.test(ref)) return;
  const url = new URL(ref, `https://compi.dev/${file}`);
  const target = url.pathname.slice(1) || 'index.html';
  if (!allowed.has(target)) throw new Error(`${file}: unlisted destination ${ref}`);
  if (url.hash && ids.has(target) && !ids.get(target).has(url.hash.slice(1))) throw new Error(`${file}: missing anchor ${ref}`);
}
for (const [file, page] of pages) {
  for (const [, ref] of page.matchAll(/(?:src|href|poster)="([^"]+)"/g)) checkLink(file, ref);
}
for (const entry of JSON.parse(await readFile(join(root, 'guide/search.json'), 'utf8'))) checkLink('guide/search.json', entry.href);
const html = pages.get('index.html');
const css = (await Promise.all(['style.css', 'docs.css'].map(file => readFile(join(root, file), 'utf8')))).join('\n');
const localRefs = [
  ...[...html.matchAll(/srcset="([^"]+)"/g)].map(match => match[1]),
  ...[...html.matchAll(/name="preview" value="([^"]+)"/g)].map(match => `assets/${match[1]}.webp`),
  ...[...css.matchAll(/url\('([^']+)'\)/g)].map(match => match[1]),
];
for (const ref of localRefs) checkLink('index.html', ref);
for (const file of files) {
  const info = await stat(join(root, file));
  if (!info.isFile() || info.size === 0) throw new Error(`Missing/empty asset: ${file}`);
  if (info.size > 25 * 1024 * 1024) throw new Error(`Asset exceeds Pages' per-file limit: ${file}`);
}
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) {
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  await cp(join(root, file), target);
}
console.log(`Built ${files.length} public files into dist/. Local references verified.`);
