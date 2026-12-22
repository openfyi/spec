import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { checkNotice, checkFeed, checkAck } from './semantic.mjs';

export { feedNotices, itemFor, buildFeed, JSON_FEED_VERSION, FEED_PATH } from './feed.mjs';

export { lintText, hasUrl } from './lint.mjs';
export { jcs, signingInput, digest, signNotice, verifyNotice } from './signing.mjs';
export { parseTxtRecords, jwkThumbprint } from './dns.mjs';
export { selectTrustedKeys } from './keys.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SCHEMA_DIR = process.env.FYI_SCHEMA_DIR || path.resolve(here, '../../../schema');

const FILES = {
  notice: 'notice.schema.json',
  feed: 'feed.schema.json',
  ack: 'ack.schema.json',
  'ack-response': 'ack-response.schema.json',
  misdirected: 'misdirected-report.schema.json',
  doorbell: 'doorbell.schema.json',
};
export const KINDS = Object.keys(FILES);

let cache;
function load() {
  if (cache) return cache;
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, strictTypes: false, allowUnionTypes: true });
  addFormats(ajv);
  const ids = {};
  for (const [kind, file] of Object.entries(FILES)) {
    const schema = JSON.parse(fs.readFileSync(path.join(SCHEMA_DIR, file), 'utf8'));
    ajv.addSchema(schema);
    ids[kind] = schema.$id;
  }
  // incubating: these members have their own schemas, which notice.schema.json does not refer to
  const shape = (file) => { const v = ajv.compile(JSON.parse(fs.readFileSync(path.join(SCHEMA_DIR, file), 'utf8'))); return (x) => (v(x) ? [] : ajvErrors(v.errors, '')); };
  const matchingShape = shape('matching.schema.json'); // first: relevance refers to it
  const relevanceShape = shape('relevance.schema.json');
  cache = { ajv, ids, relevanceShape, matchingShape };
  return cache;
}

/** Guess what kind of FYI document this is. */
export function detectKind(doc) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return null;
  if (Array.isArray(doc.items) && (doc._openfyi || doc.version)) return 'feed';
  if (Array.isArray(doc.notices) && doc.vendor) return 'feed'; // the pre-JSON-Feed draft shape; validation says how to fix it
  if (doc.type === 'org.openfyi.doorbell') return 'doorbell';
  if (doc.ack_id) return 'ack-response';
  if (doc.notice_id && 'digest' in doc && 'reason' in doc) return 'misdirected';
  if (doc.notice_id) return 'ack';
  if (doc.type && doc.scope) return 'notice';
  if (doc.fyi && doc.id) return 'notice';
  return null;
}

function ajvErrors(errors, base) {
  const out = [];
  for (const e of errors || []) {
    if (e.keyword === 'if') continue; // noise: the specific failing keyword is reported on its own
    let message = e.message;
    if (e.keyword === 'enum' && e.params && e.params.allowedValues) message += ': ' + e.params.allowedValues.join(', ');
    if (e.keyword === 'required') message = "must have required property '" + e.params.missingProperty + "'";
    if (e.keyword === 'additionalProperties') message = "must not have property '" + e.params.additionalProperty + "'";
    out.push({ path: base + (e.instancePath || ''), rule: 'schema/' + e.keyword, message });
  }
  // anyOf noise: when anyOf fails, ajv also lists every branch; keep them but drop exact duplicates
  const seen = new Set();
  return out.filter((e) => { const k = e.path + e.rule + e.message; if (seen.has(k)) return false; seen.add(k); return true; });
}

/**
 * Validate one parsed document.
 * @param {unknown} doc
 * @param {{kind?: string, lint?: boolean, scoped?: boolean}} [opts] scoped: the feed was fetched with a credential, so non-public notices are allowed
 * @returns {{kind: string|null, valid: boolean, errors: object[], warnings: object[], notes: object[]}}
 *   notes are facts, not problems: an unsigned notice is valid at L0, so it is a note, never a warning.
 */
export function validateDocument(doc, opts = {}) {
  return splitNotes(validateRaw(doc, opts));
}

function splitNotes(r) {
  const notes = (r.notes || []).slice();
  const warnings = [];
  for (const w of r.warnings) {
    if (w.rule === 'warn/unsigned') notes.push({ ...w, rule: 'note/unsigned' });
    else if (w.rule.startsWith('note/')) notes.push(w);
    else warnings.push(w);
  }
  return { ...r, warnings, notes };
}

function validateRaw(doc, opts = {}) {
  const { ajv, ids, relevanceShape, matchingShape } = load();
  const errors = []; const warnings = [];
  if (Array.isArray(doc)) {
    // an array of notices
    let any = false;
    doc.forEach((n, i) => { const r = validateDocument(n, { ...opts, kind: opts.kind || 'notice' }); any = true;
      for (const e of r.errors) errors.push({ ...e, path: '/' + i + e.path }); for (const w of [...r.warnings, ...r.notes]) warnings.push({ ...w, path: '/' + i + w.path }); });
    if (!any) errors.push({ path: '', rule: 'input/empty', message: 'empty array' });
    return { kind: 'notice[]', valid: errors.length === 0, errors, warnings };
  }
  const kind = opts.kind || detectKind(doc);
  if (!kind || !FILES[kind]) return { kind: null, valid: false, errors: [{ path: '', rule: 'input/unknown-kind', message: 'cannot tell what this document is; pass --kind (' + KINDS.join(', ') + ')' }], warnings };
  const validate = ajv.getSchema(ids[kind]);
  if (!validate(doc)) errors.push(...ajvErrors(validate.errors, ''));
  if (kind === 'feed' && Array.isArray(doc.notices) && !doc.items) errors.unshift({ path: '', rule: 'input/old-feed-shape', message: 'this is the earlier draft feed shape (a top-level notices array). The feed is now a JSON Feed 1.1 document: notices go in items[]._openfyi, and vendor and fyi in a top-level _openfyi object' });
  if (errors.length === 0 || kind === 'notice') {
    // semantic checks assume the shape is sane enough to read; run them on notices even when schema errors exist
    const lintOn = opts.lint !== false;
    if (kind === 'notice') { const r = checkNotice(doc, { lint: lintOn, relevanceShape, matchingShape }); errors.push(...r.errors); warnings.push(...r.warnings); }
    if (kind === 'ack') { const r = checkAck(doc, { lint: lintOn }); errors.push(...r.errors); warnings.push(...r.warnings); }
    if (kind === 'feed' && Array.isArray(doc.items)) { const r = checkFeed(doc, { lint: lintOn, scoped: !!opts.scoped, relevanceShape, matchingShape }); errors.push(...r.errors); warnings.push(...r.warnings); }
  }
  return { kind, valid: errors.length === 0, errors, warnings };
}

/** Parse JSON text and validate it. A parse failure is reported as an error result with kind null. */
export function validateText(text, opts = {}) {
  let doc;
  try { doc = JSON.parse(text); } catch (e) {
    return { kind: null, valid: false, errors: [{ path: '', rule: 'input/json-parse', message: 'not valid JSON: ' + e.message }], warnings: [], notes: [] };
  }
  return validateDocument(doc, opts);
}
