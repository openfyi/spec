// v0.6: feed hosting (primary, mirror, hosted feed) and the DNS record, observers, one notice per change, opaque scoped ids, and the injection set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateText, validateDocument, lintText, parseTxtRecords, jwkThumbprint, verifyNotice, selectTrustedKeys } from '../src/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rj = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const rules = (r) => [...r.errors, ...r.warnings, ...(r.notes || [])].map((e) => e.rule);
const notices = (f) => rj(f).items.map((i) => i._openfyi);

test('case 1 pointer: primary on the vendor\'s own domain, plus a mirror; no notices', () => {
  const p = rj('examples/delivery/pointer.json');
  const r = validateDocument(p);
  assert.equal(r.valid, true, JSON.stringify(r.errors));
  assert.deepEqual(p.items, []);
  assert.equal(new URL(p._openfyi.primary).hostname, 'api.telephony.example');
  assert.match(p._openfyi.mirror, /^https:\/\//);
  assert.equal(p._openfyi.scoped.url, undefined, 'scoped.url is gone');
});

test('case 2 pointer: names the hosted feed', () => {
  const p = rj('examples/delivery/pointer-hosted.json');
  assert.equal(validateDocument(p).valid, true);
  assert.match(p._openfyi.feed, /^https:\/\//);
});

test('primary on the vendor\'s API host: valid, and its credentialed response is a superset', () => {
  const pub = rj('examples/delivery/primary-feed.json');
  assert.equal(validateDocument(pub).valid, true);
  assert.equal(new URL(pub.feed_url).hostname, 'api.telephony.example');
  const sup = rj('examples/delivery/primary-feed-credentialed.json');
  assert.equal(validateDocument(sup, { scoped: true }).valid, true);
  assert.equal(validateDocument(sup).valid, false, 'without a credential the superset would be a leak');
  const ids = new Set(sup.items.map((i) => i.id));
  for (const it of pub.items) assert.ok(ids.has(it.id), 'public notices are in the superset: ' + it.id);
  assert.ok(sup.items.some((i) => i._openfyi.scope && i._openfyi.scope.visibility === 'segment'), 'a cohort notice');
});

test('mirror and hosted feed: another host is a note only when role says so; both are public only', () => {
  for (const [f, note] of [['examples/delivery/mirror-feed.json', 'note/mirror-feed'], ['examples/delivery/dns-only-hosted-feed.json', 'note/hosted-feed']]) {
    const d = rj(f);
    const r = validateDocument(d);
    assert.equal(r.valid, true, JSON.stringify(r.errors));
    assert.ok(rules(r).includes(note));
    const nd = structuredClone(d); delete nd._openfyi.role;
    assert.ok(validateDocument(nd).errors.some((e) => e.rule === 'semantic/feed-url-host'));
    const sc = structuredClone(d);
    const seg = rj('examples/01-pricing-change-segment.json'); seg.vendor = d._openfyi.vendor;
    sc.items.push({ id: seg.id, content_text: seg.summary, _openfyi: seg });
    assert.ok(validateDocument(sc, { scoped: true }).errors.some((e) => e.rule === 'semantic/feed-public-only'), f + ' public only');
    const ptr = structuredClone(d); ptr._openfyi.feed = 'https://elsewhere.example/openfyi'; ptr.items = [];
    assert.ok(validateDocument(ptr).errors.some((e) => e.rule === 'semantic/pointer-chain'));
  }
});

test('mirror: every notice on the mirror is in the primary, same id and revision', () => {
  const prim = new Map(notices('examples/delivery/primary-feed.json').map((n) => [n.id, n.revision]));
  for (const n of notices('examples/delivery/mirror-feed.json')) assert.equal(prim.get(n.id), n.revision, n.id);
});

test('pointer rules: primary off the vendor domain, mixed cases, pointer to itself', () => {
  const p = rj('examples/delivery/pointer.json');
  const off = structuredClone(p); off._openfyi.primary = 'https://telephony.statushost.example/openfyi';
  assert.ok(validateDocument(off).errors.some((e) => e.rule === 'semantic/primary-off-domain'));
  const mixed = structuredClone(p); mixed._openfyi.feed = 'https://other.example/openfyi';
  assert.ok(validateDocument(mixed).errors.some((e) => e.rule === 'semantic/pointer-mixed'));
  const self = structuredClone(p); self._openfyi.primary = 'https://telephony.example/.well-known/openfyi';
  assert.ok(validateDocument(self).errors.some((e) => e.rule === 'semantic/pointer-to-self'));
});

test('mirror and hosted feed: notices are signed with the vendor\'s key', () => {
  const jwks = rj('examples/keys/test-keys.jwks.json');
  for (const f of ['examples/delivery/mirror-feed.json', 'examples/delivery/dns-only-hosted-feed.json', 'examples/delivery/primary-feed.json'])
    for (const n of notices(f)) if (n.signature) assert.equal(verifyNotice(n, jwks).ok, true, f);
});

test('DNS TXT: one v=openfyi1 record, split strings joined, unknown tags ignored; case 1 mirror, case 2 feed', async () => {
  const txt = fs.readFileSync(path.join(root, 'examples/delivery/dns-txt.txt'), 'utf8').split('\n').find((l) => l.startsWith('_openfyi.'));
  const value = txt.slice(txt.indexOf('"') + 1, txt.lastIndexOf('"'));
  const r = parseTxtRecords([value, 'google-site-verification=abc']);
  assert.equal(r.ok, true);
  assert.equal(r.mirror, 'https://telephony.statushost.example/openfyi');
  const k = rj('examples/keys/test-keys.jwks.json').keys.find((x) => x.kid === '2026-12');
  assert.deepEqual(r.keys, [await jwkThumbprint(k)]);
  const txt2 = fs.readFileSync(path.join(root, 'examples/delivery/dns-txt-hosted.txt'), 'utf8').split('\n').find((l) => l.startsWith('_openfyi.'));
  assert.equal(parseTxtRecords([txt2.slice(txt2.indexOf('"') + 1, txt2.lastIndexOf('"'))]).feed, 'https://telephony.statushost.example/openfyi');
  assert.equal(parseTxtRecords([['v=openfyi1; feed=https://a.example/', 'openfyi; x-new=1']]).feed, 'https://a.example/openfyi');
  assert.equal(parseTxtRecords(['v=openfyi1; primary=https://api.a.example/openfyi; mirror=https://m.example/o']).primary, 'https://api.a.example/openfyi');
  assert.equal(parseTxtRecords(['v=openfyi1; feed=https://a.example/o; mirror=https://m.example/o']).ok, false, 'feed is case 2, mirror is case 1');
  assert.equal(parseTxtRecords([value, value]).ok, false, 'two records: ignore both');
  assert.equal(parseTxtRecords(['feed=https://a.example/f; v=openfyi1']).ok, false, 'v must come first');
  assert.equal(parseTxtRecords(['v=openfyi1; feed=http://a.example/f']).ok, false, 'https only');
  assert.equal(parseTxtRecords(['v=openfyi1; feed=https://a.example/f?token=1']).ok, false, 'no query');
  assert.equal(parseTxtRecords(['v=openfyi1; feed=https://a.example/f; feed=https://b.example/f']).ok, false, 'repeated tag');
  assert.equal(parseTxtRecords(['v=openfyi1; keys=short']).ok, false);
  assert.equal(parseTxtRecords([]).ok, false);
});

test('observer: its own vendor.id, the watched service in origin.observed, no vendor powers', () => {
  const o = rj('examples/10-observer-incident.json');
  assert.equal(validateDocument(o).valid, true);
  assert.equal(o.origin.kind, 'observer'); assert.notEqual(o.origin.observed, o.vendor.id);
  for (const [k, v, rule] of [['ack_request', { mode: 'requested' }, 'semantic/observer-ack'], ['upstream', rj('examples/00-minimal-notice.json'), 'semantic/observer-republishes']]) {
    const x = structuredClone(o); delete x.signature; x[k] = v;
    assert.ok(rules(validateDocument(x)).includes(rule), rule);
  }
  const t = structuredClone(o); delete t.signature; t.type = 'deprecation';
  assert.ok(rules(validateDocument(t)).includes('warn/observer-type'));
});

test('one notice per change: bundle-like text warns, single changes do not', () => {
  const n = rj('examples/00-minimal-notice.json');
  const w = (title, summary) => rules(validateDocument({ ...n, title, summary: summary || n.summary })).includes('warn/bundle');
  assert.ok(w('December update: 9 changes'));
  assert.ok(w('Platform update', 'SIP failover in two regions, webhook retries, and 7 other changes.'));
  assert.ok(w('Platform update', '1. SIP failover 2. Webhook retries'));
  assert.ok(w('Platform update', 'This release includes faster webhooks.'));
  assert.ok(!w('Prices for 3 SKUs change on February 1'));
  assert.ok(!w('Two API keys on the account still use the account secret'));
  assert.ok(!w('Version 2.1 of the SDK drops Node 16'));
});

test('no published example trips warn/bundle, warn/scoped-id or an observer rule', () => {
  const walk = (d) => fs.readdirSync(d).flatMap((n) => { const p = path.join(d, n); return fs.statSync(p).isDirectory() ? (['invalid', 'warnings', 'keys'].includes(n) ? [] : walk(p)) : n.endsWith('.json') ? [p] : []; });
  for (const f of walk(path.join(root, 'examples'))) {
    const r = validateText(fs.readFileSync(f, 'utf8'), { scoped: f.includes('credentialed') });
    for (const bad of ['warn/bundle', 'warn/scoped-id', 'warn/observer-type']) assert.ok(!rules(r).includes(bad), f + ' ' + bad);
  }
});

test('scoped ids: an id carrying the account or a resource id warns', () => {
  const n = rj('examples/06-prepaid-balance-exhausted.json'); delete n.signature;
  assert.ok(!rules(validateDocument(n)).includes('warn/scoped-id'));
  assert.ok(rules(validateDocument({ ...n, id: 'balance-acct_4KD1-prepaid' })).includes('warn/scoped-id'));
  assert.ok(rules(validateDocument({ ...n, id: 'balance-4kd1' })).includes('warn/scoped-id'), 'the account without its prefix');
});

test('injection set: ordinary product words pass, instruction-like text fails', () => {
  const c = rj('test-vectors/injection/cases.json');
  for (const s of c.ordinary) assert.deepEqual(lintText(s).filter((f) => f.level === 'error'), [], s);
  for (const s of c.hostile) assert.ok(lintText(s).some((f) => f.level === 'error'), s);
});

test('misdirected: served_unauthenticated is a reason', () => {
  const m = rj('examples/misdirected-report.json');
  assert.equal(validateDocument({ ...m, reason: 'served_unauthenticated', received_via: 'feed' }).valid, true);
});

test('the spec shows the pointers and the observer notice as the example files', () => {
  const blocks = (f) => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/\x60\x60\x60json\n([\s\S]*?)\n\x60\x60\x60/g)].map((m) => { try { return JSON.stringify(JSON.parse(m[1])); } catch { return null; } });
  const b = blocks('spec/profiles/delivery.md');
  assert.ok(b.includes(JSON.stringify(rj('examples/delivery/pointer.json'))), 'pointer');
  assert.ok(b.includes(JSON.stringify(rj('examples/delivery/pointer-hosted.json'))), 'hosted pointer');
  const o = rj('examples/10-observer-incident.json'); delete o.signature;
  assert.ok(blocks('incubating/relays-and-aggregators.md').includes(JSON.stringify(o)), 'observer');
  const d = fs.readFileSync(path.join(root, 'spec/profiles/delivery.md'), 'utf8');
  for (const f of ['dns-txt.txt', 'dns-txt-hosted.txt']) {
    const txt = fs.readFileSync(path.join(root, 'examples/delivery/' + f), 'utf8').split('\n').find((l) => l.startsWith('_openfyi.'));
    assert.ok(d.includes(txt), f);
  }
});

test('keys: on the vendor domain, or on the mirror or hosted host (a note); scoped on a mirror is ignored', () => {
  const d = rj('examples/delivery/mirror-feed.json');
  const k = structuredClone(d); k._openfyi.keys = 'https://telephony.statushost.example/keys';
  assert.ok(validateDocument(k).notes.some((e) => e.rule === 'note/keys-off-domain'), 'keys on the mirror host: a note, trusted only through the DNS pin');
  k._openfyi.keys = 'https://elsewhere.example/keys';
  assert.ok(validateDocument(k).errors.some((e) => e.rule === 'semantic/keys-host'));
  const sc = structuredClone(d); sc._openfyi.scoped = { auth: ['api_key'] };
  assert.ok(validateDocument(sc).warnings.some((e) => e.rule === 'warn/role-scoped'));
  const v = rj('examples/08-public-feed.json'); v.feed_url = 'https://api.' + v._openfyi.vendor.id + '/openfyi'; delete v.next_url;
  assert.equal(validateDocument(v).valid, true, 'a primary on the vendor\'s own subdomain');
  assert.deepEqual(validateDocument(v).warnings.filter((w) => w.rule === 'warn/feed-url-path'), []);
});

test('DNS-only vendor: keys on the hosted host are trusted only through the TXT pin', async () => {
  const d = rj('examples/delivery/dns-only-hosted-feed.json');
  const r = validateDocument(d);
  assert.equal(r.valid, true, JSON.stringify(r.errors));
  assert.ok(rules(r).includes('note/keys-off-domain'));
  const jwks = rj('examples/keys/test-keys.jwks.json');
  const k12 = jwks.keys.find((x) => x.kid === '2026-12');
  const pin = { ok: true, keys: [await jwkThumbprint(k12)] };
  const base = { vendorId: 'telephony.example', keysUrl: d._openfyi.keys, offDomainHosts: ['telephony.statushost.example'], jwks };
  const a = await selectTrustedKeys({ ...base, txt: pin });
  assert.equal(a.trusted, true); assert.deepEqual(a.keys.map((k) => k.kid), ['2026-12']); assert.ok(a.rejected.length > 0);
  for (const it of d.items) assert.equal(verifyNotice(it._openfyi, { keys: a.keys }).ok, true);
  const b = await selectTrustedKeys({ ...base, txt: null });
  assert.equal(b.trusted, false, 'no pin: keys off the vendor domain are not trusted');
  const other = jwks.keys.find((x) => x.kid === '2026-11');
  const c = await selectTrustedKeys({ ...base, txt: { ok: true, keys: [await jwkThumbprint(other)] } });
  assert.ok(c.rejected.includes('2026-12'), 'the signing key is not pinned');
  assert.equal(verifyNotice(d.items[0]._openfyi, { keys: c.keys }).ok, false);
  const e = await selectTrustedKeys({ ...base, keysUrl: 'https://elsewhere.example/keys', txt: pin });
  assert.equal(e.trusted, false, 'a third host is never trusted');
  const f = await selectTrustedKeys({ vendorId: 'telephony.example', keysUrl: 'https://telephony.example/.well-known/openfyi-keys', txt: pin, jwks });
  assert.deepEqual(f.keys.map((k) => k.kid), ['2026-12'], 'with a pin, unpinned keys are rejected even on the vendor domain');
  const x = structuredClone(d); x._openfyi.keys = 'https://elsewhere.example/keys';
  assert.ok(validateDocument(x).errors.some((q) => q.rule === 'semantic/keys-host'));
});

test('a primary is never also named as the mirror (pointer and DNS)', () => {
  const p = rj('examples/delivery/pointer.json');
  const same = structuredClone(p); same._openfyi.mirror = same._openfyi.primary;
  assert.ok(validateDocument(same).errors.some((e) => e.rule === 'semantic/primary-is-mirror'));
  const slash = structuredClone(p); slash._openfyi.mirror = slash._openfyi.primary + '/';
  assert.ok(validateDocument(slash).errors.some((e) => e.rule === 'semantic/primary-is-mirror'));
  assert.ok(!rules(validateDocument(p)).includes('semantic/primary-is-mirror'));
  assert.equal(parseTxtRecords(['v=openfyi1; primary=https://api.a.example/o; mirror=https://api.a.example/o']).ok, false);
  assert.equal(parseTxtRecords(['v=openfyi1; primary=https://api.a.example/o; mirror=https://m.example/o']).ok, true);
});

test('a feed off the vendor domain must declare role mirror or hosted; that declaration says no credential', () => {
  const d = rj('examples/delivery/dns-only-hosted-feed.json');
  const nd = structuredClone(d); delete nd._openfyi.role;
  assert.ok(validateDocument(nd).errors.some((e) => e.rule === 'semantic/feed-url-host'));
  assert.equal(validateDocument(d).valid, true);
  const sc = structuredClone(d); sc._openfyi.scoped = { auth: ['api_key'] };
  assert.ok(validateDocument(sc).warnings.some((e) => e.rule === 'warn/role-scoped'));
});
