#!/usr/bin/env node
// Builds spec/fyi-v0.6.md, the whole spec on one page, from the split sources:
// spec/core.md, spec/profiles/*.md, incubating/*.md, spec/vocabularies.md, spec/implementation-brief.md,
// GOVERNANCE.md, IMPLEMENTATIONS.md, schema/, examples/, docs/CHANGELOG.md and docs/RATIONALE.md.
//
//   node tools/build-spec.mjs            write spec/fyi-v0.6.md
//   node tools/build-spec.mjs --check    exit 1 if spec/fyi-v0.6.md is out of date (CI runs this)
//   node tools/build-spec.mjs --export DIR   also write a flat export (core.md, profiles/, schema/, ...) to DIR
//
// No dependencies. Relative links are rewritten so they still resolve from the output location.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VERSION = '0.6';
export const DATE = 'December 15, 2026';
export const GH = 'https://github.com/openfyi/spec/blob/main/';
const FENCE = String.fromCharCode(96).repeat(3);

export const DOCS = [
  ['spec/core.md', 'FYI Core'],
  ['spec/profiles/signing-and-trust.md'],
  ['spec/profiles/delivery.md'],
  ['spec/profiles/scoped-access.md'],
  ['spec/profiles/receiver-safety.md'],
  ['spec/profiles/usage-and-account.md'],
  ['spec/vocabularies.md'],
  ['spec/implementation-brief.md'],
  ['GOVERNANCE.md'],
  ['IMPLEMENTATIONS.md'],
];

// Incubating documents: kept with the spec, but not part of v0.6 conformance.
export const INCUBATING = [
  ['incubating/ack-and-proof.md'],
  ['incubating/relays-and-aggregators.md'],
  ['incubating/commerce.md'],
  ['incubating/matching.md'],
  ['incubating/relevance.md'],
];

const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/** Split a source file into its title, status label and body (credit and status lines removed). */
export function parseDoc(rel) {
  const lines = read(rel).replace(/\r\n/g, '\n').split('\n');
  const title = lines[0].replace(/^#\s+/, '').trim();
  let status = 'Informative';
  const body = [];
  for (const line of lines.slice(1)) {
    const m = line.match(/^Status: (.*?)(?:\. Part of FYI.*|\. Working draft.*)?$/);
    if (m && !body.some((l) => l.trim())) { status = m[1].replace(/\.$/, ''); continue; }
    if (/^Initiated by Lincoln Murphy\./.test(line) && !body.some((l) => l.trim())) continue;
    body.push(line);
  }
  while (body.length && !body[0].trim()) body.shift();
  while (body.length && !body[body.length - 1].trim()) body.pop();
  return { rel, title, status, body };
}

/** Rewrite relative links in markdown written at fromRel so they resolve from toRel; map() may redirect repo paths. */
export function relink(text, fromRel, toRel, map = (p) => p) {
  const out = []; let inCode = false;
  for (const line of text.split('\n')) {
    if (line.startsWith(FENCE)) { inCode = !inCode; out.push(line); continue; }
    if (inCode) { out.push(line); continue; }
    out.push(line.replace(/\]\(([^)\s]+)\)/g, (all, href) => {
      if (/^(https?:|mailto:|#)/.test(href)) return all;
      const [p, hash] = href.split('#');
      const trailing = p.endsWith('/') ? '/' : '';
      const repoPath = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), p)).replace(/\/$/, '');
      const mapped = map(repoPath);
      if (mapped === null) return '](' + GH + repoPath + (trailing && !repoPath.endsWith('/') ? '' : '') + (hash ? '#' + hash : '') + ')';
      let rel = path.posix.relative(path.posix.dirname(toRel), mapped) || path.posix.basename(mapped);
      return '](' + rel + trailing + (hash ? '#' + hash : '') + ')';
    }));
  }
  return out.join('\n');
}

const shift = (body) => { let inCode = false; return body.map((l) => { if (l.startsWith(FENCE)) inCode = !inCode; return !inCode && /^#{1,5} /.test(l) ? '#' + l : l; }); };
const listJson = (dir) => { const out = []; const walk = (d) => { for (const n of fs.readdirSync(path.join(ROOT, d)).sort()) { const p = d + '/' + n; if (fs.statSync(path.join(ROOT, p)).isDirectory()) { if (n !== 'invalid' && n !== 'warnings' && n !== 'derived' && n !== 'delivery' && n !== 'receiver' && n !== 'relevance' && n !== 'matching') walk(p); } else if (n.endsWith('.json') && n !== 'MANIFEST.json') out.push(p); } }; walk(dir); return out; };

export function buildCombined() {
  const OUT = 'spec/fyi-v' + VERSION + '.md';
  const docs = DOCS.map(([rel, t]) => { const d = parseDoc(rel); if (t) d.title = t; return d; });
  const label = (d) => d.status.split(' (')[0].replace(/ guidance$/, ' guidance');
  const parts = [];
  parts.push('# FYI (For Your Integrations): vendor notices for the integrations and agents that depend on you', '',
    '*Working draft v' + VERSION + ', ' + DATE + '*', '',
    'Initiated by Lincoln Murphy. Stewarded by Sixteen Ventures LLC (dba [Streta](https://streta.ai)).', '',
    'This is the whole spec on one page, generated from the split files in the spec repository by tools/build-spec.mjs; edit those, not this page. FYI (For Your Integrations) is a small, typed JSON format for vendor change notices, written for the integrations and agents that depend on a vendor and for the people who run them. Core comes first and is all a vendor needs to publish; everything else is an optional profile with a status label.', '',
    '## Contents', '',
    ...docs.map((d) => '- ' + d.title + ' (' + label(d) + ')'),
    '- Incubating (not part of v0.6 conformance): Ack and Proof; Relays, Aggregators and Observers; Commerce; Matching; Relevance', '',
    '- Appendices: repository layout, schemas, examples, changelog and decisions log, rationale', '');
  for (const d of docs) {
    parts.push('## ' + d.title, '', '*Status: ' + d.status + '*', '', relink(shift(d.body).join('\n'), d.rel, OUT), '');
  }
  const inc = INCUBATING.map(([rel]) => parseDoc(rel));
  parts.push('## Incubating (not part of v0.6 conformance)', '',
    'These documents are kept in incubating/ for comment and experiment. They are not part of v0.6 conformance, and may change, graduate into a profile, or be dropped: ' + inc.map((d) => d.title.replace(/^Incubating: /, '')).join(', ') + '.', '');
  for (const d of inc) {
    parts.push('### ' + d.title.replace(/^Incubating: /, ''), '', '*Status: ' + d.status + '*', '', relink(shift(d.body).join('\n'), d.rel, OUT), '');
  }
  parts.push('## Appendix A: Repository layout', '', 'These live outside the spec text, in the spec repository:', '',
    '| Path | What it holds |', '|---|---|',
    '| spec/core.md | FYI Core |',
    '| spec/profiles/ | One file per profile |',
    '| incubating/ | Incubating documents, not part of v0.6 conformance |',
    '| spec/vocabularies.md, spec/implementation-brief.md | Vocabularies and registry; the implementation brief |',
    '| GOVERNANCE.md, IMPLEMENTATIONS.md | Governance; implementations |',
    '| schema/ | notice, feed, doorbell, ack, ack-response, misdirected-report, matching and relevance JSON Schemas (2020-12) |',
    '| examples/ | 00 minimal notice, 01 to 07 full notices, 08 and 09 feeds, ack request, ack response, misdirected report; keys/test-keys.jwks.json holds the test-only public keys that verify every example signature; invalid/ and warnings/ hold the negative cases |',
    '| registry/ | The registered vocabularies as JSON |',
    '| docs/CHANGELOG.md | Version history v0.1 to v' + VERSION + ', decisions log and open questions |',
    '| docs/RATIONALE.md | Problem, principles, glossary aliases, worked enforcement scenarios, naming, prior art, registrations, adoption plan, references |',
    '| tools/ | The validator, the RSS and Atom converter, and this page\'s builder |', '');
  parts.push('## Appendix B: JSON Schemas', '');
  for (const f of fs.readdirSync(path.join(ROOT, 'schema')).filter((n) => n.endsWith('.json')).sort()) parts.push('### schema/' + f, '', FENCE + 'json', read('schema/' + f).trimEnd(), FENCE, '');
  parts.push('## Appendix C: Examples', '');
  for (const f of listJson('examples')) parts.push('### ' + f, '', FENCE + 'json', read(f).trimEnd(), FENCE, '');
  for (const [rel, title] of [['docs/CHANGELOG.md', 'Appendix D: Changelog and decisions log'], ['docs/RATIONALE.md', 'Appendix E: Rationale, prior art and plans']]) {
    const d = parseDoc(rel);
    parts.push('## ' + title, '', relink(shift(d.body).join('\n'), rel, OUT), '');
  }
  return { path: OUT, text: parts.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n' };
}

/** A flat export: spec files at the top, root docs lower-cased, schema/, examples/, docs/. */
export function exportTo(dir) {
  const placed = new Map([['GOVERNANCE.md', 'governance.md'], ['IMPLEMENTATIONS.md', 'implementations.md'], ['docs/CHANGELOG.md', 'docs/CHANGELOG.md'], ['docs/RATIONALE.md', 'docs/RATIONALE.md']]);
  const map = (p) => {
    if (placed.has(p)) return placed.get(p);
    if (p.startsWith('spec/')) return p.slice(5);
    if (p === 'incubating' || p.startsWith('incubating/')) return p;
    if (p === 'schema' || p.startsWith('schema/') || p === 'examples' || p.startsWith('examples/')) return p;
    if (p === 'docs') return 'docs';
    return null;
  };
  const files = [...DOCS.map(([r]) => r), ...INCUBATING.map(([r]) => r), 'docs/CHANGELOG.md', 'docs/RATIONALE.md'];
  for (const r of files) {
    const to = map(r);
    fs.mkdirSync(path.join(dir, path.dirname(to)), { recursive: true });
    fs.writeFileSync(path.join(dir, to), relink(read(r), r, to, map));
  }
  for (const r of [...fs.readdirSync(path.join(ROOT, 'schema')).filter((n) => n.endsWith('.json')).map((n) => 'schema/' + n), ...listJson('examples')]) {
    fs.mkdirSync(path.join(dir, path.dirname(r)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, r), path.join(dir, r));
  }
  const c = buildCombined();
  fs.writeFileSync(path.join(dir, 'fyi-spec-v' + VERSION + '.md'), relink(c.text, c.path, 'fyi-spec-v' + VERSION + '.md', map));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const c = buildCombined();
  const target = path.join(ROOT, c.path);
  if (args.includes('--check')) {
    const cur = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
    if (cur !== c.text) { process.stderr.write(c.path + ' is out of date: run node tools/build-spec.mjs\n'); process.exit(1); }
    process.stdout.write(c.path + ' is up to date\n');
  } else {
    fs.writeFileSync(target, c.text);
    process.stdout.write('wrote ' + c.path + ' (' + c.text.split(/\s+/).filter(Boolean).length + ' words)\n');
  }
  const i = args.indexOf('--export');
  if (i >= 0) { exportTo(path.resolve(args[i + 1])); process.stdout.write('exported to ' + args[i + 1] + '\n'); }
}
