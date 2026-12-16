// The registry snapshot, the schemas and the spec must not drift apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const load = (n) => JSON.parse(fs.readFileSync(path.join(root, 'registry', n + '.json'), 'utf8'));
const reg = (n) => load(n).entries.map((e) => e.value).sort();
const notice = JSON.parse(fs.readFileSync(path.join(root, 'schema/notice.schema.json'), 'utf8'));
const spec = fs.readFileSync(path.join(root, 'spec/fyi-v0.6.md'), 'utf8');
const P = notice.properties; const D = notice.$defs;
const open = (x) => [...x.anyOf[0].enum].sort(); // an extensible vocabulary: enum plus the x- pattern

const SCHEMA = {
  'types': open(P.type), 'statuses': open(P.status), 'subject-kinds': open(P.subject.properties.kind),
  'actions': open(P.suggested_actions.items.properties.action), 'consequences': open(P.requirement.properties.consequence),
  'origin-kinds': open(P.origin.properties.kind), 'relay-subtypes': open(P.origin.properties.subtype),
  'scope-visibility': open(D.scope.properties.visibility), 'segment-dimensions': open(D.scope.properties.segments.items.properties.dimension),
  'resource-kinds': open(D.scope.properties.resources.items.properties.kind), 'roles': open(D.scope.properties.roles.items),
  'id-sources': open(D.scope.properties.id_source), 'relay-targets': open(D.scope.properties.relay.properties.to),
  'link-relations': open(P.links.items.properties.rel), 'related-relations': open(P.related.items.properties.rel),
  'source-systems': open(P.source.properties.system),
  'ack-statuses': open(D.ack_status), 'proof-methods': open(D.proof_request.properties.methods.items.properties.method),
  'observed-signals': open(D.proof_request.properties.methods.items.properties.signal),
  'severities': [...P.severity.enum].sort(), 'proof-conditions': [...D.proof_request.properties.methods.items.properties.condition.enum].sort(),
};
for (const [name, values] of Object.entries(SCHEMA)) test('registry/' + name + '.json matches the schema', () => { assert.deepEqual(reg(name), values); });

test('registry/*.json: every vocabulary in the folder is checked or text-derived', () => {
  const files = fs.readdirSync(path.join(root, 'registry')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  const textDerived = ['breaking-change-surfaces', 'limits', 'account-status-values', 'account-reason-codes', 'usage-threshold-states', 'incident-conditions'];
  assert.deepEqual(files.sort(), [...Object.keys(SCHEMA), ...textDerived].sort());
});
for (const name of ['breaking-change-surfaces', 'limits', 'account-status-values', 'account-reason-codes', 'usage-threshold-states', 'incident-conditions']) {
  test('registry/' + name + '.json: every value appears in the spec', () => { for (const v of reg(name)) assert.ok(spec.includes(v), v + ' not found in spec/fyi-v0.6.md'); });
}
test('registry entries are well formed', () => {
  for (const f of fs.readdirSync(path.join(root, 'registry')).filter((x) => x.endsWith('.json'))) {
    const j = JSON.parse(fs.readFileSync(path.join(root, 'registry', f), 'utf8'));
    assert.equal(j.fyi, '0.6', f);
    assert.ok(j.entries.length > 0, f);
    assert.equal(new Set(j.entries.map((e) => e.value)).size, j.entries.length, f + ' has duplicate values');
    for (const e of j.entries) assert.ok(e.value && e.status === 'provisional' && e.added_in, f + ' ' + JSON.stringify(e));
  }
});

test('each schema $id is the URL the Pages workflow publishes it at', () => {
  const wf = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  assert.match(wf, /site\/schema\/0\.6/);
  assert.match(wf, /site\/registry\/v1/);
  for (const f of fs.readdirSync(path.join(root, 'schema')).filter((n) => n.endsWith('.schema.json'))) {
    const s = JSON.parse(fs.readFileSync(path.join(root, 'schema', f), 'utf8'));
    assert.equal(s.$id, 'https://openfyi.org/schema/0.6/' + f.replace('.schema.json', '.json'), f);
  }
});
