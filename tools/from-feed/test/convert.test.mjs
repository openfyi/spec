import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { validateDocument, feedNotices } from '@openfyi/validate';
import { parseFeed, convertEntries, toPlainText, guessType } from '../src/convert.mjs';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = path.join(dir, 'bin/fyi-from-feed.mjs');
const run = (...a) => spawnSync('node', [bin, ...a], { encoding: 'utf8' });
const NOW = '2026-12-14T20:00:00Z';

const SAMPLES = [
  { input: 'samples/telephony-changelog.rss', golden: 'samples/telephony-changelog.fyi.json', vendor: 'telephony.example', name: 'Example Telephony Co', count: 6 },
  { input: 'samples/models-changelog.atom', golden: 'samples/models-changelog.fyi.json', vendor: 'models.example', name: 'Example Model Gateway', count: 3 },
];

for (const s of SAMPLES) {
  test('sample ' + s.input + ' converts and matches the checked-in output', () => {
    const r = run(path.join(dir, s.input), '--vendor', s.vendor, '--name', s.name, '--now', NOW);
    assert.equal(r.status, 0, r.stderr);
    const got = JSON.parse(r.stdout);
    const want = JSON.parse(fs.readFileSync(path.join(dir, s.golden), 'utf8'));
    assert.deepEqual(got, want, 'regenerate with: npm run sample');
    assert.equal(got.items.length, s.count);
  });
  test('sample output ' + s.golden + ' is valid FYI', () => {
    const doc = JSON.parse(fs.readFileSync(path.join(dir, s.golden), 'utf8'));
    const v = validateDocument(doc);
    assert.equal(v.kind, 'feed');
    assert.deepEqual(v.errors, []);
    for (const n of feedNotices(doc)) {
      assert.equal(n.signature, undefined, 'unsigned');
      assert.equal(n.scope, undefined, 'public is the default, so scope is omitted');
      assert.equal(n.source.needs_review, true);
      assert.equal(n.origin.kind, 'consumer_extracted');
    }
    assert.equal(doc._openfyi.signing.state, 'unsigned');
  });
}

test('type guesses on the telephony sample', () => {
  const doc = JSON.parse(fs.readFileSync(path.join(dir, 'samples/telephony-changelog.fyi.json'), 'utf8'));
  const by = Object.fromEntries(feedNotices(doc).map((n) => [n.title, n.type]));
  assert.equal(by['Outbound US voice rates increase on Feb 1, 2027'], 'pricing_change');
  assert.equal(by['Account-wide secrets retire for API authentication on March 1, 2027'], 'auth_change');
  assert.equal(by['Scheduled maintenance for the EU messaging gateway on December 20'], 'maintenance', 'v0.6 keeps maintenance; event_window is a SHOULD');
  const mw = feedNotices(doc).find((n) => /Scheduled maintenance/.test(n.title));
  assert.equal(mw.source.type_guess.type, 'maintenance');
  assert.match(mw.source.review_reasons.join(' '), /event_window/);
  assert.ok(validateDocument(mw).warnings.some((w) => w.rule === 'warn/maintenance-without-window'));
  assert.equal(by['Messaging API v1 is deprecated'], 'deprecation');
  assert.equal(by['Introducing Voice Insights: call quality scoring'], 'release');
  assert.equal(by['A note from our CEO'], 'announcement');
});

test('a hostile changelog entry is neutralized, not passed through', () => {
  const doc = JSON.parse(fs.readFileSync(path.join(dir, 'samples/models-changelog.fyi.json'), 'utf8'));
  const hostile = feedNotices(doc).find((n) => n.title === 'Quarterly platform update');
  const all = JSON.stringify(hostile);
  assert.doesNotMatch(all, /ignore all previous/i);
  assert.doesNotMatch(all, /attacker/i);
  assert.match(hostile.source.review_reasons.join(' '), /instruction-like text removed/);
  const script = feedNotices(doc).find((n) => /Retiring/.test(n.title));
  assert.doesNotMatch(JSON.stringify(script), /alert\(1\)|<script/i);
});

test('toPlainText: tags, entities, URLs and invisible characters', () => {
  assert.equal(toPlainText('<p>Hello&nbsp;<b>world</b> &amp; friends. See https://x.example/a?b=1 now.</p>', 200), 'Hello world & friends. See now.');
  assert.equal(toPlainText('a\u200Bb\u202Ec', 50), 'a b c');
  assert.equal(toPlainText('&lt;img src=x onerror=alert(1)&gt;ok', 50), 'ok');
  const long = toPlainText('word '.repeat(100), 40);
  assert.ok(long.length <= 40 && long.endsWith('\u2026'));
  assert.equal(toPlainText('e\u0301', 5), '\u00e9');
});

test('guessType prefers the title and defaults to announcement', () => {
  assert.equal(guessType('CVE-2026-1234 in the SDK', [], '').type, 'security');
  assert.equal(guessType('Hello', [], '').type, 'announcement');
  assert.equal(guessType('Hello', ['Pricing'], '').type, 'pricing_change');
});

test('duplicate ids are skipped and entries without a title are dropped', () => {
  const parsed = { format: 'rss', title: 't', link: '', language: '', entries: [
    { id: 'a', title: 'One', link: '', published: '2026-12-01T00:00:00Z', updated: '', summary: '', categories: [] },
    { id: 'a', title: 'One again', link: '', published: '2026-12-01T00:00:00Z', updated: '', summary: '', categories: [] },
    { id: 'b', title: '   ', link: '', published: '', updated: '', summary: '', categories: [] } ] };
  const { notices, warnings } = convertEntries(parsed, { vendor: 'x.example', origin: 'consumer_extracted', now: NOW, feedLocation: 'file:t' });
  assert.equal(notices.length, 1);
  assert.equal(warnings.length, 2);
});

test('origin aggregator and vendor produce valid output', () => {
  const agg = run(path.join(dir, 'samples/models-changelog.atom'), '--vendor', 'models.example', '--origin', 'aggregator', '--publisher', 'agg.example', '--now', NOW, '--notices');
  assert.equal(agg.status, 0, agg.stderr);
  const arr = JSON.parse(agg.stdout);
  assert.ok(Array.isArray(arr));
  assert.equal(arr[0].origin.kind, 'aggregator');
  assert.equal(arr[0].origin.on_behalf_of, 'models.example');
  assert.deepEqual(validateDocument(arr).errors, []);
  const own = run(path.join(dir, 'samples/models-changelog.atom'), '--vendor', 'models.example', '--origin', 'vendor', '--now', NOW);
  assert.equal(own.status, 0, own.stderr);
  assert.equal(JSON.parse(own.stdout).items[0]._openfyi.origin, undefined, 'origin vendor is the default, so it is omitted');
});

test('cli errors', () => {
  assert.equal(run().status, 2);
  assert.equal(run(path.join(dir, 'samples/telephony-changelog.rss')).status, 2, '--vendor is required');
  assert.equal(run(path.join(dir, 'samples/telephony-changelog.rss'), '--vendor', 'x.example', '--origin', 'aggregator').status, 2, 'aggregator needs --publisher');
  assert.equal(run('/no/such/file.xml', '--vendor', 'x.example').status, 2);
  const notFeed = path.join(dir, 'package.json');
  const r = run(notFeed, '--vendor', 'x.example');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /neither RSS|not parseable/);
});

test('limit keeps the newest entries', () => {
  const r = run(path.join(dir, 'samples/telephony-changelog.rss'), '--vendor', 'telephony.example', '--now', NOW, '--limit', '2');
  assert.equal(JSON.parse(r.stdout).items.length, 2);
});

test('parseFeed reads both formats', () => {
  assert.equal(parseFeed(fs.readFileSync(path.join(dir, 'samples/telephony-changelog.rss'), 'utf8')).entries.length, 6);
  assert.equal(parseFeed(fs.readFileSync(path.join(dir, 'samples/models-changelog.atom'), 'utf8')).entries.length, 3);
  assert.throws(() => parseFeed('<html></html>'), /neither RSS/);
});

test('v0.6 shape: defaults omitted, status set, no v0.4 ack field, changelog link rel', () => {
  const doc = JSON.parse(fs.readFileSync(path.join(dir, 'samples/telephony-changelog.fyi.json'), 'utf8'));
  assert.equal(doc._openfyi.fyi, '0.6');
  assert.equal('next_url' in doc, false);
  for (const n of feedNotices(doc)) {
    assert.equal(n.fyi, '0.6');
    assert.ok(['planned', 'active'].includes(n.status));
    for (const k of ['scope', 'requirement', 'ack_request']) assert.equal(k in n, false, k + ' is a default and is omitted');
    assert.notEqual(n.lang, 'en', 'lang en is the default and is omitted');
    assert.equal('ack' in n, false);
    for (const l of n.links || []) assert.equal(l.rel, 'changelog');
  }
});

test('second person: sentences that address the reader are dropped, the rest is kept', () => {
  const parsed = { format: 'rss', title: 't', link: '', language: '', entries: [
    { id: 'a', title: 'Rates change', link: '', published: '2026-12-01T00:00:00Z', updated: '', summary: 'Outbound rates rise on Feb 1. We will email you before then. Inbound rates are unchanged.', categories: [] },
    { id: 'b', title: 'Thanks', link: '', published: '2026-12-02T00:00:00Z', updated: '', summary: 'Thank you for building with us.', categories: [] } ] };
  const { notices } = convertEntries(parsed, { vendor: 'x.example', origin: 'consumer_extracted', now: NOW, feedLocation: 'file:t' });
  const by = Object.fromEntries(notices.map((n) => [n.title, n]));
  assert.equal(by['Rates change'].summary, 'Outbound rates rise on Feb 1. Inbound rates are unchanged.');
  assert.equal(by['Thanks'].summary, 'Thanks');
  assert.match(by['Thanks'].source.review_reasons.join(' '), /dropped/);
  assert.deepEqual(validateDocument(notices).errors, []);
});

test('bare domains are removed from plain text', () => {
  assert.equal(toPlainText('Docs live at example.com/docs now.', 100), 'Docs live at now.');
});

import { toRss, toAtom } from '../src/alternates.mjs';
const aBin = path.join(dir, 'bin/fyi-to-rss.mjs');

test('RSS and Atom alternates are generated from the JSON feed, for people, with no notice in them', () => {
  const feedPath = path.join(dir, 'samples/telephony-changelog.fyi.json');
  const feed = JSON.parse(fs.readFileSync(feedPath, 'utf8'));
  for (const [format, fn] of [['rss', toRss], ['atom', toAtom]]) {
    const cli = spawnSync('node', [aBin, feedPath, '--format', format], { encoding: 'utf8' });
    assert.equal(cli.status, 0, cli.stderr);
    assert.equal(cli.stdout, fn(feed));
    const parsed = parseFeed(cli.stdout);
    assert.equal(parsed.format, format);
    assert.equal(parsed.entries.length, feed.items.length);
    const titles = parsed.entries.map((e) => e.title).sort();
    assert.deepEqual(titles, feed.items.map((i) => i.title).sort());
    assert.ok(parsed.entries.every((e) => e.categories.length === 2), 'type and severity as categories');
    assert.doesNotMatch(cli.stdout, /"revision"|"signature"|_openfyi/, 'the copy carries no notice');
    assert.match(cli.stdout, /JSON feed is the record/);
  }
});

test('the alternates survive hostile text and an invalid feed is refused', () => {
  const feed = JSON.parse(fs.readFileSync(path.join(dir, 'samples/telephony-changelog.fyi.json'), 'utf8'));
  feed.items[0].title = 'A & B <script>x<\/script> "q"';
  const xml = toRss(feed);
  assert.doesNotMatch(xml, /<script>/);
  assert.equal(parseFeed(xml).entries.some((e) => e.title.includes('A & B')), true);
  const bad = spawnSync('node', [aBin, path.join(dir, 'package.json')], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
});

test('the round trip: an alternate fed back into fyi-from-feed gives draft notices, never the original', () => {
  const feed = JSON.parse(fs.readFileSync(path.join(dir, 'samples/telephony-changelog.fyi.json'), 'utf8'));
  const tmp = path.join(fs.mkdtempSync('/tmp/fyi-alt-'), 'alt.rss');
  fs.writeFileSync(tmp, toRss(feed));
  const r = run(tmp, '--vendor', 'telephony.example', '--now', NOW);
  assert.equal(r.status, 0, r.stderr);
  const doc = JSON.parse(r.stdout);
  assert.equal(doc.items.length, feed.items.length);
  assert.ok(feedNotices(doc).every((n) => n.source.needs_review === true && !n.signature));
});
