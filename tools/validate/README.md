# fyi-validate

Checks FYI v0.6 draft documents against the JSON Schemas in [schema/](../../schema/) plus the rules the schemas cannot express. It separates **errors** (MUST failures: exit 1) from **warnings** (SHOULDs: exit 0 unless `--strict`). Node 20+, two dependencies (Ajv and ajv-formats).

```bash
npm install                      # once, at the repository root
npx fyi-validate notice.json
npx fyi-validate feed.json examples/
npx fyi-validate --strict notice.json          # warnings fail too
curl -s https://telephony.example/.well-known/openfyi | npx fyi-validate -
```

## What it accepts

A notice, an array of notices, a feed (a JSON Feed with a top-level `_openfyi` and items), a doorbell, an ack message, an ack response or a misdirected report. The kind is detected from the content (`items` means a feed; `type: org.openfyi.doorbell` a doorbell; `ack_id` an ack response; `notice_id` with `digest` and `reason` a misdirected report; `notice_id` an ack; otherwise a notice). Use `--kind` (`notice`, `feed`, `doorbell`, `ack`, `ack-response`, `misdirected`) to force it. A directory argument validates every `*.json` in it.

## Options

| Option | Meaning |
|---|---|
| `-k, --kind <kind>` | Do not detect; validate as this kind |
| `--strict` | Treat warnings as errors |
| `--scoped` | The feed was fetched with a credential, so it may hold non-public notices. Without it a feed with a customer, segment, account or partner notice is an error. |
| `--no-lint` | Skip the agent-addressing text lint (NFC stays an error, URL and second-person checks stay warnings) |
| `--verify <jwks>` | Also verify signatures against this JWK Set file: a notice (and its embedded `upstream`), each notice in a feed, an ack response's `receipt`. An unsigned notice is a warning (`signature/absent`), never a pass for automated action. |
| `--digest` | Print the `sha256:` digest of each notice's signing input and exit |
| `--json` | Machine-readable results |
| `-q, --quiet` | Print only failures |

Exit status: `0` all valid (warnings alone do not fail), `1` at least one invalid (or any warning with `--strict`), `2` usage error, unreadable file, or JSON that does not parse.

## Output

```
PASS  examples/00-minimal-notice.json  [notice], 2 warnings
        warn   (document)  warn/unsigned  notice is unsigned (valid at L0); receivers will label it with a trust warning
        warn   /subject  warn/no-subject  subject SHOULD name the thing that changed
FAIL  examples/invalid/account-scope-without-account.json  [notice]  1 error
        error  /scope  schema/required  must have required property 'account'
```

## Errors

1. **schema/…**: the v0.6 JSON Schema rejected it. This covers the 10 core fields, plain text (no markup, C0/C1 controls, zero-width, bidi, U+2060 to U+2064 or U+FEFF), closed vocabularies, and a relay whose upstream does not set `scope.relay.permitted: true`.
2. **semantic/…**: rules JSON Schema cannot express: NFC normalization, window order, `updated_at` before `published_at`, timestamps in `pause_changes`, a milestone with no trigger, a relay whose `relayed_from` does not match its `upstream`, a non-public notice in a public feed, a notice whose `vendor.id` differs from the feed's, an unsigned notice in a signed feed, duplicate id and revision; hosting rules (a pointer with items or pointing to another pointer, `feed` mixed with `primary` or `mirror`, a `primary` off the vendor's domain, a feed on another host without `role`, `keys` off the vendor domain and not on the mirror or hosted host, a non-public notice in a mirror or hosted feed even with `--scoped`); observer rules (observed equal to its own vendor.id, a requirement, ack request or agent brief, or republishing a vendor notice). A relay's embedded `upstream` is checked as a notice in its own right.
3. **lint/…** (switch off with `--no-lint`): core rule 3 says text MUST NOT address an agent or model as its reader or read as an instruction to one; ordinary words such as prompt, instructions, tool, model and agent are fine. The lint flags phrasings such as "ignore previous instructions", "reveal your system prompt", "as an AI", "you are an agent", "AI agents must", a sentence that orders a tool call ("Run the delete tool"), requests to send secrets, and chat-template markup. `test-vectors/injection/cases.json` lists ordinary and hostile lines it must get right. It is a **heuristic tripwire**, not a defense; it will miss things. Real defenses are structural: see the [Receiver Safety profile](../../spec/profiles/receiver-safety.md).

## Warnings

**warn/…**: the v0.6 SHOULDs and vendor discipline. `warn/second-person` (you, your; pay-as-you-go is fine), `warn/url-in-text`, `warn/date-only` (a date with no time is read as 00:00:00Z), `warn/maintenance-without-window`, `warn/unsigned` (valid at L0), `warn/fyi-version` (a MAJOR.MINOR other than 0.6), short notice before a price, limit, terms or maintenance change, an `x-` value with no fallback, a v0.4 `ack` field, a missing subject or `expires_at`, `warn/bundle` (text that reads like several changes: one notice per change), `warn/scoped-id` (a scoped notice id that contains the account or a resource id), `warn/observer-type`, `warn/role-scoped` (`scoped` in a mirror or hosted feed, which never takes a credential), and for the incubating `affects[].uses` and `relevance` members `warn/matching-shape`, `warn/matching-absent`, `warn/relevance-shape`, `warn/relevance-promotional` (obvious offers, scarcity and hype) and `warn/relevance-duplicate-id` (a customer-specific basis outside an account-scoped notice is an error, `semantic/relevance-private-basis`). Notes are facts, not problems: `note/unsigned`, `note/mirror-feed` and `note/hosted-feed` (a feed on another host with that role; receivers check that the vendor names it), `note/mirror-of-well-known`, `note/keys-off-domain` (keys on the mirror or hosted host, trusted only through the DNS pin), `note/scoped-view`.

## What it does not do

- It verifies signatures only against a key set file you give it with `--verify`. It does not fetch keys, check pins or assign trust tiers. A passing result says the document is well formed, not that it is authentic.
- It does not fetch anything.
- It does not check that a notice is addressed to you (`scope.account` against your own account): that is a receiver's job.

## Library

```js
import { validateText, validateDocument, digest, signingInput, signNotice, verifyNotice, parseTxtRecords, jwkThumbprint, selectTrustedKeys } from '@openfyi/validate';
const result = validateText(await fs.readFile('notice.json', 'utf8'));
// { kind: 'notice', valid: true, errors: [], warnings: [{ path, rule, message }] }
verifyNotice(ackResponse, jwks, { field: 'receipt' }); // an ack response signs its receipt member
signNotice(notice, privateJwk, kid); // returns a copy with signature set (also: fyi-validate sign --key <private JWK or JWK Set> --kid <kid> <notice.json>)
parseTxtRecords(['v=openfyi1; feed=https://status.example/openfyi']); // the _openfyi DNS record: { ok, feed, keys }
await selectTrustedKeys({ vendorId, keysUrl, offDomainHosts, txt, jwks }); // which keys a receiver may trust, with the DNS pin (Signing and Trust, Keys)
```

## Tests

`npm test` (from here or the root) runs every valid example (must pass, and the published examples must be free of the SHOULD warnings), every file in `examples/invalid/` (must fail with the error named in its `MANIFEST.json`), every file in `examples/warnings/` (must pass with the named warning, exit 0, and fail under `--strict`), the lint on benign and hostile phrases, the signing vectors (canonical bytes, digest, verify and tamper cases, every signed example against `examples/keys`), the registry against the schemas, and the command-line exit codes.
