// What openfyi.org serves: the build in tools/site/build.mjs and the headers in tools/site/worker.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, ORIGIN, PAGES } from '../../site/build.mjs';
import worker, { wantsMarkdown } from '../../site/worker.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fyi-site-'));
const files = build(dir);
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
/** The file a site URL is served from, or undefined. */
const fileFor = (url) => { const p = new URL(url).pathname; return PAGES[p] ? PAGES[p][0] : files.find((f) => '/' + f === p); };

test('every openfyi.org link in the pages, llms.txt, sitemap and spec copies is served', () => {
  for (const f of files.filter((n) => /\.(html|md|txt|xml)$/.test(n) && n !== 'spec/0.6/fyi.md')) {
    const text = read(f).replace(/```[\s\S]*?```/g, '');
    const urls = [...text.matchAll(/\]\((https:\/\/openfyi\.org[^)\s#]*)/g), ...text.matchAll(/<loc>(.*?)<\/loc>/g),
      ...text.matchAll(/^Sitemap: (\S+)/gm), ...text.matchAll(/href="(https:\/\/openfyi\.org[^"#]*)"/g)].map((m) => m[1]);
    for (const u of urls) assert.ok(fileFor(u), f + ' links to ' + u);
    if (!/^spec\//.test(f)) continue;
    for (const [, href] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (!/^(https?:|mailto:|#)/.test(href)) assert.ok(fileFor(new URL(href, ORIGIN + '/' + f)), f + ' links to ' + href);
    }
  }
});

test('the link relation the spec tells vendors to send has a page', () => {
  assert.ok(fs.readFileSync(new URL('../../../spec/core.md', import.meta.url), 'utf8').includes(ORIGIN + '/rel/feed'));
  assert.ok(files.includes('rel/feed.html'));
});

test('markdown copies keep every word of the page', () => {
  const words = (s) => s.replace(/[“”]/g, '').match(/[A-Za-z0-9_]+/g).join('');
  for (const [html, md] of Object.values(PAGES)) {
    const main = read(html).match(/<main[^>]*>([\s\S]*)<\/main>/)[1].replace(/<[^>]+>/g, ' ')
      .replace(/&#\d+;|&(lt|gt|quot|middot|nbsp);/g, ' ').replace(/&amp;/g, '&');
    const lines = read(md).split('\n---\n\n')[1].replace(/\]\([^)\s]*\)/g, ' ').replace(/^\d+\. /gm, '');
    assert.equal(words(lines), words(main), md);
  }
});

// A stand-in for Cloudflare's static assets.
const env = { ASSETS: { fetch: async (req) => {
  const f = fileFor(req.url);
  return f ? new Response(read(f), { status: 200 }) : new Response(read('404.html'), { status: 404, headers: { 'content-type': 'text/html' } });
} } };
const get = (url, init) => worker.fetch(new Request(url, init), env);

test('the worker serves the feed as application/feed+json, as Core asks', async () => {
  const r = await get(ORIGIN + '/.well-known/openfyi');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'application/feed+json');
  assert.equal(r.headers.get('access-control-allow-origin'), '*');
  assert.equal(await r.text(), read('.well-known/openfyi'));
});

test('the worker answers a request for markdown with markdown, and a browser with HTML', async () => {
  const md = await get(ORIGIN + '/', { headers: { accept: 'text/markdown, text/html;q=0.9' } });
  assert.match(md.headers.get('content-type'), /^text\/markdown/);
  assert.equal(await md.text(), read('index.md'));
  const html = await get(ORIGIN + '/', { headers: { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' } });
  assert.equal(await html.text(), read('index.html'));
  assert.equal(html.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.match(html.headers.get('link'), /rel="openfyi https:\/\/openfyi\.org\/rel\/feed"/);
  for (const r of [md, html]) assert.match(r.headers.get('vary'), /Accept/);
  assert.equal(wantsMarkdown('text/html, text/markdown;q=0.5'), false);
  assert.equal(wantsMarkdown('*/*'), false);
  assert.equal(wantsMarkdown(null), false);
});

test('the worker sends www and http to the one address, and answers 404 and 405', async () => {
  for (const u of ['http://openfyi.org/schema/0.6/feed.json?a=1', 'https://www.openfyi.org/schema/0.6/feed.json?a=1']) {
    const r = await get(u);
    assert.equal(r.status, 301);
    assert.equal(r.headers.get('location'), ORIGIN + '/schema/0.6/feed.json?a=1');
  }
  const none = await get(ORIGIN + '/nope');
  assert.equal(none.status, 404);
  assert.equal(none.headers.get('cache-control'), null);
  assert.equal((await get(ORIGIN + '/constructor')).status, 404);
  assert.equal((await get(ORIGIN + '/', { method: 'POST' })).status, 405);
});
