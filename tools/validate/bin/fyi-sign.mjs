#!/usr/bin/env node
// fyi-validate sign --key <private JWK or JWK Set> --kid <kid> <notice.json|->
// Signs one notice with signNotice (src/signing.mjs) and writes the signed notice to standard output.
// The private key is read from the file and never printed. An existing signature is replaced.
import fs from 'node:fs';
import { signNotice, validateText } from '../src/index.mjs';

const USAGE = 'Usage: fyi-validate sign --key <private JWK or JWK Set file> [--kid <kid>] <notice.json|->\n\n' +
  'Signs one notice (detached Ed25519 JWS over JCS, as in the Signing and Trust profile) and writes\n' +
  'the signed notice to standard output. --kid may be left out when the key file holds one key.\n' +
  'The notice must be valid before it is signed. The private key is never printed.\n';

export function runSign(args) {
  let keyFile, kid, target;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-h' || a === '--help') { process.stdout.write(USAGE); return 0; }
    else if (a === '--key') keyFile = args[++i];
    else if (a === '--kid') kid = args[++i];
    else if (a.startsWith('-') && a !== '-') { process.stderr.write('unknown option: ' + a + '\n\n' + USAGE); return 2; }
    else if (target === undefined) target = a;
    else { process.stderr.write('sign takes one notice\n\n' + USAGE); return 2; }
  }
  if (!keyFile || target === undefined) { process.stderr.write(USAGE); return 2; }
  let keys;
  try {
    const doc = JSON.parse(fs.readFileSync(keyFile, 'utf8'));
    keys = Array.isArray(doc.keys) ? doc.keys : [doc];
  } catch (e) { process.stderr.write('cannot read key file: ' + e.message + '\n'); return 2; }
  const key = kid ? keys.find((k) => k && k.kid === kid) : keys.length === 1 ? keys[0] : undefined;
  if (!key) { process.stderr.write(kid ? 'no key with kid ' + kid + ' in ' + keyFile + '\n' : 'the key file holds ' + keys.length + ' keys; give --kid\n'); return 2; }
  kid = kid || key.kid;
  if (!kid) { process.stderr.write('the key has no kid; give --kid\n'); return 2; }
  if (key.kty !== 'OKP' || key.crv !== 'Ed25519' || typeof key.d !== 'string') { process.stderr.write('kid ' + kid + ' is not a private Ed25519 JWK (OKP, Ed25519, with d)\n'); return 2; }
  let text;
  try { text = target === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(target, 'utf8'); } catch (e) { process.stderr.write('cannot read notice: ' + e.message + '\n'); return 2; }
  let notice;
  try { notice = JSON.parse(text); } catch (e) { process.stderr.write('notice is not JSON: ' + e.message + '\n'); return 2; }
  if (!notice || typeof notice !== 'object' || Array.isArray(notice)) { process.stderr.write('sign takes one notice object\n'); return 2; }
  const check = validateText(JSON.stringify(notice), { kind: 'notice' });
  if (!check.valid) {
    process.stderr.write('notice is not valid; not signed\n');
    for (const e of check.errors) process.stderr.write('        error  ' + (e.path || '(document)') + '  ' + e.rule + '  ' + e.message + '\n');
    return 1;
  }
  let signed;
  try { signed = signNotice(notice, key, kid); } catch (e) { process.stderr.write('signing failed: ' + e.message + '\n'); return 2; }
  process.stdout.write(JSON.stringify(signed, null, 2) + '\n');
  return 0;
}
