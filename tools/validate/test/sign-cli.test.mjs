import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const cli = path.join(here, '../bin/fyi-validate.mjs');
const priv = path.join(root, 'test-vectors/signing/test-keys.private.jwks.json');
const pub = path.join(root, 'test-vectors/signing/test-keys.jwks.json');
const run = (args, input) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', input });

test('sign: re-signing a published signed example reproduces its signature byte for byte', () => {
  const ex = JSON.parse(fs.readFileSync(path.join(root, 'examples/03-auth-change-account-ack-required.json'), 'utf8'));
  const r = run(['sign', '--key', priv, '--kid', '2026-12', '-'], JSON.stringify(ex));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), ex);
});

test('sign: a signed notice validates and verifies, and angle brackets are kept', () => {
  const n = JSON.parse(fs.readFileSync(path.join(root, 'examples/00-minimal-notice.json'), 'utf8'));
  n.summary = 'Latency is <100 ms for List<String> calls.';
  const r = run(['sign', '--key', priv, '--kid', '2026-12', '-'], JSON.stringify(n));
  assert.equal(r.status, 0, r.stderr);
  const signed = JSON.parse(r.stdout);
  assert.equal(signed.summary, n.summary);
  const f = path.join(fs.mkdtempSync('/tmp/fyi-sign-'), 'signed.json');
  fs.writeFileSync(f, r.stdout);
  const v = run(['--verify', pub, f]);
  assert.equal(v.status, 0, v.stdout + v.stderr);
});

test('sign: refuses an invalid notice, an unknown kid, and a public key', () => {
  const bad = run(['sign', '--key', priv, '--kid', '2026-12', path.join(root, 'examples/invalid/missing-status.json')]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /not valid; not signed/);
  const nokid = run(['sign', '--key', priv, '--kid', 'nope', path.join(root, 'examples/00-minimal-notice.json')]);
  assert.equal(nokid.status, 2);
  const publicOnly = run(['sign', '--key', pub, '--kid', '2026-12', path.join(root, 'examples/00-minimal-notice.json')]);
  assert.equal(publicOnly.status, 2);
  assert.match(publicOnly.stderr, /not a private Ed25519 JWK/);
  const nokey = run(['sign', path.join(root, 'examples/00-minimal-notice.json')]);
  assert.equal(nokey.status, 2);
});

test('sign: errors never print key material', () => {
  const keys = JSON.parse(fs.readFileSync(priv, 'utf8')).keys;
  const r = run(['sign', '--key', priv, '--kid', 'nope', path.join(root, 'examples/00-minimal-notice.json')]);
  for (const k of keys) assert.ok(!r.stderr.includes(k.d) && !r.stdout.includes(k.d));
});

test('plain text: < and > are allowed in title, summary and suggested_consideration; controls and bidi marks are not', async () => {
  const { validateText } = await import('../src/index.mjs');
  const base = JSON.parse(fs.readFileSync(path.join(root, 'examples/00-minimal-notice.json'), 'utf8'));
  for (const field of ['title', 'summary', 'suggested_consideration']) {
    const n = { ...base, [field]: 'Plans from <100 to >500 requests use List<String>.' };
    const r = validateText(JSON.stringify(n), { kind: 'notice' });
    assert.equal(r.valid, true, field + ': ' + JSON.stringify(r.errors));
  }
  for (const bad of ['a\u0007b', 'a\u202Eb', 'a\u200Bb', 'a\uFEFFb']) {
    const r = validateText(JSON.stringify({ ...base, summary: bad }), { kind: 'notice' });
    assert.equal(r.valid, false, JSON.stringify(bad));
  }
});

test('agent_brief was removed: it is an unknown field and is ignored', async () => {
  const { validateText } = await import('../src/index.mjs');
  const base = JSON.parse(fs.readFileSync(path.join(root, 'examples/00-minimal-notice.json'), 'utf8'));
  const r = validateText(JSON.stringify({ ...base, agent_brief: { anything: true } }), { kind: 'notice' });
  assert.equal(r.valid, true, JSON.stringify(r.errors));
});
