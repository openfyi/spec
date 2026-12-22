// Checks that JSON Schema cannot express. Errors make a document invalid; warnings do not (unless --strict).
import { lintText, freeTextFields, hasUrl, PROMO_RE } from './lint.mjs';

const DAY = 86400000;
const t = (s) => (typeof s === 'string' ? Date.parse(s) : NaN);
const err = (path, rule, message) => ({ path, rule, message });
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i;
const isExt = (v) => typeof v === 'string' && v.startsWith('x-');

export function checkText(text, base, { lint = true, english = true } = {}) {
  const errors = []; const warnings = [];
  if (typeof text !== 'string') return { errors, warnings };
  if (text.normalize('NFC') !== text) errors.push(err(base, 'semantic/nfc', 'plain text must be NFC-normalized'));
  if (hasUrl(text)) warnings.push(err(base, 'warn/url-in-text', 'text SHOULD NOT contain URLs (put them in links[]); receivers never fetch them'));
  if (lint) for (const f of lintText(text, { english })) (f.level === 'warn' ? warnings : errors).push(err(base, f.level === 'warn' ? 'warn/' + f.id.slice(5) : f.id, f.message));
  return { errors, warnings };
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
function* dateOnly(o, p) {
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) yield* dateOnly(o[i], p + '/' + i); }
  else if (o && typeof o === 'object') { for (const [k, v] of Object.entries(o)) if (k !== 'upstream') yield* dateOnly(v, p + '/' + k); }
  else if (typeof o === 'string' && DATE_ONLY.test(o)) yield p;
}

// Incubating Matching (incubating/matching.md): what the schema cannot say about a list of uses. Always warnings.
function checkUses(uses, match, p) {
  const out = [];
  if (!Array.isArray(uses)) return out;
  const beside = (u) => u && ['endpoint', 'model', 'webhook_event'].includes(u.kind) && u.condition !== 'absent';
  uses.forEach((u, i) => {
    if (!u || typeof u !== 'object') return;
    if (['parameter', 'response_field'].includes(u.kind) && u.condition === 'absent' && (match === 'any' || !uses.some(beside)))
      out.push(err(p + '/' + i, 'warn/matching-absent', 'absent on a ' + u.kind + ' matches almost every receiver on its own: it MUST have an endpoint, model or webhook_event beside it, with match all'));
    if (u.kind === 'endpoint') for (const name of [u.name].flat()) if (typeof name === 'string' && name.slice(0, -1).includes('*'))
      out.push(err(p + '/' + i + '/name', 'warn/matching-shape', 'only a * at the end of an endpoint has a meaning (every path that starts with what comes before it)'));
  });
  return out;
}

// Incubating Relevance (incubating/relevance.md). shape(relevance) returns schema problems. They are warnings: relevance is
// outside v0.6 conformance, so a malformed one is ignored and the notice stands. Showing one customer's details to others is an error.
const PRIVATE_BASIS = ['account_usage', 'stated_goal', 'inferred'];
function checkRelevance(n, base, shape, lint) {
  const errors = []; const warnings = [];
  const p = base + '/relevance';
  if (shape) for (const e of shape(n.relevance)) warnings.push(err(p + e.path, 'warn/relevance-shape', e.message + ' (relevance is incubating: the notice itself is still valid)'));
  const cases = n.relevance && Array.isArray(n.relevance.use_cases) ? n.relevance.use_cases : [];
  if (lint) for (const [ptr, text] of freeTextFields(n)) if (ptr.startsWith('/relevance/') && PROMO_RE.test(text)) warnings.push(err(base + ptr, 'warn/relevance-promotional', 'relevance is context, not promotion: this reads like an offer, scarcity or hype'));
  for (const k of ['use_cases', 'not_for']) (n.relevance && Array.isArray(n.relevance[k]) ? n.relevance[k] : []).forEach((u, i) => { if (u) warnings.push(...checkUses(u.signals, u.match, p + '/' + k + '/' + i + '/signals')); });
  const ids = new Set();
  cases.forEach((u, i) => {
    if (!u || typeof u !== 'object') return;
    if (PRIVATE_BASIS.includes(u.basis) && !(n.scope && n.scope.visibility === 'account'))
      errors.push(err(p + '/use_cases/' + i + '/basis', 'semantic/relevance-private-basis', 'basis ' + u.basis + ' is about one customer: it MUST appear only in a notice with scope.visibility account'));
    if (typeof u.id === 'string') {
      if (ids.has(u.id)) warnings.push(err(p + '/use_cases/' + i + '/id', 'warn/relevance-duplicate-id', 'use case id ' + u.id + ' is repeated; ids are unique within the notice'));
      ids.add(u.id);
    }
  });
  return { errors, warnings };
}

export function checkNotice(n, { lint = true, base = '', depth = 0, relevanceShape, matchingShape } = {}) {
  const errors = [];
  const warnings = [];
  if (!n || typeof n !== 'object') return { errors, warnings };

  // ordering
  const ew = n.event_window;
  if (ew && t(ew.end) <= t(ew.start)) errors.push(err(base + '/event_window', 'semantic/window-order', 'event_window.end must be after event_window.start'));
  const aw = n.action_window;
  if (aw && aw.opens_at && aw.closes_at && t(aw.closes_at) < t(aw.opens_at)) errors.push(err(base + '/action_window', 'semantic/window-order', 'action_window.closes_at must not precede opens_at'));
  if (t(n.updated_at) < t(n.published_at)) errors.push(err(base + '/updated_at', 'semantic/updated-before-published', 'updated_at must not precede published_at'));

  // plain text: NFC, no URLs, third-person and instruction-like lint
  for (const [ptr, text, english] of freeTextFields(n)) { const r = checkText(text, base + ptr, { lint, english }); errors.push(...r.errors); warnings.push(...r.warnings); }

  // v0.6 SHOULDs reported as warnings
  for (const p of dateOnly(n, base)) warnings.push(err(p, 'warn/date-only', 'a date alone is read as 00:00:00Z on that day; publishers SHOULD give a full timestamp'));
  if (n.type === 'maintenance' && !n.event_window) warnings.push(err(base + '/event_window', 'warn/maintenance-without-window', 'maintenance SHOULD carry event_window'));
  if (typeof n.fyi === 'string' && n.fyi !== '0.6') warnings.push(err(base + '/fyi', 'warn/fyi-version', 'this validator implements 0.6; the notice says ' + n.fyi));

  const actions = Array.isArray(n.suggested_actions) ? n.suggested_actions : [];

  // pause_changes and pause_usage take timestamps, never expressions
  actions.forEach((a, i) => {
    const p = a && a.params;
    if (!p || typeof p !== 'object') return;
    const keys = a.action === 'pause_changes' ? ['from', 'to'] : a.action === 'pause_usage' ? ['until'] : [];
    for (const k of keys) if (k in p && !(typeof p[k] === 'string' && RFC3339.test(p[k])))
      errors.push(err(base + '/suggested_actions/' + i + '/params/' + k, 'semantic/pause-timestamp', a.action + ' params.' + k + ' must be an RFC 3339 timestamp, not an expression'));
  });

  // milestones say when they trigger
  (Array.isArray(n.milestones) ? n.milestones : []).forEach((m, i) => {
    if (m && typeof m === 'object' && m.at === undefined && m.offset === undefined && m.value === undefined)
      errors.push(err(base + '/milestones/' + i, 'semantic/milestone-trigger', 'a milestone needs at, offset or value'));
  });

  // relay: relayed_from must match the embedded upstream, and the upstream must permit relay
  if (n.origin && n.origin.kind === 'relay' && n.upstream && typeof n.upstream === 'object') {
    const rf = n.origin.relayed_from; const u = n.upstream;
    if (rf && (rf.vendor !== (u.vendor && u.vendor.id) || rf.id !== u.id || rf.revision !== u.revision))
      errors.push(err(base + '/origin/relayed_from', 'semantic/relay-mismatch', 'origin.relayed_from (vendor, id, revision) must match the embedded upstream notice'));
    if (!(u.scope && u.scope.relay && u.scope.relay.permitted === true))
      errors.push(err(base + '/upstream/scope/relay', 'semantic/relay-not-permitted', 'a relay needs upstream.scope.relay.permitted to be true'));
  }
  if (n.upstream && typeof n.upstream === 'object') {
    if (!n.upstream.signature) warnings.push(err(base + '/upstream', 'warn/upstream-unsigned', 'the embedded upstream notice carries no signature, so it cannot be verified on its own'));
    if (depth < 3) {
      const r = checkNotice(n.upstream, { lint, base: base + '/upstream', depth: depth + 1, relevanceShape, matchingShape });
      errors.push(...r.errors); warnings.push(...r.warnings.filter((w) => w.rule !== 'warn/unsigned'));
    }
  }

  if (n.relevance !== undefined) { const r = checkRelevance(n, base, relevanceShape, lint); errors.push(...r.errors); warnings.push(...r.warnings); }

  // incubating Matching (incubating/matching.md): affects[].uses, also outside v0.6 conformance, so also warnings
  if (matchingShape && Array.isArray(n.affects)) n.affects.forEach((a, i) => {
    if (!a || a.uses === undefined) return;
    for (const e of matchingShape(a.uses)) warnings.push(err(base + '/affects/' + i + '/uses' + e.path, 'warn/matching-shape', e.message + ' (matching is incubating: the notice itself is still valid)'));
    warnings.push(...checkUses(a.uses, a.match, base + '/affects/' + i + '/uses'));
    if (a.match !== undefined && !['all', 'any'].includes(a.match)) warnings.push(err(base + '/affects/' + i + '/match', 'warn/matching-shape', 'match is all or any'));
  });

  // ---- warnings: SHOULDs and discipline
  if (!n.signature) warnings.push(err(base, 'warn/unsigned', 'notice is unsigned (valid at L0); receivers will label it with a trust warning'));
  if ('ack' in n) warnings.push(err(base + '/ack', 'warn/renamed-field', 'v0.4 called this field ack; v0.5 renamed it ack_request (the unknown field is ignored)'));
  if ((n.type === 'release' || n.type === 'announcement') && ['medium', 'high', 'critical'].includes(n.severity))
    warnings.push(err(base + '/severity', 'warn/severity-discipline', 'release and announcement notices SHOULD be info or low'));
  if (n.requirement && n.requirement.exception === 'security' && n.severity !== 'critical')
    warnings.push(err(base + '/severity', 'warn/security-exception-severity', 'a security-exception notice SHOULD be critical'));
  if (n.type === 'usage_threshold' && n.payload && n.payload.state === 'exhausted' && n.severity !== 'critical')
    warnings.push(err(base + '/severity', 'warn/exhausted-severity', 'an exhausted balance or quota SHOULD be critical'));
  if (n.requirement && n.requirement.level === 'required' && !(n.requirement.exception) && ['removal', 'breaking_change', 'auth_change'].includes(n.type) && n.status === 'planned') {
    const days = (t(n.requirement.consequence_at) - t(n.published_at)) / DAY;
    if (days < 90) warnings.push(err(base + '/requirement/consequence_at', 'warn/short-notice', 'only ' + Math.floor(days) + ' days between published_at and consequence_at; the spec SHOULD is at least 90 days (minor) or 180 days (major)'));
    else if (days < 180) warnings.push(err(base + '/requirement/consequence_at', 'warn/short-notice-major', Math.floor(days) + ' days of notice: fine for a minor change; a major surface SHOULD give at least 180 days'));
  }
  if (n.status === 'planned' && n.revision === 1) {
    if (['pricing_change', 'limit_change', 'terms_change'].includes(n.type) && n.effective_at && (t(n.effective_at) - t(n.published_at)) / DAY < 30)
      warnings.push(err(base + '/effective_at', 'warn/short-notice-30', 'price, limit and terms changes SHOULD be published at least 30 days ahead'));
    if (n.type === 'maintenance' && n.event_window && (t(n.event_window.start) - t(n.published_at)) / DAY < 7)
      warnings.push(err(base + '/event_window/start', 'warn/short-notice-7', 'maintenance SHOULD be published at least 7 days ahead'));
  }
  // extension values carry a fallback so receivers that do not know them still behave
  const fb = [ ['type', n.type, n.base_type, 'base_type'], ['subject.kind', n.subject && n.subject.kind, n.subject && n.subject.base, 'subject.base'],
    ['requirement.consequence', n.requirement && n.requirement.consequence, n.requirement && n.requirement.consequence_base, 'requirement.consequence_base'],
    ['origin.kind', n.origin && n.origin.kind, n.origin && n.origin.base, 'origin.base'] ];
  for (const [what, v, f, name] of fb) if (isExt(v) && !f) warnings.push(err(base, 'warn/extension-fallback', what + ' is an x- value; ' + name + ' SHOULD name the closest registered value'));
  actions.forEach((a, i) => { if (a && isExt(a.action) && !a.base) warnings.push(err(base + '/suggested_actions/' + i, 'warn/extension-fallback', 'x- action SHOULD carry base, the closest registered action')); });
  if (n.scope && n.scope.visibility === 'account' && !n.scope.id_source) warnings.push(err(base + '/scope/id_source', 'warn/id-source', 'scope.id_source SHOULD say which system of record the account id comes from'));
  if (n.scope && n.scope.visibility === 'segment' && !n.scope.segments) warnings.push(err(base + '/scope/segments', 'warn/segment-criteria', 'segment notices SHOULD carry scope.segments criteria'));
  if (!n.subject && n.type !== 'announcement' && n.type !== 'retraction') warnings.push(err(base + '/subject', 'warn/no-subject', 'subject SHOULD name the thing that changed'));
  // Scoped Access: notice ids reveal nothing about the customer (they appear in doorbells and logs)
  if (n.scope && typeof n.id === 'string') {
    const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
    const nid = norm(n.id);
    const ids = [];
    if (typeof n.scope.account === 'string') ids.push(['scope.account', n.scope.account]);
    if (Array.isArray(n.scope.resources)) for (const r of n.scope.resources) if (r && typeof r.id === 'string') ids.push(['a scope.resources id', r.id]);
    for (const [what, v] of ids) {
      const full = norm(v); const core = norm(String(v).replace(/^[A-Za-z]{2,8}[_-]/, ''));
      if ((full.length >= 4 && nid.includes(full)) || (core.length >= 4 && nid.includes(core)))
        warnings.push(err(base + '/id', 'warn/scoped-id', 'the notice id contains ' + what + ' (' + v + '); ids appear in doorbells and logs, so a scoped notice id SHOULD be opaque'));
    }
  }
  // Core rule 7: one notice per change. A heuristic for digest-style text.
  for (const k of ['title', 'summary']) {
    const v = n[k]; if (typeof v !== 'string') continue;
    const bullets = (v.match(/[\u2022\u25AA\u25E6\u2023\u2043]/g) || []).length;
    const numbered = (v.match(/(?:^|\s)\(?([1-9])[.)]\s+\S/g) || []).length;
    const N = '(?<![\\w.-])(?:[2-9]|[1-9][0-9]+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|several|multiple|various|many|a few)';
    const phrase = new RegExp('\\b(?:and|plus) ' + N + ' (?:other|more|further|additional)\\b|\\b' + N + ' (?:changes(?! (?:from|how|its)\\b)|updates|fixes|improvements|new features|announcements|items)\\b|\\b(?:release notes|this (?:release|update|email|newsletter|digest) (?:includes|contains|covers|brings))\\b', 'i');
    if (bullets >= 2 || numbered >= 2 || phrase.test(v))
      warnings.push(err(base + '/' + k, 'warn/bundle', k + ' reads like several changes in one notice; publish one notice per change and link siblings with related rel same_source'));
  }
  // Relays, Aggregators and Observers: an observer reports what it measured, never the vendor's word
  const o = n.origin || {};
  if (o.kind === 'observer') {
    if (n.vendor && o.observed === n.vendor.id) errors.push(err(base + '/origin/observed', 'semantic/observer-self', 'an observer watches another service: origin.observed must not be the observer\'s own vendor.id (a vendor reporting on itself uses origin kind vendor)'));
    if (n.requirement && n.requirement.level && n.requirement.level !== 'none') errors.push(err(base + '/requirement', 'semantic/observer-requirement', 'an observer cannot state what the watched vendor will enforce: requirement.level must be none'));
    if (n.ack_request && n.ack_request.mode && n.ack_request.mode !== 'none') errors.push(err(base + '/ack_request', 'semantic/observer-ack', 'an observer notice cannot ask for an acknowledgement'));
    if (n.upstream || o.on_behalf_of || o.relayed_from) errors.push(err(base + '/origin', 'semantic/observer-republishes', 'an observer publishes its own measurements; passing on a vendor\'s notice is an aggregator or relay'));
    if (!['incident', 'expiration'].includes(n.type)) warnings.push(err(base + '/type', 'warn/observer-type', 'observers report what they measured (incident or expiration); a ' + n.type + ' usually needs the vendor\'s own word'));
  } else if (o.observed !== undefined) warnings.push(err(base + '/origin/observed', 'warn/observed-without-observer', 'origin.observed is for origin kind observer and is ignored otherwise'));
  if (['resolved', 'completed', 'cancelled'].includes(n.status) && !n.expires_at) warnings.push(err(base + '/expires_at', 'warn/terminal-without-expiry', 'a notice in a terminal status SHOULD carry expires_at so receivers can retire it'));
  return { errors, warnings };
}

export function checkAck(a, { lint = true } = {}) {
  return checkText(a && a.note, '/note', { lint });
}

export function checkFeed(feed, opts = {}) {
  const errors = [];
  const warnings = [];
  const info = feed._openfyi || {};
  const vendorId = info.vendor && info.vendor.id;
  const signed = info.signing && info.signing.state === 'signed';
  const wellKnown = '/.well-known/openfyi';
  const inVendorDomain = (h) => !!h && !!vendorId && (h === vendorId || h === 'www.' + vendorId || h.endsWith('.' + vendorId));
  const isPointer = ['primary', 'mirror', 'feed'].some((k) => typeof info[k] === 'string');
  const hostOf = (x) => { try { return new URL(x).hostname; } catch { return null; } };
  const pathOf = (x) => { try { return new URL(x).pathname; } catch { return null; } };
  const norm = (x) => { try { const u = new URL(x); return u.hostname + u.pathname.replace(/\/$/, ''); } catch { return x; } };
  if (typeof feed.feed_url === 'string') {
    let u; try { u = new URL(feed.feed_url); } catch { u = null; }
    const offDomain = u && vendorId && !inVendorDomain(u.hostname);
    if (offDomain && (info.role === 'mirror' || info.role === 'hosted'))
      warnings.push(err('/feed_url', 'note/' + info.role + '-feed', 'feed_url is on ' + u.hostname + ', a ' + info.role + ' feed for ' + vendorId + ', which must name it (pointer at https://' + vendorId + wellKnown + ' or the _openfyi TXT record); receivers check that, the validator cannot'));
    else if (offDomain)
      errors.push(err('/feed_url', 'semantic/feed-url-host', 'feed_url is on ' + u.hostname + ', outside the vendor domain ' + vendorId + ' (a mirror or a hosted feed there sets role: "mirror" or "hosted" and is named by the vendor\'s pointer or DNS record)'));
    else if (u && !info.role && (u.hostname === vendorId || u.hostname === 'www.' + vendorId) && u.pathname !== wellKnown) warnings.push(err('/feed_url', 'warn/feed-url-path', 'the FYI feed is served at ' + wellKnown + ' (feed_url path is ' + u.pathname + ')'));
  }
  if (typeof feed.feed_url === 'string') {
    let u; try { u = new URL(feed.feed_url); } catch { u = null; }
    if (u && (u.search || u.username || u.password)) errors.push(err('/feed_url', 'semantic/feed-url-credentials', 'feed_url has a query string or user info; the feed has one URL and a credential never goes in a URL'));
  }
  if (typeof feed.next_url === 'string') {
    let u, f; try { u = new URL(feed.next_url); f = new URL(feed.feed_url); } catch { u = null; }
    if (u && f && u.hostname !== f.hostname) errors.push(err('/next_url', 'semantic/next-url-host', 'next_url is on ' + u.hostname + ', not on the feed host ' + f.hostname + '; receivers will not follow it'));
    if (u && (u.username || u.password || /(^|[?&])(token|key|api_?key|secret|sig|signature|auth|access_token|password)=/i.test(u.search)))
      errors.push(err('/next_url', 'semantic/next-url-credentials', 'next_url must carry no credential and no user info; each page is authorized again when fetched'));
  }
  // Delivery, Hosting: a pointer document at the vendor's well-known names the primary and/or mirror (case 1) or the feed (case 2)
  if (isPointer) {
    if (Array.isArray(feed.items) && feed.items.length) errors.push(err('/items', 'semantic/pointer-with-items', 'a pointer (primary, mirror or feed in _openfyi) carries no notices: items must be empty, and receivers read the feed it names'));
    if (info.role) errors.push(err('/_openfyi/role', 'semantic/pointer-chain', 'a mirror or hosted feed cannot itself be a pointer: one hop'));
    if (info.feed && (info.primary || info.mirror)) errors.push(err('/_openfyi/feed', 'semantic/pointer-mixed', 'feed (case 2, no primary) cannot appear with primary or mirror (case 1)'));
    for (const k of ['primary', 'mirror', 'feed']) {
      if (typeof info[k] !== 'string') continue;
      let d; try { d = new URL(info[k]); } catch { d = null; }
      const p = '/_openfyi/' + k;
      if (d && (d.search || d.username || d.password)) errors.push(err(p, 'semantic/feed-url-credentials', k + ' has a query string or user info'));
      if (d && vendorId && (d.hostname === vendorId || d.hostname === 'www.' + vendorId) && d.pathname === wellKnown) errors.push(err(p, 'semantic/pointer-to-self', 'the pointer names the vendor\'s own well-known'));
      if (k === 'primary' && d && vendorId && !inVendorDomain(d.hostname)) errors.push(err(p, 'semantic/primary-off-domain', 'primary is on ' + d.hostname + '; the primary is on the vendor\'s own registrable domain ' + vendorId));
    }
    // a primary is never also the mirror: same URL, or the well-known itself when the pointer names only the mirror
    if (info.mirror && vendorId) {
      const same = info.primary ? norm(info.primary) === norm(info.mirror) : hostOf(info.mirror) && (hostOf(info.mirror) === vendorId || hostOf(info.mirror) === 'www.' + vendorId) && pathOf(info.mirror) === wellKnown;
      if (same) errors.push(err('/_openfyi/mirror', 'semantic/primary-is-mirror', 'the primary is also named as the mirror; a mirror is a separate public copy, and receivers send no credential to a primary that is also named as one'));
    }
    if (info.mirror && !info.primary) warnings.push(err('/_openfyi/mirror', 'note/mirror-of-well-known', 'no primary named: the mirror copies the feed at the vendor\'s own well-known, which must then serve the primary itself'));
  }
  if (info.role && info.scoped) warnings.push(err('/_openfyi/scoped', 'warn/role-scoped', 'a mirror or hosted feed is public only and never takes a credential; receivers ignore scoped there'));
  if (typeof info.keys === 'string' && vendorId) {
    let ku; try { ku = new URL(info.keys); } catch { ku = null; }
    if (ku && !inVendorDomain(ku.hostname)) {
      const hosts = [info.role ? hostOf(feed.feed_url) : null, hostOf(info.feed), hostOf(info.mirror)].filter(Boolean);
      if (hosts.includes(ku.hostname)) warnings.push(err('/_openfyi/keys', 'note/keys-off-domain', 'keys is on ' + ku.hostname + '; a receiver accepts a key set off the vendor domain only when the vendor\'s _openfyi DNS TXT record pins keys (keys=) and every key there is pinned'));
      else errors.push(err('/_openfyi/keys', 'semantic/keys-host', 'keys is on ' + ku.hostname + '; keys are fetched from the vendor\'s own domain ' + vendorId + ', or from its mirror or hosted feed host when the vendor\'s DNS TXT record pins them'));
    }
  }
  const seen = new Set();
  let prev = Infinity;
  (Array.isArray(feed.items) ? feed.items : []).forEach((item, i) => {
    const base = '/items/' + i;
    const n = item && item._openfyi;
    if (!n || typeof n !== 'object') return; // the schema reports a missing _openfyi
    const nb = base + '/_openfyi';
    const r = checkNotice(n, { ...opts, base: nb });
    errors.push(...r.errors); warnings.push(...r.warnings.filter((w) => w.rule !== 'warn/unsigned' || signed));
    if (item.id !== n.id)
      errors.push(err(base + '/id', 'semantic/item-id-mismatch', 'item id (' + item.id + ') MUST equal the notice id (' + n.id + ')'));
    // The item copies are for feed readers, but a lazy harness may pass them to a model: lint them as hard as the notice.
    for (const k of ['title', 'content_text']) {
      if (typeof item[k] === 'string') { const tr = checkText(item[k], base + '/' + k, { lint: opts.lint !== false }); errors.push(...tr.errors); warnings.push(...tr.warnings); }
    }
    if (item.content_html !== undefined) warnings.push(err(base + '/content_html', 'warn/feed-content-html', 'receivers ignore content_html and feed readers may render it: keep item text in content_text'));
    for (const [k, from] of [['title', n.title], ['content_text', n.summary], ['date_published', n.published_at], ['date_modified', n.updated_at]]) {
      if (item[k] !== undefined && from !== undefined && item[k] !== from)
        warnings.push(err(base + '/' + k, 'warn/item-differs', 'item ' + k + ' differs from the notice; feed readers show the item, receivers use the notice'));
    }
    if ((!opts.scoped || info.role) && n.scope && n.scope.visibility !== 'public')
      errors.push(err(nb + '/scope/visibility', 'semantic/feed-public-only', 'a feed served without a credential holds only public notices (this one is ' + n.scope.visibility + '); serve it only to authenticated callers, or validate with --scoped'));
    if (vendorId && n.vendor && n.vendor.id !== vendorId)
      errors.push(err(nb + '/vendor/id', 'semantic/feed-vendor-mismatch', 'notice vendor.id (' + n.vendor.id + ') differs from the feed vendor.id (' + vendorId + ')'));
    if (signed && !n.signature)
      errors.push(err(nb + '/signature', 'semantic/feed-unsigned-notice', 'the feed says signing.state is signed, so every notice must carry a signature'));
    if (seen.has(item.id)) errors.push(err(base + '/id', 'semantic/duplicate-notice', 'duplicate item id: one item per notice, holding its latest revision'));
    seen.add(item.id);
    const p = t(n.updated_at || n.published_at);
    if (p > prev) warnings.push(err(base, 'warn/feed-order', 'feed items SHOULD be newest first by updated_at'));
    if (!Number.isNaN(p)) prev = p;
  });
  return { errors, warnings };
}
