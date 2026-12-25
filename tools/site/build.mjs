#!/usr/bin/env node
// Builds everything openfyi.org serves into tools/site/dist: the pages and files in site/, the schemas and the
// registry at their URLs, and the spec as markdown under /spec/0.6/.
//
//   node tools/site/build.mjs            write tools/site/dist
//   node tools/site/build.mjs DIR        write DIR instead (the tests do this)
//
// No dependencies. An unknown file in site/ stops the build, so nothing is published by accident.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, VERSION, GH, DOCS, INCUBATING, relink } from '../build-spec.mjs';

export const ORIGIN = 'https://openfyi.org';
// HTML pages, and the markdown copy made from each. worker.mjs answers Accept: text/markdown from the same list.
export const PAGES = { '/': ['index.html', 'index.md'], '/rel/feed': ['rel/feed.html', 'rel/feed.md'] };
const FILES = ['index.html', 'rel/feed.html', '404.html', 'style.css', 'favicon.svg', 'robots.txt', 'llms.txt', '.well-known/openfyi'];
const NOT_SERVED = ['README.md', 'CNAME', '.nojekyll'];

const SPEC = 'spec/' + VERSION + '/';
const SOURCES = [...DOCS, ...INCUBATING].map(([rel]) => rel).filter((rel) => /^(spec|incubating)\//.test(rel));
const WHOLE = 'spec/fyi-v' + VERSION + '.md';

/** Where a repository file is served on the site, or null when it is only on GitHub. */
export function served(repoPath) {
  if (repoPath === WHOLE) return SPEC + 'fyi.md';
  if (SOURCES.includes(repoPath)) return SPEC + repoPath.replace(/^spec\//, '');
  const m = repoPath.match(/^schema\/([\w-]+)\.schema\.json$/);
  if (m) return 'schema/' + VERSION + '/' + m[1] + '.json';
  if (/^registry\/[\w-]+\.json$/.test(repoPath)) return 'registry/v1/' + path.posix.basename(repoPath);
  return null;
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', middot: '·', nbsp: ' ' };
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&(\w+);/g, (all, n) => {
  if (!(n in ENT)) throw new Error('unknown entity ' + all);
  return ENT[n];
});

/** The <main> of one of our own pages as markdown. It knows the tags these pages use and refuses any other. */
export function toMarkdown(html, pageUrl) {
  const main = html.match(/<main[^>]*>([\s\S]*)<\/main>/)[1].replace(/<!--[\s\S]*?-->/g, '');
  const title = decode(html.match(/<title>(.*?)<\/title>/)[1]);
  let out = ''; let pre = false; const lists = []; const links = []; const divs = [];
  const block = () => { if (!lists.length) out = out.replace(/\s*$/, '') + '\n\n'; };
  const item = (mark, first) => { out = out.trimEnd() + (first ? '\n\n' : '\n') + mark; };
  for (const tok of main.match(/<[^>]+>|[^<]+/g)) {
    if (tok[0] !== '<') { out += pre ? decode(tok) : decode(tok).replace(/\s+/g, ' ').replace(/^ /, /\s$/.test(out) ? '' : ' '); continue; }
    const [, close, tag] = tok.match(/^<(\/?)(\w+)/);
    const href = (tok.match(/href="([^"]*)"/) || [])[1];
    if (tag === 'pre') { block(); if (close) { out = out.trimEnd() + '\n```\n\n'; pre = false; } else { out += '```\n'; pre = true; } }
    else if (pre) continue;
    else if (/^h[1-3]$/.test(tag)) { block(); if (!close) out += '#'.repeat(Number(tag[1])) + ' '; }
    else if (tag === 'div') {
      block();
      if (close) divs.pop(); else divs.push({ cards: /class="(pgrid|linkgrid)"/.test(tok), n: 0 });
    } else if (tag === 'p' || tag === 'section') block();
    else if (tag === 'ul' || tag === 'ol') {
      if (close) { lists.pop(); block(); } else { block(); lists.push({ i: 0, ol: tag === 'ol', n: Number((tok.match(/start="(\d+)"/) || [0, 1])[1]) }); }
    } else if (tag === 'li') { if (!close) { const l = lists.at(-1); item(l.ol ? l.n + l.i + '. ' : '- ', l.i === 0); l.i++; } }
    else if (tag === 'a') { if (close) out = out.trimEnd() + '](' + links.pop() + ')'; else { links.push(target(href, pageUrl)); const d = divs.at(-1); if (d && d.cards) item('- ', d.n++ === 0); out += '['; } }
    else if (tag === 'b' || tag === 'strong') out += '**';
    else if (tag === 'code') out += '`';
    else if (tag === 'small') out += close ? '' : ': ';
    else if (tag === 'i') out += close ? ')' : '(';
    else if (tag === 'span') { if (!close && /\*\*$/.test(out)) out += ' '; }
    else if (tag !== 'br') throw new Error(pageUrl + ': no markdown for <' + tag + '>');
  }
  const body = out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return '---\ntitle: ' + JSON.stringify(title) + '\nurl: ' + pageUrl + '\n---\n\n' + body + '\n';
}

// In the markdown copies, a link to a spec file on GitHub goes to the copy on this site when there is one.
function target(href, pageUrl) {
  if (href.startsWith(GH)) {
    const [p, hash] = href.slice(GH.length).split('#');
    const s = served(p);
    if (s) return ORIGIN + '/' + s + (hash ? '#' + hash : '');
  }
  return href.startsWith('#') ? pageUrl + href : new URL(href, pageUrl).href;
}

const walk = (dir, base = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.name === '.DS_Store' ? [] : e.isDirectory() ? walk(path.join(dir, e.name), base + e.name + '/') : [base + e.name]);

export function build(dir) {
  const site = path.join(ROOT, 'site');
  const unknown = walk(site).filter((f) => !FILES.includes(f) && !NOT_SERVED.includes(f));
  if (unknown.length) throw new Error('site/ has files this build does not know: ' + unknown.join(', ') + '. Add each to FILES or NOT_SERVED.');
  fs.rmSync(dir, { recursive: true, force: true });
  const put = (rel, text) => { const to = path.join(dir, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, text); };
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

  for (const f of FILES) put(f, fs.readFileSync(path.join(site, f)));
  for (const [url, [html, md]] of Object.entries(PAGES)) put(md, toMarkdown(read('site/' + html), ORIGIN + url));
  for (const d of ['schema', 'registry']) for (const n of fs.readdirSync(path.join(ROOT, d))) { const to = served(d + '/' + n); if (to) put(to, read(d + '/' + n)); }
  for (const rel of [WHOLE, ...SOURCES]) put(served(rel), relink(read(rel), rel, served(rel), served));

  const urls = [...Object.keys(PAGES), ...[WHOLE, ...SOURCES].map((r) => '/' + served(r))];
  put('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map((u) => '  <url><loc>' + ORIGIN + u + '</loc></url>\n').join('') + '</urlset>\n');
  return walk(dir).sort();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dir = path.resolve(process.argv[2] || path.join(ROOT, 'tools/site/dist'));
  process.stdout.write(build(dir).length + ' files in ' + dir + '\n');
}
