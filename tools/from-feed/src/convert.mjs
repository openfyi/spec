import crypto from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';
import { buildFeed as buildFyiFeed } from '@openfyi/validate';
import { lintText, URL_RE } from '@openfyi/validate/lint';

export const GENERATOR = 'fyi-from-feed/0.2.0';

// ---------------------------------------------------------------- parsing
const parser = new XMLParser({
  ignoreAttributes: false, attributeNamePrefix: '@_', textNodeName: '#text',
  processEntities: true, htmlEntities: true, trimValues: true,
  // entries and categories can repeat; keep them as arrays
  isArray: (name) => ['item', 'entry', 'category', 'link'].includes(name),
});

const text = (v) => {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(text).join(' ');
  if (typeof v === 'object') return text(v['#text']);
  return '';
};

function atomLink(links) {
  const arr = Array.isArray(links) ? links : links ? [links] : [];
  const alt = arr.find((l) => l && (l['@_rel'] === 'alternate' || !l['@_rel'])) || arr[0];
  return alt && alt['@_href'] ? String(alt['@_href']) : '';
}

/** Parse RSS 2.0 or Atom 1.0 text into a plain object. Throws on anything else. */
export function parseFeed(xml) {
  let doc;
  try { doc = parser.parse(xml); } catch (e) { throw new Error('not parseable as XML: ' + e.message); }
  if (doc.rss && doc.rss.channel) {
    const ch = doc.rss.channel;
    return {
      format: 'rss', title: text(ch.title), link: text(ch.link && ch.link[0] && (ch.link[0]['@_href'] ? '' : ch.link[0])) || text(ch.link), language: text(ch.language),
      entries: (ch.item || []).map((it) => ({
        id: text(it.guid) || text(it.link), title: text(it.title), link: text(it.link),
        published: text(it.pubDate) || text(it['dc:date']), updated: '',
        summary: text(it['content:encoded']) || text(it.description),
        categories: (it.category || []).map(text).filter(Boolean),
      })),
    };
  }
  if (doc.feed) {
    const f = doc.feed;
    return {
      format: 'atom', title: text(f.title), link: atomLink(f.link), language: f['@_xml:lang'] || '',
      entries: (f.entry || []).map((e) => ({
        id: text(e.id) || atomLink(e.link), title: text(e.title), link: atomLink(e.link),
        published: text(e.published), updated: text(e.updated),
        summary: text(e.content) || text(e.summary),
        categories: (e.category || []).map((c) => (c && c['@_term']) || text(c)).filter(Boolean),
      })),
    };
  }
  throw new Error('neither RSS 2.0 (<rss><channel>) nor Atom 1.0 (<feed>) found');
}

// ---------------------------------------------------------------- text cleaning
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '-', ndash: '-', hellip: '...', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const cp = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return String.fromCodePoint(cp); } catch { return ' '; } }
  return NAMED[e.toLowerCase()] ?? ' ';
});

/** Reduce arbitrary feed HTML or text to the plain_text rules in the spec. */
export function toPlainText(input, max) {
  let s = String(input || '');
  s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ');        // drop script and style bodies entirely
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<[^>]*>/g, ' ');                                // strip tags
  s = decode(s);
  s = s.replace(/<[^>]*>/g, ' ');                                // entity-encoded tags that survive one decode
  s = s.replace(/(?:https?:\/\/|www\.)\S+/gi, ' ');             // no URLs in plain text; links live in links[]
  s = s.replace(new RegExp(URL_RE.source, 'gi'), ' ');            // nor bare domains such as example.com/path
  s = s.replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, ' '); // control, zero-width, bidi
  s = s.replace(/[<>]/g, ' ');
  s = s.normalize('NFC').replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
  if (s.length > max) { s = s.slice(0, max - 1); const cut = s.lastIndexOf(' '); s = (cut > max * 0.6 ? s.slice(0, cut) : s).replace(/[\s.,;:]+$/, '') + '\u2026'; }
  return s;
}

// ---------------------------------------------------------------- type guess
// Order matters: the first rule that matches wins. Keywords only; this is a hint for a reviewer.
const GUESSES = [
  ['security', /\b(security|vulnerabilit\w*|CVE-\d{4}-\d+|exploit\w*|advisory|compromise[d]?|leaked)\b/i],
  ['incident', /\b(incident|outage|degraded|disruption|elevated error)\b/i],
  ['maintenance', /\b(scheduled maintenance|maintenance window|planned maintenance|downtime|maintenance)\b/i],
  ['end_of_support', /\b(end[- ]of[- ](support|life)|EOL|no longer (be )?supported)\b/i],
  ['auth_change', /\b(authenticat\w*|authoriz\w*|oauth|api[- ]keys?|account[- ]wide secrets?|credentials?|scoped keys?|mTLS|TLS 1\.[0-3])\b/i],
  ['removal', /\b(sunset\w*|retir(e|es|ed|ing|ement)|remov(e|es|ed|al|ing)|discontinu\w*|shut(ting)? down|decommission\w*)\b/i],
  ['deprecation', /\bdeprecat\w*/i],
  ['breaking_change', /\b(breaking change\w*|backward[- ]incompatible|migration required)\b/i],
  ['pricing_change', /\b(pric(e|es|ing)|rates?|billing|per[- ]minute|per[- ]token|cost|fees?|plan changes?)\b/i],
  ['limit_change', /\b(rate limits?|quotas?|usage caps?|limits? (increase|decrease|change)\w*)\b/i],
  ['terms_change', /\b(terms of (service|use)|privacy policy|data processing|DPA|sub-?processors?)\b/i],
  ['expiration', /\b(expir(e|es|ed|ing|ation)|renewal)\b/i],
  ['release', /\b(introducing|now available|generally available|released?|launch(es|ed|ing)?|new (model|feature|version|region|sdk)|is available|v?\d+\.\d+(\.\d+)?)\b/i],
];
export function guessType(title, categories, body) {
  const hay = [title, ...(categories || [])].join(' | ');
  for (const [type, re] of GUESSES) { const m = hay.match(re); if (m) return { type, basis: 'title or category matched "' + m[0] + '"' }; }
  for (const [type, re] of GUESSES) { const m = String(body || '').slice(0, 400).match(re); if (m) return { type, basis: 'body matched "' + m[0] + '"' }; }
  return { type: 'announcement', basis: 'no keyword matched (default)' };
}

// Placeholder severities. Never above medium so a wrong guess cannot cry wolf; a reviewer sets the real one.
const SEVERITY = { security: 'medium', incident: 'medium', maintenance: 'low', end_of_support: 'low', removal: 'medium', deprecation: 'low', breaking_change: 'medium', auth_change: 'medium', pricing_change: 'medium', limit_change: 'low', terms_change: 'low', expiration: 'medium', release: 'info', announcement: 'info' };

// Placeholder status: announced changes are planned, everything else active. A reviewer sets the real one.
const STATUS = { removal: 'planned', deprecation: 'planned', end_of_support: 'planned', breaking_change: 'planned', auth_change: 'planned', pricing_change: 'planned', limit_change: 'planned', terms_change: 'planned', expiration: 'planned' };

// ---------------------------------------------------------------- notices
function toIso(s) { const d = new Date(s); return s && !Number.isNaN(d.getTime()) ? d.toISOString().replace('.000Z', 'Z') : null; }
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '');

export function convertEntries(parsed, o) {
  const seen = new Set();
  const notices = [];
  const warnings = [];
  for (const [i, e] of parsed.entries.entries()) {
    const key = e.id || e.link || e.title;
    if (seen.has(key)) { warnings.push('entry ' + (i + 1) + ': duplicate id, skipped'); continue; }
    seen.add(key);
    const reasons = ['type guessed from keywords', 'severity and status are placeholders', 'scope assumed public', 'unsigned', 'text reduced to plain text'];
    let title = toPlainText(e.title, 120);
    let summary = toPlainText(e.summary, 1000) || title;
    if (!title) { warnings.push('entry ' + (i + 1) + ': no usable title, skipped'); continue; }
    // the same instruction-like lint the validator applies: if it fires, do not pass the text through
    // Second person ("you", "your") is only a style rule: drop the sentences that address the reader and keep the rest.
    // Anything else the lint flags is treated as possible injection and withheld whole.
    const second = (t) => lintText(t).some((f) => f.id === 'lint/second-person');
    const other = (t) => lintText(t).filter((f) => f.id !== 'lint/second-person');
    if (second(summary) && !other(summary).length) {
      const kept = (summary.match(/[^.!?]+[.!?]*\s*/g) || [summary]).filter((s) => !second(s)).join('').trim();
      reasons.push('sentences addressed to the reader (you, your) were dropped');
      summary = kept || title;
    }
    if (second(title) && !other(title).length) { reasons.push('title addressed the reader (you, your) and was withheld'); title = 'Changelog entry ' + (i + 1) + ' (title withheld)'; }
    const flags = [...new Set([...other(title), ...other(summary), ...(second(summary) ? ['lint/second-person'] : [])].map((f) => f.id))];
    if (flags.length) {
      reasons.push('instruction-like text removed (' + flags.join(', ') + ')');
      if (lintText(title).length) title = 'Changelog entry ' + (i + 1) + ' (title withheld)';
      summary = 'The source entry contained text that looked like instructions and was withheld. Read the original entry.';
    }
    const publishedIso = toIso(e.published) || toIso(e.updated);
    if (!publishedIso) reasons.push('entry has no date; the conversion time was used');
    const published = publishedIso || o.now;
    const updated = toIso(e.updated) || published;
    let g = guessType(title, e.categories, summary);
    // v0.6: maintenance SHOULD carry event_window, which a changelog entry cannot supply reliably. Keep the type; the reviewer adds the window.
    const guessedType = g.type;
    if (g.type === 'maintenance') reasons.push('maintenance without event_window: add the window (a v0.6 SHOULD; validators warn until it is there)');
    const lang = (o.lang || parsed.language || 'en').slice(0, 35);
    const upd = updated < published ? published : updated;
    const origin = originFor(o, parsed);
    const entryLink = e.link && /^https:\/\//i.test(e.link) ? e.link : null;
    const n = {
      fyi: '0.6',
      id: published.slice(0, 10) + '-' + (slug(title) || 'entry') + '-' + crypto.createHash('sha1').update(String(key)).digest('hex').slice(0, 6),
      revision: 1,
      vendor: { id: o.vendor, ...(o.name ? { name: o.name } : {}) },
      ...(origin.kind !== 'vendor' ? { origin } : {}),
      type: g.type,
      severity: SEVERITY[g.type] || 'info',
      status: STATUS[g.type] || 'active',
      title, summary,
      ...(/^en(-|$)/i.test(lang) && lang.length <= 2 ? {} : { lang }),
      ...(g.type === 'release' ? { effective_at: published } : {}),
      suggested_actions: [{ action: 'review' }],
      published_at: published, ...(upd !== published ? { updated_at: upd } : {}),
      ...(entryLink ? { links: [{ rel: 'changelog', href: entryLink }] } : {}),
      source: {
        system: 'other', generator: GENERATOR, needs_review: true, review_reasons: reasons,
        type_guess: { type: guessedType, basis: g.basis },
        origin_feed: o.feedLocation, entry_id: String(key), ...(!entryLink && e.link ? { entry_url_not_https: true } : {}),
      },
    };
    if (e.categories.length) n.source.categories = e.categories.slice(0, 8).map((c) => toPlainText(c, 40)).filter(Boolean);
    notices.push(n);
  }
  notices.sort((a, b) => (a.published_at < b.published_at ? 1 : a.published_at > b.published_at ? -1 : 0));
  return { notices, warnings };
}

function originFor(o, parsed) {
  if (o.origin === 'vendor') return { kind: 'vendor' };
  if (o.origin === 'aggregator') {
    return { kind: 'aggregator', publisher: o.publisher, on_behalf_of: o.vendor, derived_from: /^https:\/\//.test(o.feedLocation) ? o.feedLocation : (parsed.link && /^https:\/\//.test(parsed.link) ? parsed.link : 'https://' + o.vendor + '/') };
  }
  return { kind: 'consumer_extracted' };
}

/** Wrap notices in an unsigned public FYI feed: a JSON Feed 1.1 document with each notice in an item's _openfyi (what /.well-known/openfyi serves at L0). signing is the default, written out so readers see it. */
export function buildFeed(notices, o) {
  return buildFyiFeed(notices, { vendor: o.vendor, name: o.name, signing: { state: 'unsigned' } });
}
