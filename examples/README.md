# Examples

Every JSON file in this folder is a test vector: `npm test` validates all of them.

| File | What it is |
|---|---|
| `00-minimal-notice.json` | The minimal notice: exactly the 10 core fields. Public, unsigned (L0). Used in the README and on the site. |
| `01-pricing-change-segment.json` | A pricing change for a cohort (segment scope). |
| `02-auth-change-public.json` | The public auth change that Examples 1 and 3 refer to. |
| `03-auth-change-account-ack-required.json` | An account-scoped auth change, ack required, with proof of fix. |
| `04-model-release-aggregator.json` | A model release published by an aggregator. |
| `05-maintenance-stand-down-ack.json` | Maintenance (revision 2) with an optional stand-down ack. |
| `06-prepaid-balance-exhausted.json` | An exhausted prepaid balance with a failed auto-reload. |
| `07-relayed-maintenance-upstream.json` | A relay notice that embeds the upstream vendor's signed notice. |
| `08-public-feed.json` | A signed public JSON Feed with `_openfyi.keys`, `signing`, `severity_policy` and `next_url`. |
| `09-minimal-feed.json` | The minimal feed: JSON Feed `version`, `title` and `items`, plus `_openfyi` with `fyi` and `vendor`, and one notice in an item. |
| `10-observer-incident.json` | An observer (a monitor) reporting an outage of a service it watches: origin kind `observer`, `observed`, subject kind `service`, `payload.condition` and `observation`. Signed with the observer's own test key. |
| `11-credential-expiration.json` | An API key about to expire, at its 7-day milestone (revision 2), with `last_used_at`. |
| `ack-request-applied.json` | An ack message. |
| `ack-response-receipt.json` | The vendor's reply, with a receipt signed in `receipt`. |
| `misdirected-report.json` | A misdirected report. |
| `keys/test-keys.jwks.json` | The public test keys every signed example verifies against. **Test only.** |
| `derived/angle-brackets-in-summary.json` | Not invalid: a summary with angle brackets (`<b>`), which plain text allows; displays encode them. |
| `derived/extension-values.json` | Not from the spec: one notice that uses every extension rule (`x-` type with `base_type`, subject kind, role, consequence and action, each with its fallback). |
| `delivery/doorbell.json` | The webhook doorbell: a notice id and the feed URL, nothing else. Validated as a doorbell. |
| `delivery/email-points-to-feed.txt` | A vendor email that links to each notice and to the feed, verbatim from the Delivery profile. Not validated. |
| `delivery/pointer.json` | Case 1: a pointer at the vendor's well-known naming its primary on its API host and its public mirror on a status platform. Validated as a feed. |
| `delivery/primary-feed.json` | Case 1: the primary at `https://api.telephony.example/openfyi`, without a credential: public notices. |
| `delivery/primary-feed-credentialed.json` | The same primary with the integration's credential: the superset, public notices plus a cohort (segment) notice. Validate with `--scoped`. |
| `delivery/mirror-feed.json` | Case 1: the public mirror on the status platform (`role: "mirror"`), public notices only, the same ids and revisions as in the primary, signed with the vendor's key. |
| `delivery/dns-txt.txt` | The case 1 `_openfyi` DNS TXT record, naming the mirror and pinning the key. Parsed in the tests. |
| `delivery/pointer-hosted.json` | Case 2: a pointer naming the hosted feed, for a vendor that cannot run a primary. |
| `delivery/dns-txt-hosted.txt` | The case 2 DNS TXT record of a DNS-only vendor (`feed=`), pinning the key. |
| `delivery/dns-only-hosted-feed.json` | Case 2: the hosted feed on the status platform (`role: "hosted"`), public notices only, whose key set is there too (`keys`) and trusted only through the `keys=` pin. |
| `matching/deprecation-parameter.json` | Incubating: a deprecation whose `affects[].uses` names the endpoint, parameter and values it concerns. |
| `relevance/public-release.json` | Incubating: a public release with general `relevance`: use cases and `not_for`, with signals. |
| `relevance/account-release.json` | Incubating: the same release for one customer, an account-scoped announcement that `refines` it, with a stated goal and an inferred use case. |
| `receiver/` | The receiver policy and criticality map (YAML), verbatim from the spec. Not validated. |
| `invalid/` | Documents a validator must **reject** (errors), each with its reason in `MANIFEST.json`. |
| `warnings/` | Documents that are **valid** but must produce one specific warning (v0.6 SHOULDs), each in its own `MANIFEST.json`. They exit 0, and fail under `--strict`. |

The numbered examples, both feeds, the three messages and `keys/` are copied exactly from the v0.6 release. Their signatures are real: `npx fyi-validate --verify examples/keys/test-keys.jwks.json examples/*.json` verifies every one (the unsigned minimal notice is reported as a warning). All names are placeholders (`*.example`).

Validating the invalid folder prints FAIL lines on purpose:

```bash
npx fyi-validate examples/invalid/
npx fyi-validate examples/warnings/            # PASS with warnings, exit 0
npx fyi-validate --strict examples/warnings/   # exit 1
```
