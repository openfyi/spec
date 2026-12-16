// Signing and Trust, Keys: where a receiver may fetch a vendor's key set, and the DNS pin.
//   - The key set comes from vendor.id's own domain (or a subdomain of it), unless it is hosted on the vendor's
//     mirror or hosted feed host. Then it is trusted only through the DNS pin.
//   - When the vendor's _openfyi TXT record lists keys (RFC 7638 SHA-256 thumbprints), only listed keys are used;
//     any other key in the set is rejected. Without a pin, a key set off the vendor's domain is not trusted.
import { jwkThumbprint } from './dns.mjs';

const inDomain = (host, vendorId) => host === vendorId || host.endsWith('.' + vendorId);

/**
 * @param {object} a
 * @param {string} a.vendorId
 * @param {string} a.keysUrl the keys URL from the feed (or pointer)
 * @param {string[]} a.offDomainHosts hosts of the vendor's mirror or hosted feed, where a DNS-pinned key set may live
 * @param {{ok:boolean, keys?:string[]}|null} a.txt the parsed _openfyi TXT record, or null when none was read
 * @param {{keys:object[]}} a.jwks the fetched key set
 * @returns {Promise<{trusted:boolean, pinned:boolean, keys:object[], rejected:string[], reason:string}>}
 */
export async function selectTrustedKeys({ vendorId, keysUrl, offDomainHosts = [], txt = null, jwks }) {
  let host = null; try { host = new URL(keysUrl).hostname; } catch { host = null; }
  const pin = txt && txt.ok && Array.isArray(txt.keys) && txt.keys.length ? txt.keys : null;
  const all = (jwks && jwks.keys) || [];
  const out = (trusted, keys, rejected, reason) => ({ trusted, pinned: !!pin, keys, rejected, reason });
  if (!host) return out(false, [], [], 'keys URL is not a URL');
  if (!inDomain(host, vendorId) && !offDomainHosts.includes(host))
    return out(false, [], [], 'keys are on ' + host + ', neither the vendor domain nor its mirror or hosted feed host');
  if (!pin && !inDomain(host, vendorId))
    return out(false, [], [], 'keys are off the vendor domain and the vendor has no DNS pin: not trusted');
  if (!pin) return out(true, all, [], 'keys from the vendor domain, no DNS pin');
  const keys = [], rejected = [];
  for (const k of all) { let t = null; try { t = await jwkThumbprint(k); } catch { t = null; } (t && pin.includes(t) ? keys : rejected).push(t && pin.includes(t) ? k : (k.kid || '?')); }
  return out(keys.length > 0, keys, rejected, rejected.length ? 'keys not in the DNS pin are rejected: ' + rejected.join(', ') : 'every key matches the DNS pin');
}
