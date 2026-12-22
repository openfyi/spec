# Schemas

JSON Schema (draft 2020-12) for the FYI v0.6 draft. Ids are under `https://openfyi.org/schema/0.6/`. The first six files are copied **verbatim** from the v0.6 release; nothing in them is derived or patched. `matching.schema.json` and `relevance.schema.json` were added later, for incubating documents.

| File | `$id` | Validates |
|---|---|---|
| `notice.schema.json` | `…/notice.json` | One notice. Ten fields are required; `origin`, `scope`, `updated_at`, `lang`, `requirement` and `ack_request` have defaults ([core](../spec/core.md)). |
| `feed.schema.json` | …/feed.json | The feed at /.well-known/openfyi: a JSON Feed 1.1 document. version, title and items come from JSON Feed; FYI adds _openfyi at feed level (fyi and vendor required; keys, signing, severity_policy, scoped, doorbell and others) and in every item (the full notice, validated against notice.schema.json). |
| `doorbell.schema.json` | …/doorbell.json | The optional webhook body: a notice id and the feed URL, closed, nothing else. |
| `ack.schema.json` | `…/ack.json` | An ack message POSTed to a notice's `ack_request.endpoint` (closed; `deferred` needs `until`). [incubating Ack and Proof](../incubating/ack-and-proof.md). |
| `ack-response.schema.json` | `…/ack-response.json` | The vendor's reply: observations and a receipt signed in the `receipt` member (open). |
| `misdirected-report.schema.json` | `…/misdirected-report.json` | The one shape for reporting a misdirected notice (closed; no `status`). |
| `matching.schema.json` | `…/matching.json` | The optional `uses` list of an `affects` entry (open), and the shape of a relevance signal. Kept apart from the notice schema for the same reason. [incubating Matching](../incubating/matching.md). |
| `relevance.schema.json` | `…/relevance.json` | The optional `relevance` member of a notice (open). Kept apart from the notice schema, so a malformed one never makes a notice invalid. [incubating Relevance](../incubating/relevance.md). |

## What the schemas cannot say

These are checked in code by [tools/validate](../tools/validate/):

- **Errors:** NFC text; text that addresses an agent or model or mentions prompts, instructions or tools (core rule 3); `updated_at` before `published_at`; window ordering; `action_index` bounds; relay cross-checks against the embedded upstream; feeds that are public-only (unless --scoped), same-vendor and signed-only, with items whose id matches the notice, a next_url on the feed's own host, no credential in any feed URL, and the item copies (title, content_text) linted like the notice; duplicate notices in a feed; signature verification with `--verify`.
- **Warnings** (SHOULD-level in v0.6; exit 0 unless `--strict`): `you`/`your` in text, URLs in text, date-only timestamps, maintenance without `event_window`, unsigned notices, missing fallbacks for `x-` values, a `fyi` version other than 0.6.

## Compiling them

```js
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, strictTypes: false, allowUnionTypes: true });
addFormats(ajv);
// add notice.schema.json first, then the others; feed and ack refer to the notice schema by `$id`
```

These files are Apache-2.0. If a schema and the spec text disagree, the spec text wins and the disagreement is a bug: please open an issue.
