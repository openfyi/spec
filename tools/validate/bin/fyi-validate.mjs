#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { validateText, KINDS, digest, verifyNotice } from '../src/index.mjs';

const USAGE = 'Usage: fyi-validate [options] <file|dir|-> [...]\n' +
'\n' +
'Validates FYI v0.6 draft documents: a notice, an array of notices, a feed (a JSON Feed\n' +
'1.1 document with the notices in _openfyi), an ack message, an ack response, or a\n' +
'misdirected report. The kind is detected\n' +
'from the content unless --kind is given. Directories are searched for *.json.\n' +
'\n' +
'Options:\n' +
'  -k, --kind <kind>   one of: ' + KINDS.join(', ') + '\n' +
'  --strict            treat warnings as errors\n' +
'  --scoped            a feed fetched WITH a credential: notices that are not public are allowed.\n' +
'                      Without it, a feed may hold only public notices.\n' +
'  --no-lint           skip the instruction-like text lint (it is on by default)\n' +
'  --verify <jwks>     also verify signatures (notices, notices in a feed, an ack response receipt)\n' +
'                      against this JWK Set file; an unsigned notice is a warning\n' +
'  --digest            print the notice digest (sha256:...) of each notice and exit\n' +
  '\n' +
  'Signing:\n' +
  '  fyi-validate sign --key <private JWK or JWK Set> [--kid <kid>] <notice.json|->\n' +
  '                      sign one notice and write it to standard output (see fyi-validate sign --help)\n' +
'  --json              machine-readable output\n' +
'  -q, --quiet         print only failures\n' +
'  -h, --help\n' +
'\n' +
'Exit status: 0 all valid (warnings alone do not fail), 1 at least one invalid or,\n' +
'with --strict, any warning; 2 usage or input error. Notes (for example "unsigned,\n' +
'valid at L0") are facts, not problems, and never fail a run.\n' +
'Signatures are verified only with --verify; otherwise this tool checks structure and the rules in the spec text.\n';

if (process.argv[2] === 'sign') {
  const { runSign } = await import('./fyi-sign.mjs');
  process.exit(runSign(process.argv.slice(3)));
}
const args = process.argv.slice(2);
const opts = { strict: false, lint: true, json: false, quiet: false, kind: undefined, verify: undefined, digest: false, scoped: false };
const targets = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '-h' || a === '--help') { process.stdout.write(USAGE); process.exit(0); }
  else if (a === '--strict') opts.strict = true;
  else if (a === '--no-lint') opts.lint = false;
  else if (a === '--scoped') opts.scoped = true;
  else if (a === '--json') opts.json = true;
  else if (a === '--digest') opts.digest = true;
  else if (a === '--verify') { opts.verify = args[++i]; if (!opts.verify) { process.stderr.write('--verify needs a JWK Set file\n'); process.exit(2); } }
  else if (a === '-q' || a === '--quiet') opts.quiet = true;
  else if (a === '-k' || a === '--kind') { opts.kind = args[++i]; if (!KINDS.includes(opts.kind)) { process.stderr.write('unknown kind: ' + opts.kind + '\n'); process.exit(2); } }
  else if (a.startsWith('-') && a !== '-') { process.stderr.write('unknown option: ' + a + '\n\n' + USAGE); process.exit(2); }
  else targets.push(a);
}
if (targets.length === 0) { process.stderr.write(USAGE); process.exit(2); }

function expand(t) {
  if (t === '-') return ['-'];
  let st;
  try { st = fs.statSync(t); } catch (e) { return [{ missing: t, message: e.message }]; }
  if (!st.isDirectory()) return [t];
  const out = [];
  for (const name of fs.readdirSync(t).sort()) {
    const p = path.join(t, name);
    const s = fs.statSync(p);
    if (s.isDirectory()) out.push(...expand(p));
    else if (name.endsWith('.json') && name !== 'MANIFEST.json') out.push(p);
  }
  return out;
}

let jwks;
if (opts.verify) { try { jwks = JSON.parse(fs.readFileSync(opts.verify, 'utf8')); } catch (e) { process.stderr.write('cannot read key set: ' + e.message + '\n'); process.exit(2); } }

let exit = 0;
const results = [];
for (const t of targets.flatMap(expand)) {
  if (typeof t === 'object') { results.push({ file: t.missing, kind: null, valid: false, errors: [{ path: '', rule: 'input/read', message: t.message }], warnings: [], notes: [], ioError: true }); exit = 2; continue; }
  let text;
  try { text = t === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(t, 'utf8'); } catch (e) { results.push({ file: t, kind: null, valid: false, errors: [{ path: '', rule: 'input/read', message: e.message }], warnings: [], notes: [], ioError: true }); exit = 2; continue; }
  if (opts.digest) {
    try { process.stdout.write(digest(JSON.parse(text)) + '  ' + (t === '-' ? '<stdin>' : t) + '\n'); } catch (e) { process.stderr.write(t + ': ' + e.message + '\n'); exit = 2; }
    continue;
  }
  const r = validateText(text, { kind: opts.kind, lint: opts.lint, scoped: opts.scoped });
  if (jwks && r.valid) {
    // Verify what carries a signature: a notice, each signed notice in a feed, an ack response's receipt.
    // An unsigned notice is valid at L0; under --verify it is reported as a warning, never acted on.
    const doc = JSON.parse(text);
    const targets = r.kind === 'notice' ? [[doc, '', 'signature']] : r.kind === 'feed' ? (doc.items || []).map((it, i) => [it._openfyi, '/items/' + i + '/_openfyi', 'signature']) : r.kind === 'ack-response' && doc.receipt ? [[doc, '', 'receipt']] : [];
    for (const [o, p, field] of targets) {
      if (!o || !o[field]) { r.warnings.push({ path: p + '/' + field, rule: 'signature/absent', message: 'unsigned: nothing to verify; receivers take no automated action on it' }); continue; }
      const v = verifyNotice(o, jwks, { label: field === 'receipt' ? 'receipt' : 'notice', field });
      if (!v.ok) { r.valid = false; r.errors.push(...v.errors.map((m) => ({ path: p + '/' + field, rule: 'signature/verify', message: m }))); }
    }
  }
  if (opts.strict && r.warnings.length) { r.errors.push(...r.warnings.map((w) => ({ ...w, rule: w.rule + ' (strict)' }))); r.valid = false; }
  results.push({ file: t === '-' ? '<stdin>' : t, ...r });
  if (!r.valid && exit === 0) exit = r.errors.some((e) => e.rule === 'input/json-parse') ? 2 : 1;
}
if (results.some((r) => !r.valid && !r.ioError && !r.errors.some((e) => e.rule === 'input/json-parse')) && exit === 0) exit = 1;

if (opts.digest) process.exit(exit);
if (opts.json) {
  process.stdout.write(JSON.stringify(results, null, 2) + '\n');
} else {
  for (const r of results) {
    if (r.valid && opts.quiet) continue;
    const tag = r.valid ? 'PASS' : 'FAIL';
    const notes = r.notes || [];
    const w = (r.warnings.length ? ', ' + r.warnings.length + ' warning' + (r.warnings.length > 1 ? 's' : '') : '') + (notes.length ? ', ' + notes.length + ' note' + (notes.length > 1 ? 's' : '') : '');
    process.stdout.write(tag + '  ' + r.file + '  [' + (r.kind || 'unknown') + ']' + (r.valid ? w : '  ' + r.errors.length + ' error' + (r.errors.length > 1 ? 's' : '') + w) + '\n');
    if (!r.valid) for (const e of r.errors) process.stdout.write('        error  ' + (e.path || '(document)') + '  ' + e.rule + '  ' + e.message + '\n');
    if (!opts.quiet) for (const x of r.warnings) process.stdout.write('        warn   ' + (x.path || '(document)') + '  ' + x.rule + '  ' + x.message + '\n');
    if (!opts.quiet) for (const x of notes) process.stdout.write('        note   ' + (x.path || '(document)') + '  ' + x.rule + '  ' + x.message + '\n');
  }
  const bad = results.filter((r) => !r.valid).length;
  process.stdout.write('\n' + results.length + ' checked, ' + (results.length - bad) + ' valid, ' + bad + ' invalid\n');
}
// exit: any invalid file is at least 1; exit 2 is reserved for input errors only
if (exit === 0 && results.some((r) => !r.valid)) exit = 1;
process.exit(exit);
