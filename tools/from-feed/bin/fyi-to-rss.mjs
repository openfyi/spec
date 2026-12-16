#!/usr/bin/env node
import fs from 'node:fs';
import { toRss, toAtom } from '../src/alternates.mjs';
import { validateDocument } from '@openfyi/validate';

const USAGE = 'Usage: fyi-to-rss <feed.json> [--format rss|atom] [--out <file>]\n' +
'\n' +
'Makes an RSS 2.0 or Atom 1.0 copy of an FYI feed (a JSON Feed with notices in _openfyi), for people\n' +
'and for feed readers that do not read JSON Feed. The copy has titles, summaries, dates, type and\n' +
'severity categories and links. It has no notice and no signature: the JSON feed is the record,\n' +
'and receivers MUST NOT take notices from the copy.\n' +
'\n' +
'Options:\n  --format <rss|atom>   default rss\n  --out <file>          write here instead of stdout\n  -h, --help\n';
const argv = process.argv.slice(2);
let src = null, format = 'rss', out = null;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-h' || a === '--help') { process.stdout.write(USAGE); process.exit(0); }
  else if (a === '--format') format = argv[++i];
  else if (a === '--out') out = argv[++i];
  else if (a.startsWith('-')) { console.error('unknown option: ' + a + '\n\n' + USAGE); process.exit(2); }
  else if (!src) src = a; else { console.error('only one input is accepted'); process.exit(2); }
}
if (!src || !['rss', 'atom'].includes(format)) { console.error(USAGE); process.exit(2); }
let feed;
try { feed = JSON.parse(fs.readFileSync(src, 'utf8')); } catch (e) { console.error('fyi-to-rss: ' + e.message); process.exit(2); }
const v = validateDocument(feed, { kind: 'feed', scoped: true });
if (!v.valid) { console.error('fyi-to-rss: the input is not a valid FYI feed:'); for (const e of v.errors.slice(0, 5)) console.error('  ' + e.path + ' ' + e.message); process.exit(2); }
const xml = format === 'atom' ? toAtom(feed) : toRss(feed);
if (out) fs.writeFileSync(out, xml); else process.stdout.write(xml);
