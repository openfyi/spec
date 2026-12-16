#!/usr/bin/env node
import fs from 'node:fs';
import { parseFeed, convertEntries, buildFeed, GENERATOR } from '../src/convert.mjs';
import { validateDocument } from '@openfyi/validate';

const USAGE = 'Usage: fyi-from-feed <rss-or-atom-url-or-file> --vendor <domain> [options]\n' +
'\n' +
'Converts a changelog feed into an UNSIGNED, PUBLIC FYI feed of v0.6 draft notices (a JSON Feed 1.1\n' +
'document with each notice in the item key _openfyi; conformance level L0).\n' +
'Every notice is marked source.needs_review: the type is a keyword guess, the severity is a\n' +
'placeholder, and nothing is verified. Do not publish the output as a vendor feed without review.\n' +
'\n' +
'Options:\n' +
'  --vendor <domain>     vendor.id, the vendor domain (required)\n' +
'  --name <text>         vendor display name\n' +
'  --origin <kind>       consumer_extracted (default) | aggregator | vendor\n' +
'                        use "vendor" only when you are the vendor converting your own changelog\n' +
'  --publisher <domain>  required with --origin aggregator\n' +
'  --notices             write a bare array of notices instead of a feed document\n' +
'  --limit <n>           keep only the newest n entries\n' +
'  --now <iso>           timestamp for entries without a date (default: current time)\n' +
'  --out <file>          write here instead of stdout\n' +
'  -h, --help\n';

const argv = process.argv.slice(2);
const o = { origin: 'consumer_extracted', now: null, limit: Infinity };
let source = null, out = null, bare = false;
const need = (i, flag) => { if (argv[i] === undefined) { console.error(flag + ' needs a value'); process.exit(2); } return argv[i]; };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-h' || a === '--help') { process.stdout.write(USAGE); process.exit(0); }
  else if (a === '--vendor') o.vendor = need(++i, a);
  else if (a === '--name') o.name = need(++i, a);
  else if (a === '--origin') o.origin = need(++i, a);
  else if (a === '--publisher') o.publisher = need(++i, a);
  else if (a === '--limit') o.limit = parseInt(need(++i, a), 10);
  else if (a === '--now') o.now = need(++i, a);
  else if (a === '--out') out = need(++i, a);
  else if (a === '--notices') bare = true;
  else if (a.startsWith('-')) { console.error('unknown option: ' + a + '\n\n' + USAGE); process.exit(2); }
  else if (!source) source = a;
  else { console.error('only one input is accepted'); process.exit(2); }
}
if (!source || !o.vendor) { console.error(USAGE); process.exit(2); }
if (!['consumer_extracted', 'aggregator', 'vendor'].includes(o.origin)) { console.error('--origin must be consumer_extracted, aggregator or vendor'); process.exit(2); }
if (o.origin === 'aggregator' && !o.publisher) { console.error('--origin aggregator needs --publisher <domain>'); process.exit(2); }
if (!Number.isInteger(o.limit) && o.limit !== Infinity || o.limit < 1) { console.error('--limit must be a positive integer'); process.exit(2); }
o.now = o.now ? new Date(o.now).toISOString().replace('.000Z', 'Z') : new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

async function readSource(s) {
  if (!/^https?:\/\//i.test(s)) return fs.readFileSync(s, 'utf8');
  const res = await fetch(s, { headers: { 'user-agent': GENERATOR + ' (+https://openfyi.org)', accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' }, signal: AbortSignal.timeout(20000), redirect: 'follow' });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' from ' + s);
  const buf = await res.arrayBuffer();
  if (buf.byteLength > 5 * 1024 * 1024) throw new Error('feed is larger than 5 MB');
  return new TextDecoder().decode(buf);
}

try {
  const xml = await readSource(source);
  o.feedLocation = /^https:\/\//i.test(source) ? source : 'file:' + source.split('/').pop();
  const parsed = parseFeed(xml);
  const { notices, warnings } = convertEntries(parsed, o);
  const kept = notices.slice(0, o.limit);
  const doc = bare ? kept : buildFeed(kept, o);
  const v = validateDocument(doc, bare ? { kind: 'notice' } : { kind: 'feed' });
  if (!v.valid) { console.error('internal error: converted output is not valid FYI:'); for (const e of v.errors) console.error('  ' + e.path + ' ' + e.message); process.exit(1); }
  const json = JSON.stringify(doc, null, 2) + '\n';
  if (out) fs.writeFileSync(out, json); else process.stdout.write(json);
  const counts = {}; for (const n of kept) counts[n.type] = (counts[n.type] || 0) + 1;
  console.error('fyi-from-feed: ' + kept.length + ' notice(s) from ' + parsed.format + ' feed "' + parsed.title + '" -> ' + Object.entries(counts).map(([k, c]) => k + ' x' + c).join(', '));
  for (const w of warnings) console.error('  note: ' + w);
  console.error('  all notices are unsigned, public, origin ' + o.origin + ', and marked source.needs_review: review type, severity and text before use.');
} catch (e) {
  console.error('fyi-from-feed: ' + e.message);
  process.exit(2);
}
