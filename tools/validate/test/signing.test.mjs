import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { jcs, signingInput, digest, signNotice, verifyNotice, validateText } from '../src/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const V = path.join(root, 'test-vectors/signing');
const rd = (f) => fs.readFileSync(path.join(V, f), 'utf8');
const rj = (f) => JSON.parse(rd(f));
const jwks = rj('test-keys.jwks.json');
const manifest = rj('manifest.json');

test('jcs: RFC 8785 vectors', () => {
  for (const v of rj('jcs-vectors.json')) assert.equal(jcs(JSON.parse(v.input)), v.canonical, v.name);
});

test('signing input and digest match the published vectors', () => {
  const n = rj('notice-account-auth.json');
  assert.equal(signingInput(n).toString('utf8'), rd('notice-account-auth.signing-input.txt'));
  assert.equal(digest(n) + '\n', rd('notice-account-auth.digest.txt'));
  assert.match(digest(n), /^sha256:[A-Za-z0-9_-]{43}$/);
});

test('the signature member is outside the signed bytes, everything else is inside', () => {
  const n = rj('notice-account-auth.json');
  const bare = { ...n }; delete bare.signature;
  assert.equal(digest(n), digest(bare));
  assert.notEqual(digest({ ...n, unknown_field: 1 }), digest(n), 'unknown fields are signed');
});

test('the protected header is the one the spec prescribes', () => {
  const n = rj('notice-account-auth.json');
  const header = JSON.parse(Buffer.from(n.signature.jws.split('.')[0], 'base64url').toString('utf8'));
  assert.deepEqual(header, rj('notice-account-auth.protected-header.json'));
  assert.equal(n.signature.jws.split('.')[1], '', 'detached payload');
});

for (const [file, meta] of Object.entries(manifest.files)) {
  test('verify: ' + file + ' -> ' + (meta.verifies ? 'verifies' : 'fails'), () => {
    const r = verifyNotice(rj(file), jwks, { field: meta.field || 'signature' });
    assert.equal(r.ok, meta.verifies, r.errors.join('; '));
  });
  test('vector is schema-valid: ' + file, () => {
    const r = validateText(rd(file), { kind: meta.kind || 'notice' });
    assert.equal(r.valid, true, JSON.stringify(r.errors));
  });
}

test('Ed25519 signatures are deterministic: re-signing the vector reproduces it', () => {
  const priv = rj('test-keys.private.jwks.json').keys.find((k) => k.kid === '2026-12');
  const n = rj('notice-account-auth.json');
  assert.equal(signNotice(n, priv, '2026-12').signature.jws, n.signature.jws);
});

test('the private test keys derive the published public keys', () => {
  const priv = rj('test-keys.private.jwks.json').keys;
  for (const k of jwks.keys) assert.equal(priv.find((p) => p.kid === k.kid).x, k.x, k.kid);
  assert.deepEqual(jwks, JSON.parse(fs.readFileSync(path.join(root, 'examples/keys/test-keys.jwks.json'), 'utf8')));
});

test('the v0.6 examples carry real signatures: every signed example verifies against examples/keys', () => {
  const E = path.join(root, 'examples');
  let n = 0;
  for (const f of fs.readdirSync(E).filter((f) => f.endsWith('.json'))) {
    const doc = JSON.parse(fs.readFileSync(path.join(E, f), 'utf8'));
    const items = doc.items ? doc.items.map((i) => i._openfyi) : [doc];
    for (const o of items) {
      for (const field of ['signature', 'receipt']) if (o[field]) { n++; const r = verifyNotice(o, jwks, { field }); assert.equal(r.ok, true, f + ': ' + r.errors.join('; ')); }
    }
  }
  assert.ok(n >= 8, 'expected at least 8 signed objects, found ' + n);
});

test('digests of Example 3 and Example 7 match the values in the spec text', () => {
  const spec = fs.readFileSync(path.join(root, 'spec/fyi-v0.6.md'), 'utf8');
  const d3 = digest(rj('notice-account-auth.json'));
  assert.ok(spec.includes(d3), 'spec quotes ' + d3);
  assert.equal(digest(rj('notice-relay.json')) + '\n', rd('notice-relay.digest.txt'));
});

test('verify: unknown kid, wrong typ and missing signature are rejected', () => {
  const n = rj('notice-account-auth.json');
  assert.equal(verifyNotice({ ...n, signature: { ...n.signature, kid: 'nope' } }, jwks).ok, false);
  const noSig = { ...n }; delete noSig.signature;
  assert.equal(verifyNotice(noSig, jwks).ok, false);
  assert.equal(verifyNotice(n, { keys: [] }).ok, false);
});

test('cli: --digest prints the notice digest', () => {
  const bin = path.join(root, 'tools/validate/bin/fyi-validate.mjs');
  const r = spawnSync('node', [bin, '--digest', path.join(V, 'notice-account-auth.json')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.split(/\s+/)[0], rd('notice-account-auth.digest.txt').trim());
});

test('cli: --verify checks signatures against a key set', () => {
  const bin = path.join(root, 'tools/validate/bin/fyi-validate.mjs');
  const keys = path.join(V, 'test-keys.jwks.json');
  assert.equal(spawnSync('node', [bin, '--verify', keys, path.join(V, 'notice-account-auth.json')], { encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('node', [bin, '--verify', keys, path.join(V, 'notice-account-auth.tampered.json')], { encoding: 'utf8' }).status, 1);
  assert.equal(spawnSync('node', [bin, '--verify', keys, path.join(V, 'ack-response-receipt.json')], { encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('node', [bin, '--verify', keys, path.join(V, 'ack-response-receipt.tampered.json')], { encoding: 'utf8' }).status, 1);
  assert.equal(spawnSync('node', [bin, '--verify', keys, path.join(root, 'examples/08-public-feed.json')], { encoding: 'utf8' }).status, 0);
});

test('cli: --verify reports an unsigned notice as a warning, and --strict fails it', () => {
  const bin = path.join(root, 'tools/validate/bin/fyi-validate.mjs');
  const keys = path.join(V, 'test-keys.jwks.json');
  const f = path.join(root, 'examples/00-minimal-notice.json');
  const r = spawnSync('node', [bin, '--json', '--verify', keys, f], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout);
  assert.ok(JSON.parse(r.stdout)[0].warnings.some((w) => w.rule === 'signature/absent'));
  assert.equal(spawnSync('node', [bin, '--strict', '--verify', keys, f], { encoding: 'utf8' }).status, 1);
});

// A notice signed with any header and key, for headers signNotice never writes.
function forge(header, key) {
  const n = { ...rj('notice-account-auth.json') }; delete n.signature;
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const sig = crypto.sign(null, Buffer.from(h + '.' + signingInput(n).toString('base64url')), key).toString('base64url');
  return { ...n, signature: { alg: header.alg, kid: header.kid, jws: h + '..' + sig } };
}
const okHeader = { alg: 'Ed25519', kid: '2026-12', typ: 'openfyi-notice+jws' };
const testKey = crypto.createPrivateKey({ key: rj('test-keys.private.jwks.json').keys.find((k) => k.kid === '2026-12'), format: 'jwk' });

test('verify: another alg, the old alg name, crit and b64 are rejected even when the signature is good', () => {
  assert.equal(verifyNotice(forge(okHeader, testKey), jwks).ok, true, 'the control verifies');
  for (const extra of [{ alg: 'EdDSA' }, { alg: 'none' }, { crit: ['x-new'], 'x-new': 1 }, { b64: false, crit: ['b64'] }, { b64: true }, { typ: 'JOSE' }]) {
    assert.equal(verifyNotice(forge({ ...okHeader, ...extra }, testKey), jwks).ok, false, JSON.stringify(extra));
  }
});

test('verify: a key that is not Ed25519 is rejected', () => {
  const e = crypto.generateKeyPairSync('ed448');
  const r = verifyNotice(forge({ ...okHeader, kid: 'e4' }, e.privateKey), { keys: [{ ...e.publicKey.export({ format: 'jwk' }), kid: 'e4' }] });
  assert.equal(r.ok, false); assert.match(r.errors.join(), /not an Ed25519 key/);
});

test('verify: a header that is JSON but not an object fails cleanly', () => {
  const n = rj('notice-account-auth.json');
  for (const h of ['null', '1', '"x"']) assert.equal(verifyNotice({ ...n, signature: { ...n.signature, jws: Buffer.from(h).toString('base64url') + '..AA' } }, jwks).ok, false, h);
});

test('jcs: half a surrogate pair is refused, a whole pair is not', () => {
  assert.throws(() => jcs({ a: '\ud800' })); assert.throws(() => jcs({ '\udc00': 1 })); assert.throws(() => jcs(['x\udc00']));
  assert.equal(jcs({ a: '\ud83d\ude00' }), '{"a":"\ud83d\ude00"}');
});

test('verify: text that cannot be canonicalized fails instead of throwing', () => {
  const n = rj('notice-account-auth.json');
  assert.equal(verifyNotice({ ...n, x: '\ud800' }, jwks).ok, false);
});
