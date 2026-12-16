// Delivery profile, Finding the feed: the _openfyi DNS TXT record.
//   Case 1 (the vendor runs a primary): _openfyi.VENDOR-DOMAIN. IN TXT "v=openfyi1; mirror=https://vendor.statushost.example/openfyi; keys=..."
//     primary= (optional) names a primary on the vendor's own domain when it is not the well-known.
//   Case 2 (no primary):              _openfyi.VENDOR-DOMAIN. IN TXT "v=openfyi1; feed=https://vendor.statushost.example/openfyi; keys=..."
//   feed= never appears with primary= or mirror=.
// A TXT record may arrive split into several strings; they are concatenated with nothing between them (RFC 7208 style).
// The record whose text starts with v=openfyi1 is the one; if there is more than one, all are ignored (as DMARC does).
// Tags are name=value pairs separated by semicolons; v comes first; unknown tags are ignored; a repeated tag voids the record.

const THUMB = /^[A-Za-z0-9_-]{43}$/;

/**
 * @param {(string|string[])[]} records every TXT record at _openfyi.VENDOR-DOMAIN, each as one string or its split strings
 * @returns {{ok: true, feed?: string, primary?: string, mirror?: string, keys: string[]} | {ok: false, reason: string}}
 */
export function parseTxtRecords(records) {
  const texts = (records || []).map((r) => (Array.isArray(r) ? r.join('') : String(r))).map((s) => s.trim());
  const ours = texts.filter((s) => /^v\s*=\s*openfyi1\s*(;|$)/.test(s));
  if (ours.length === 0) return { ok: false, reason: 'no v=openfyi1 record' };
  if (ours.length > 1) return { ok: false, reason: 'more than one v=openfyi1 record: all are ignored' };
  const tags = {};
  for (const part of ours[0].split(';').map((x) => x.trim()).filter(Boolean)) {
    const i = part.indexOf('='); if (i < 1) return { ok: false, reason: 'malformed tag: ' + part };
    const k = part.slice(0, i).trim().toLowerCase(); const v = part.slice(i + 1).trim();
    if (k in tags) return { ok: false, reason: 'repeated tag: ' + k };
    tags[k] = v;
  }
  const out = { ok: true, keys: [] };
  if (tags.feed !== undefined) {
    let u; try { u = new URL(tags.feed); } catch { return { ok: false, reason: 'feed is not a URL' }; }
    if (u.protocol !== 'https:' || u.search || u.username || u.password || u.hash) return { ok: false, reason: 'feed must be an https URL with no query, user info or fragment' };
    out.feed = u.href;
  }
  for (const t of ['primary', 'mirror']) {
    if (tags[t] === undefined) continue;
    let u; try { u = new URL(tags[t]); } catch { return { ok: false, reason: t + ' is not a URL' }; }
    if (u.protocol !== 'https:' || u.search || u.username || u.password || u.hash) return { ok: false, reason: t + ' must be an https URL with no query, user info or fragment' };
    out[t] = u.href;
  }
  if (tags.feed !== undefined && (tags.primary !== undefined || tags.mirror !== undefined)) return { ok: false, reason: 'feed (case 2) cannot appear with primary or mirror (case 1)' };
  if (out.primary && out.mirror && out.primary.replace(/\/$/, '') === out.mirror.replace(/\/$/, '')) return { ok: false, reason: 'primary is also named as the mirror' };
  if (tags.keys !== undefined) {
    const ks = tags.keys.split(',').map((x) => x.trim()).filter(Boolean);
    if (!ks.every((k) => THUMB.test(k))) return { ok: false, reason: 'keys must be RFC 7638 SHA-256 thumbprints, base64url' };
    out.keys = ks;
  }
  return out;
}

/** RFC 7638 SHA-256 thumbprint of an Ed25519 (OKP) JWK, base64url. */
export async function jwkThumbprint(jwk) {
  const { createHash } = await import('node:crypto');
  return createHash('sha256').update(JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x })).digest('base64url');
}
