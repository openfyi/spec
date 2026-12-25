# FYI: For Your Integrations

**Vendors publish notices. Your agents decide.**

**One feed per vendor, in JSON, at a predictable URL, that your agents subscribe to.** The URL is https://VENDOR-DOMAIN/.well-known/openfyi, and the feed is a [JSON Feed](https://www.jsonfeed.org/version/1.1/) with one typed notice in each item. No new protocol: a static file is enough. Email, webhooks and RSS copies only point to the feed, because notices scattered over many channels are the mess FYI exists to end.

"Just use RSS"? This is a feed. A JSON Feed opens in a feed reader, and the typed notices ride inside it.

**A starting point, not the final word.** FYI is a v0.6 draft for the community to build the standard from. Help shape it in [Discussions](https://github.com/openfyi/spec/discussions).

FYI is a small JSON format for vendor change notices. A vendor publishes one typed notice per change (a deprecation, a price change, a maintenance window, a new model, an expiring credential) for the integrations and agents that depend on it, and for the people who run them. Each notice says what changed, how much it matters and by when, in fields a program can read without parsing prose.

> **Status: v0.6 draft, request for comments.** Nothing is final until 1.0, and any release may break. Please read it, try it, and tell us what is wrong. See [How to give feedback](#how-to-give-feedback).

## Quick start: publish in 5 minutes

**1. Write a notice.** This is a whole notice: the ten required fields plus `subject`, which every notice should carry ([examples/00-minimal-notice.json](examples/00-minimal-notice.json)).

```json
{
  "fyi": "0.6",
  "id": "2027-01-10-acme-2-ga",
  "revision": 1,
  "vendor": {
    "id": "acme.example"
  },
  "type": "release",
  "subject": {
    "kind": "model",
    "id": "acme-2"
  },
  "severity": "info",
  "status": "active",
  "title": "Model acme-2 is generally available on the inference API",
  "summary": "acme-2 is available to all accounts at the same price as acme-1.",
  "published_at": "2027-01-10T17:00:00Z"
}
```

Left out, `scope` means public, `origin` means the vendor itself, `updated_at` equals `published_at`, `lang` is English, and there is no requirement and no ack.

**2. Put your notices in a JSON Feed** ([examples/09-minimal-feed.json](examples/09-minimal-feed.json)). One item per notice, with the notice itself in the item's _openfyi key:

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Yourcompany notices",
  "feed_url": "https://yourcompany.com/.well-known/openfyi",
  "_openfyi": { "fyi": "0.6", "vendor": { "id": "yourcompany.com" } },
  "items": [ { "id": "...", "content_text": "...", "_openfyi": { ...the notice... } } ]
}
```

**3. Serve it** at `https://yourcompany.com/.well-known/openfyi` as `application/feed+json`. A static file is enough (receivers read it as JSON even when a static host cannot set the content type). That is conformance level **L0 Publish**. openfyi.org does it too: [openfyi.org/.well-known/openfyi](https://openfyi.org/.well-known/openfyi).

**4. Tell integrators where it is.** Send `Link: <https://yourcompany.com/.well-known/openfyi>; rel="openfyi https://openfyi.org/rel/feed"` on API responses, and put the URL in your docs, CLI and MCP server metadata, so an agent that sets up your integration can subscribe. Customer-specific notices come from the same URL when the caller sends its API credential ([Scoped Access](spec/profiles/scoped-access.md)). A webhook doorbell, an RSS copy and email are optional extras that point to the feed ([Delivery](spec/profiles/delivery.md)).

**5. Check it.** The validator is not on npm yet; run it from a clone of this repository (Node 20 or newer):

```bash
git clone https://github.com/openfyi/spec.git && cd spec
npm install
npx fyi-validate path/to/openfyi            # errors fail (exit 1); warnings are advice (exit 0)
npx fyi-validate --strict path/to/openfyi   # warnings fail too; notes such as unsigned never do
```

Once it is live, fetch the URL with a plain script too, not only a browser: some CDNs block programs by default, and you may not notice ([how to test it](spec/profiles/delivery.md#let-programs-in)).

**6. Sign when you are ready** (**L1 Signed**, [Signing and Trust profile](spec/profiles/signing-and-trust.md)). The trust rule: **unsigned or unverified notices never trigger automated actions.** A receiver may store, show and digest anything, but acts automatically only on a signature that verifies, and only where its own policy already allows that action: a signature proves who sent a notice, not that acting on it is right. Receivers: when an agent or harness sets up a third-party integration, it should subscribe to that vendor's feed, flag integrations that have none, and triage every notice with a person in the loop.

Already have a changelog? From the same clone, `npx fyi-from-feed changelog.rss --vendor yourcompany.com` turns RSS or Atom into a first draft, marked for review, and `npx fyi-to-rss` goes the other way: an RSS or Atom copy of your feed for people.

## Why vendors publish

- **Fewer surprises, fewer tickets.** Integrations and agents learn about a deprecation, a price change or a maintenance window from the vendor, in time, instead of from a failed call.
- **Reach the systems that never read email.** One payload can reach every customer integration and agent that follows your notices, plus the people who run them.
- **A record that customers were told.** Signed notices with dates and revisions show what was announced and when.

Coming from v0.5? The changes are in [docs/CHANGELOG.md](docs/CHANGELOG.md). The one that breaks code: `misdirected` is no longer an ack status; send a misdirected report instead.

## Try the repository

```bash
npm install
npm test                                              # examples, error and warning cases, signing vectors, registry, converter
npx fyi-validate examples/*.json                      # every example passes
npx fyi-validate --verify examples/keys/test-keys.jwks.json examples/*.json   # every signature verifies (test keys)
npx fyi-validate --digest examples/03-auth-change-account-ack-required.json
npx fyi-validate examples/invalid/                    # FAIL lines are expected: these break a MUST
npx fyi-validate examples/warnings/                   # PASS with warnings: these miss a SHOULD
```

## The spec: a core plus profiles

| Part | Status | What it covers |
|---|---|---|
| [Core](spec/core.md) | Stable | The notice object, types, severity and deadlines, the feed, conformance, extensibility |
| [Signing and Trust](spec/profiles/signing-and-trust.md) | Stable | Keys, detached signatures over canonical JSON, trust tiers, rotation and compromise, severity policy |
| [Delivery](spec/profiles/delivery.md) | Stable | The feed in detail, finding it, hosting (a primary on the vendor's domain, a public mirror, or a hosted feed for a DNS-only vendor), the webhook doorbell, how email and MCP point to it |
| [Scoped Access](spec/profiles/scoped-access.md) | Stable | Customer, segment, account and partner notices from the same feed, with a credential |
| [Usage and Account notices](spec/profiles/usage-and-account.md) | Stable | Balances, thresholds, exhaustion, auto-reload, account status |
| [Receiver Safety](spec/profiles/receiver-safety.md) | Stable guidance (non-normative, FYI-RSP) | Prompt-injection defenses and receiver policy |
| [Vocabularies and registry](spec/vocabularies.md) | | Every field, every vocabulary and its fallback, payloads by type, the registry process, versioning |
| [Implementation brief](spec/implementation-brief.md) | | A build brief for coding agents |

Incubating, not part of v0.6 conformance: [Ack and Proof](incubating/ack-and-proof.md), [Relays, Aggregators and Observers](incubating/relays-and-aggregators.md), [Commerce](incubating/commerce.md), [Matching](incubating/matching.md) and [Relevance](incubating/relevance.md), in [incubating/](incubating/).

The same text on one page: [spec/fyi-v0.6.md](spec/fyi-v0.6.md). Earlier drafts: [spec/archive/](spec/archive/) (v0.4, v0.5).

## What is in this repository

| Path | What it is |
|---|---|
| [spec/](spec/) | The specification, as above |
| [schema/](schema/) | JSON Schema (2020-12) for the notice, the feed, the doorbell, the ack, the ack response and the misdirected report, verbatim from v0.6 |
| [examples/](examples/) | The v0.6 examples with real signatures and their test keys; [invalid/](examples/invalid/) (must be rejected) and [warnings/](examples/warnings/) (valid, must warn) |
| [test-vectors/signing/](test-vectors/signing/) | Canonical bytes, digests and signatures with published test-only keys, plus tampered cases that must fail |
| [registry/](registry/) | Machine-readable snapshot of the vocabularies |
| [tools/validate](tools/validate/) | `fyi-validate`: errors vs warnings, `--strict`, `--digest`, `--verify` |
| [tools/from-feed](tools/from-feed/) | `fyi-from-feed`: RSS or Atom changelog to an unsigned L0 feed marked for review; `fyi-to-rss` makes RSS or Atom copies of a feed |
| [site/](site/) | The source of openfyi.org, with its own FYI feed at [site/.well-known/openfyi](site/.well-known/openfyi) |
| [tools/site/](tools/site/) | Builds what openfyi.org serves (`npm run build:site`): the pages, the schemas and registry, and the spec as markdown at `/spec/0.6/` |
| [tools/build-spec.mjs](tools/build-spec.mjs) | Builds [spec/fyi-v0.6.md](spec/fyi-v0.6.md) from the split files (`npm run build:spec`) |
| [docs/](docs/) | [CHANGELOG](docs/CHANGELOG.md), [RATIONALE](docs/RATIONALE.md), [open questions](docs/OPEN_QUESTIONS.md), [notes from this build](docs/SPEC_NOTES_v0.6.md) |
| [CLAUDE.md](CLAUDE.md) | Exact steps for Claude Code to take the repository live and to push later updates |
| [GOVERNANCE.md](GOVERNANCE.md) | Who decides, and how the registry and the spec change |
| [IMPLEMENTATIONS.md](IMPLEMENTATIONS.md) | Who is building with FYI |

## Links

- Core spec: [spec/core.md](spec/core.md)
- Site: https://openfyi.org
- GitHub: https://github.com/openfyi/spec
- Discussions: https://github.com/openfyi/spec/discussions
- Issues: https://github.com/openfyi/spec/issues

## How to give feedback

This is a request for comments. Feedback is the point of publishing it now.

- **Questions, ideas, "I tried it and..."**: [Discussions](https://github.com/openfyi/spec/discussions).
- **A concrete problem or a suggested change to the spec, schema or tools**: [open an issue](https://github.com/openfyi/spec/issues/new/choose) with the feedback template.
- **A new type, action, consequence or other vocabulary value**: use the vocabulary proposal template. The process is in [CONTRIBUTING.md](CONTRIBUTING.md).
- **The open questions** the spec lists are in [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md), one per issue. Weigh in there.
- **If you build something**, tell us in Discussions and send a pull request adding it to [IMPLEMENTATIONS.md](IMPLEMENTATIONS.md).

## Governance and licenses

Initiated by Lincoln Murphy. Stewarded by Sixteen Ventures LLC (dba [Streta](https://streta.ai)). The steward holds openfyi.org. The intent is to move to neutral governance if adoption grows. See [GOVERNANCE.md](GOVERNANCE.md).

The repository uses two licenses, split by what a thing is:

| What | License | File |
|---|---|---|
| The specification and documentation: `spec/`, `docs/`, and the Markdown files at the root and in other folders | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [LICENSE-CC-BY-4.0](LICENSE-CC-BY-4.0) |
| Code and machine-readable artifacts: `tools/`, `schema/`, `examples/`, `test-vectors/`, `registry/*.json`, `.github/` and the markup and styles under `site/` | [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) | [LICENSE](LICENSE) |

In short: you may implement the spec, copy the schemas into your product, and quote the spec, as long as you give credit for the spec text. Nobody needs permission to implement FYI.
