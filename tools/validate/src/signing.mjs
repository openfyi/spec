// Notice signing input, digest and detached-JWS verification, as in the spec's "Integrity" section.
//   signing input = JCS (RFC 8785) of the notice with the top-level signature member removed, as UTF-8
//   digest        = "sha256:" + unpadded base64url SHA-256 of the signing input
//   signature     = detached, unencoded JWS (RFC 7797), EdDSA; compact form  header..signature
import crypto from 'node:crypto';

const b64u = (buf) => Buffer.from(buf).toString('base64url');

/** RFC 8785 canonical JSON. JSON.stringify already matches the number and string rules for the values FYI uses. */
export function jcs(v) {
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('JCS cannot represent a non-finite number');
    return JSON.stringify(v);
  }
  if (Array.isArray(v)) return '[' + v.map(jcs).join(',') + ']';
  // RFC 8785 sorts member names by UTF-16 code units, which is the default JS string order
  return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + jcs(v[k])).join(',') + '}';
}

/**
 * The bytes that are signed: JCS of the object without its top-level signature member.
 * Notices sign in `signature`; an ack response signs its receipt in `receipt` (Ack and Proof profile).
 */
export function signingInput(obj, field = 'signature') {
  const rest = { ...obj }; delete rest[field];
  return Buffer.from(jcs(rest), 'utf8');
}

export function digest(notice) {
  return 'sha256:' + crypto.createHash('sha256').update(signingInput(notice)).digest('base64url');
}

/** The protected header the spec prescribes. */
export function protectedHeader(kid) {
  return { alg: 'EdDSA', kid, typ: 'openfyi-notice+jws', b64: false, crit: ['b64'] };
}

function jwsBytes(headerB64, payload) {
  return Buffer.concat([Buffer.from(headerB64, 'ascii'), Buffer.from('.', 'ascii'), payload]);
}

/** Sign with a private Ed25519 JWK ({kty:'OKP', crv:'Ed25519', d, x}). Returns a copy of the notice with signature set. */
export function signNotice(notice, privateJwk, kid, { field = 'signature' } = {}) {
  const input = signingInput(notice, field);
  const header = b64u(JSON.stringify(protectedHeader(kid)));
  const key = crypto.createPrivateKey({ key: privateJwk, format: 'jwk' });
  const sig = crypto.sign(null, jwsBytes(header, input), key);
  return { ...notice, [field]: { alg: 'EdDSA', kid, jws: header + '..' + b64u(sig) } };
}

/**
 * Verify a notice's detached JWS against a JWK Set ({keys:[{kid, kty, crv, x, ...}]}).
 * Also verifies an embedded upstream notice on its own. Returns {ok, errors[]}.
 */
export function verifyNotice(notice, jwks, { depth = 0, maxDepth = 3, label = '', field = 'signature' } = {}) {
  const errors = [];
  const fail = (m) => errors.push((label || 'notice') + ': ' + m);
  const s = notice && notice[field];
  if (!s || typeof s.jws !== 'string') { fail('no signature'); return { ok: false, errors }; }
  const parts = s.jws.split('.');
  if (parts.length !== 3 || parts[1] !== '') { fail('jws is not a compact detached JWS (header..signature)'); return { ok: false, errors }; }
  let header;
  try { header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')); } catch { fail('protected header is not base64url JSON'); return { ok: false, errors }; }
  if (header.alg !== 'EdDSA') fail('protected header alg must be EdDSA');
  if (header.b64 !== false || !Array.isArray(header.crit) || !header.crit.includes('b64')) fail('protected header must carry b64 false and crit [b64]');
  if (header.typ !== 'openfyi-notice+jws') fail('protected header typ must be openfyi-notice+jws');
  if (header.kid !== s.kid) fail('signature.kid does not match the protected header kid');
  if (s.alg !== header.alg) fail('signature.alg does not match the protected header alg');
  const jwk = (jwks && jwks.keys || []).find((k) => k.kid === header.kid);
  if (!jwk) fail('no key with kid ' + header.kid + ' in the key set');
  if (jwk && errors.length === 0) {
    try {
      const key = crypto.createPublicKey({ key: { kty: jwk.kty, crv: jwk.crv, x: jwk.x }, format: 'jwk' });
      const ok = crypto.verify(null, jwsBytes(parts[0], signingInput(notice, field)), key, Buffer.from(parts[2], 'base64url'));
      if (!ok) fail('signature does not verify');
    } catch (e) { fail('key or signature unusable: ' + e.message); }
  }
  if (field === 'signature' && notice.upstream) {
    if (depth + 1 > maxDepth) fail('upstream nesting deeper than ' + maxDepth);
    else {
      // The upstream vendor's own key set would be fetched from its domain; here the caller passes one set per vendor id or one shared set.
      const set = jwks && jwks.byVendor ? jwks.byVendor[notice.upstream.vendor && notice.upstream.vendor.id] : jwks;
      const r = verifyNotice(notice.upstream, set, { depth: depth + 1, maxDepth, label: (label || 'notice') + ' > upstream' });
      errors.push(...r.errors);
    }
  }
  return { ok: errors.length === 0, errors };
}
