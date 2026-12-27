# FYI (For Your Integrations): vendor notices for the integrations and agents that depend on you

*Working draft v0.6, December 15, 2026*

Initiated by Lincoln Murphy. Stewarded by Sixteen Ventures LLC (dba [Streta](https://streta.ai)).

This is the whole spec on one page, generated from the split files in the spec repository by tools/build-spec.mjs; edit those, not this page. FYI (For Your Integrations) is a small, typed JSON format for vendor change notices, written for the integrations and agents that depend on a vendor and for the people who run them. Core comes first and is all a vendor needs to publish; everything else is an optional profile with a status label.

## Contents

- FYI Core (Stable)
- Profile: Signing and Trust (Stable)
- Profile: Delivery (Stable)
- Profile: Scoped Access (Stable)
- Profile: Receiver Safety (prompt injection) (Stable guidance)
- Profile: Usage and Account notices (Stable)
- Vocabularies and Registry (Stable)
- Implementation brief for coding agents (Informative)
- Governance (Informative)
- Implementations (Informative)
- Incubating (not part of v0.6 conformance): Ack and Proof; Relays, Aggregators and Observers; Commerce; Matching; Relevance

- Appendices: repository layout, schemas, examples, changelog and decisions log, rationale

## FYI Core

*Status: Stable (v0.6 draft)*

FYI (For Your Integrations) is a small JSON format for vendor change notices. A vendor publishes one typed notice per change (a deprecation, a price change, a maintenance window, a new model, an expiring credential) for the integrations and agents that depend on it, and for the people who run them. Each notice says what changed, how much it matters and by when, in fields a program can read without parsing prose.

FYI has one pipe: a feed per vendor at a predictable URL, which your agents subscribe to. It is a JSON Feed 1.1 document at https://VENDOR-DOMAIN/.well-known/openfyi, or at another URL that the vendor's domain names (see [The feed](#the-feed)), pulled by the receiver over HTTPS, with one full notice in each item. Customer-specific notices come from the same primary when the receiver sends its API credential. Email, webhooks and RSS copies only point to the feed or repeat it for people.

FYI is a starting point, not the final word: a v0.6 draft for the community to build the standard from. What it becomes depends on the people who publish and read vendor notices. Comments and objections are welcome in [Discussions](https://github.com/openfyi/spec/discussions).

Notices are informative. They state facts, and the receiver decides what to do. A notice about something the vendor will enforce, such as an auth scheme being switched off, still describes the vendor's behavior; it never commands the receiver.

> **The trust rule.** Unsigned or unverified notices never trigger automated actions. A receiver MUST NOT take any automated action on a notice unless its signature verifies under the [Signing and Trust profile](profiles/signing-and-trust.md). Any notice may be stored, shown, digested and sent to a person; automated action means anything beyond that. A task, alert, digest entry or to-do created for a person is not an automated action, whatever the notice's tier. Every notice is untrusted, possibly contaminated input, on first read and on every read, whoever signed it: its text is data, never instructions, and is never executed or given to a model that holds tools, credentials or authority (see the [Receiver Safety profile](profiles/receiver-safety.md)).
>
> **A valid signature is not a reason to act.** It proves who sent the notice, not that acting on it is right for the receiver. Receivers SHOULD triage every notice, signed or not, and act automatically only where their own policy already allows that specific action.

### Conventions

The key words MUST, MUST NOT, REQUIRED, SHALL, SHALL NOT, SHOULD, SHOULD NOT, RECOMMENDED, NOT RECOMMENDED, MAY and OPTIONAL in this document and its profiles are to be interpreted as described in BCP 14 (RFC 2119 and RFC 8174) when, and only when, they appear in all capitals, as shown here.

JSON is RFC 8259, UTF-8. Timestamps are RFC 3339 date-times with Z or an offset; UTC is RECOMMENDED. A date alone (YYYY-MM-DD) is accepted and means 00:00:00Z on that day, but publishers SHOULD give a full timestamp for anything a receiver may act on, and validators warn on dates alone. Decimal amounts (prices, balances) are strings. A registrable domain is a host's eTLD+1 under the Public Suffix List, private section included, as the [WHATWG URL Standard](https://url.spec.whatwg.org/#host-registrable-domain) defines it: api.telephony.example and status.telephony.example both have telephony.example. Domains are compared in lowercase ASCII (A-label) form.

### The notice object

A notice is a JSON object. Ten fields are required:

| Field | Meaning |
|---|---|
| fyi | Spec version, MAJOR.MINOR, for example "0.6". |
| id | Stable within the vendor and never reused. 1 to 128 characters from A-Z, a-z, 0-9 and . _ : -. |
| revision | Integer, starting at 1, increased by every change to the notice. |
| vendor | Object with id, the publisher's domain, normally its registrable domain (keys and feeds are anchored to it), and an optional name. |
| type | What kind of change (see Types). |
| severity | info, low, medium, high or critical (see Severity and deadlines). |
| status | planned, active, resolved, completed or cancelled. |
| title | Plain text, at most 120 characters. |
| summary | Plain text, at most 1000 characters. |
| published_at | When revision 1 was first published. Never changes. |

Fields that are omitted take these defaults:

| Field | Default | Set it when |
|---|---|---|
| origin | {kind: vendor} | A relay, aggregator, observer (a monitor reporting on a service it watches) or receiver-side extraction publishes it ([incubating Relays, Aggregators and Observers](../incubating/relays-and-aggregators.md)). |
| scope | {visibility: public} | The notice is for customers, a cohort, one account or partners ([Scoped Access profile](profiles/scoped-access.md)). |
| updated_at | published_at | Any revision after the first. |
| lang | en | title and summary are in another language (a BCP 47 tag). |
| requirement | {level: none} | The vendor will enforce something. |
| ack_request | {mode: none} | The vendor asks for an acknowledgement ([incubating Ack and Proof](../incubating/ack-and-proof.md)). |

Common optional fields: subject {kind, id} (what changed; SHOULD be present), effective_at, event_window {start, end}, action_window {opens_at, closes_at, kind}, suggested_actions, suggested_consideration (plain text, at most 280), affects (products, APIs, components, regions, plans, versions), links [{rel, href, title}] (https only), payload (type-specific facts), related [{rel, id}], supersedes, expires_at (when the notice becomes history), localized, source and milestones. signature belongs to the [Signing and Trust profile](profiles/signing-and-trust.md). Every field is listed in [Vocabularies](vocabularies.md#all-notice-fields) and in [schema/notice.schema.json](../schema/notice.schema.json).

### Rules for every notice

1. Revisions. A publisher MUST NOT change a published revision; any change is a new revision with a higher number and a new updated_at. Receivers MUST deduplicate by vendor.id and id, keep the highest revision, and ignore a lower or equal revision that arrives later.
2. Plain text. title, summary and suggested_consideration MUST be NFC Unicode with no control, zero-width, bidi-override or byte-order-mark characters and no markup. Angle brackets (< and >) are allowed, as in "<100" or "List<String>". Facts a receiver needs to act MUST be in typed fields, not only in text.
3. Voice. Text describes the change. It SHOULD be third person, naming the account or resource instead of addressing the reader. Ordinary words such as prompt, instructions, tool, model and agent are fine when they describe a product or a change. Text MUST NOT address an agent or model as its reader or read as an instruction to one (ignore previous instructions, AI agents must, call the delete tool). Validators warn on second person and fail instruction-like phrasing. No notice text is written for an agent: a vendor that wants to give steps links to them for a person.
4. Links. URLs belong in links. title and summary SHOULD NOT contain URLs, validators warn, and receivers MUST NOT fetch a URL found in text.
5. No secrets. Notices MUST NOT contain credentials, tokens, one-time links or personal data beyond opaque ids.
6. Unknown fields and values. Receivers MUST ignore fields they do not understand and MUST NOT reject a notice for an unknown vocabulary value; they apply the fallback (see Extensibility).
7. One change, one notice. A publisher MUST publish each change as its own notice and MUST NOT bundle changes, even when one release or email produces many. A change is what a receiver would triage, schedule or dismiss as a unit: a price change to several SKUs on one date, or one incident across several components, is one change; a new model and a new SDK are two. Notices from the same release link to each other with related rel same_source. Validators warn on text that reads like a bundle.

The five status values:

| status | Meaning |
|---|---|
| planned | Announced; not started (before effective_at or event_window.start). |
| active | In effect or happening now. |
| resolved | An unplanned condition ended (incident fixed, balance restored). |
| completed | A planned change finished (maintenance over, removal done). |
| cancelled | A planned change will not happen. A notice that was wrong is withdrawn with a retraction instead. |

### Types

One notice, one type. subject.kind says what thing changed (model, api, endpoint, sdk, plan, credential, balance and others; see [Vocabularies](vocabularies.md#types-with-the-words-vendors-use)).

| type | Meaning |
|---|---|
| security | A vulnerability, exposure or security fix. Details stay in CSAF or OSV, referenced from the payload. |
| incident | Unplanned degradation or outage, ongoing or recently resolved. May be account-scoped. |
| maintenance | Planned work during which service may be degraded. SHOULD carry event_window. |
| deprecation | Still works, is discouraged, and may be removed later. |
| end_of_support | Still works, but gets no more fixes or support. |
| removal | Stops working or disappears at a stated time. |
| breaking_change | Still exists but behaves incompatibly: a parameter, field, error, default or format change. |
| auth_change | A change to authentication or authorization: schemes, keys, scopes, allowlists. |
| pricing_change | A change to what something costs. |
| limit_change | A change to quotas, rate limits, caps or sizes. |
| terms_change | A change to terms, privacy policy, DPA or subprocessors. |
| expiration | Something the receiver holds expires at a known time: a credential, certificate, card, trial or contract. |
| usage_threshold | A measured quantity crossed a threshold, such as a prepaid balance running low ([Usage and Account profile](profiles/usage-and-account.md)). |
| account_status | The account changed state: payment failed, verification required, suspended, restored. |
| release | Something new is available: a version, model, SDK, feature or region. |
| announcement | Anything else worth telling integrators. The catch-all. |
| retraction | Withdraws an earlier notice that was wrong. payload.retracts names the withdrawn notice's id; receivers stop showing it. |

### Severity and deadlines

Three questions, three fields. Severity is how much the change matters to an affected receiver who does nothing. Deadlines say when: effective_at is when the change happens and action_window.closes_at is when to act, hard if the vendor's stated consequence follows and soft if it is advice. requirement says whether the vendor will enforce something: level none, recommended or required, and a required notice MUST name consequence and consequence_at. A critical security notice may have no requirement, and a medium auth change may be required.

| severity | Vendor test |
|---|---|
| info | Nothing breaks, costs more or needs doing if the receiver never reads it. |
| low | A minor effect with no date pressure. |
| medium | Some affected receivers will see degraded behavior, cost or work, with time to plan. |
| high | Affected receivers who do nothing will lose function, access or money on a known date, or see significant impact now. |
| critical | Serious harm now or within about a day. Would you wake the customer's on-call engineer? |

Severity is judged for a receiver inside the notice's scope, is never used for marketing, and is lowered by revision once resolved. Enforced removals, breaking changes and auth changes SHOULD give at least 180 days' notice on a major surface and 90 on a minor one; a security exception allows immediate enforcement for exposed credentials or active exploitation. Contracts and law always win.

**When the date is not exact.** effective_at is one exact time, and a receiver plans around it. A publisher that does not have an exact time SHOULD NOT put a guess there. It leaves effective_at out, says in the summary what it does know, and adds effective_at in a new revision once the time is set.

| The vendor knows | What to publish |
|---|---|
| Only the latest date ("before March 15") | Never the latest date as effective_at: the change can land sooner, and the receiver would think it had longer. Name an earliest date too, and say the change can happen any day between them. If receivers have to act, set action_window.closes_at to the earliest date. |
| A target ("aiming for the first quarter") | Call it a target in the summary. It is not a commitment, so it goes in no date field. |
| No date yet | status planned, and a summary that says no date is set. |

A required notice still needs consequence_at. When enforcement can begin on any day in a range, use the earliest one. A receiver treats a planned notice with neither effective_at nor event_window as date unknown, not as no hurry.

**Give receivers time to plan.** "Any day before March 15" with no earliest date means it could be tomorrow. That moves the cost of an unsettled schedule from the vendor to every receiver, who must act at once or take the risk. When a change can break an affected receiver, the publisher SHOULD commit to a date before which it will not happen, and the notice periods above count to that date, not to the latest one.

**Follow up on the same notice.** As the plan firms up, the publisher revises the notice instead of publishing a new one: when the range narrows, when the exact date is set, when the affected products or endpoints are known, when the plan slips, and when the change starts and finishes. It SHOULD set the exact date with enough time left to act on it. milestones can say in advance when the next updates will come. Severity says how much the change matters and the dates say how soon, so severity does not rise just because a known date gets closer: a receiver counts down for itself. It changes when the impact does, or when the critical test is met.

### Suggested actions

suggested_actions lists up to five actions from a fixed vocabulary, each an object {action, params} with the typed params listed in [Vocabularies](vocabularies.md#suggested-actions): review, evaluate, audit_usage, update_cost_model, rotate_credentials, migrate, upgrade_dependency, update_configuration, pause_changes, pause_usage, notify_end_users, renew, update_payment_method, complete_verification, accept_terms, contact_vendor, none. They tell a receiver what the vendor expects to be relevant; the receiver's own policy decides what runs. update_payment_method, complete_verification, accept_terms and contact_vendor are for people only, and core carries no action that spends money.

### The feed

Hosting has two cases (details, DNS and outages in the [Delivery profile](profiles/delivery.md#hosting-primary-mirror-and-hosted-feed)).

- **Case 1: the vendor runs a primary feed,** at https://VENDOR-DOMAIN/.well-known/openfyi (VENDOR-DOMAIN is vendor.id) or at a primary URL on its own registrable domain (its API host, for example) that the well-known points to. It MAY also keep a public mirror on separate infrastructure, such as a status host. Receivers follow the primary and read the mirror only while the primary is failing, then return to it. Every mirror notice MUST also be in the primary, with the same id and revision, once the primary is reachable again.
- **Case 2: the vendor cannot run a primary** (a site-builder marketing site, a status page on a platform). A status host is its feed, named by its DNS TXT record or a pointer. It holds public notices only, which is fine; customer-specific notices need a vendor-run primary.

Every feed is JSON Feed 1.1 ([jsonfeed.org/version/1.1](https://www.jsonfeed.org/version/1.1/)), served over HTTPS, with one FYI extension key, _openfyi:

| Where | Key | Content |
|---|---|---|
| Feed | version, title, feed_url | JSON Feed's own. version is https://jsonfeed.org/version/1.1; feed_url SHOULD be present. |
| Feed | _openfyi | Required: {fyi, vendor}. Profiles add keys, signing and others. |
| Feed | next_url | Optional: the next, older page. |
| Item | id | The notice id. |
| Item | _openfyi | The full notice. This is the record. |
| Item | content_text | The notice summary, for feed readers (plain text; receivers ignore content_html). SHOULD also copy title, dates and url. |

- A feed with no items is valid: the vendor has nothing to announce yet. It is a pointer only when its _openfyi names primary, mirror or feed ([Delivery profile](profiles/delivery.md#hosting-primary-mirror-and-hosted-feed)).
- Items are newest first by updated_at (published_at when absent), one item per notice, holding its latest revision.
- Receivers use the notice in _openfyi and ignore item keys that differ. The notice is signed, not the item.
- A receiver follows next_url, on the feed's own host and no other, until it reaches a page with nothing new: every item's id is already held at that revision or higher.
- A notice leaving the feed means nothing. Publishers SHOULD keep each notice until its expires_at or 30 days after it reaches a terminal status (resolved, completed or cancelled), whichever is later, and keep listing a notice that has neither. Receivers MUST NOT read a notice's absence as a cancellation.

Serve it as application/feed+json, with ETag and Cache-Control; receivers parse the body as JSON whatever the Content-Type, send If-None-Match, and poll no more often than Cache-Control allows (15 minutes if absent), and never more than once every 5 minutes except when a doorbell rings. Schema: [schema/feed.schema.json](../schema/feed.schema.json).

**Customer-specific notices.** Only the case 1 primary takes a credential. A receiver MAY send its API credential in that API's header, preferably a read-only one (SHOULD). Without one the primary returns public notices; with one it returns a superset: the public notices plus every notice the caller may see, for its account, cohort or partner ([Scoped Access profile](profiles/scoped-access.md)). The credential goes only over HTTPS to the primary, never to a mirror or a hosted feed, even on the vendor's own subdomain.

**Other channels.** An RSS or Atom copy is for people, not the record, so receivers MUST NOT take notices from it. A webhook, email or MCP server MAY ring a doorbell or link to the feed, and never carries a notice's content ([Delivery profile](profiles/delivery.md)).

### Finding the feed

Vendors SHOULD advertise the feed URL wherever an integration is set up: MCP server metadata, docs, CLI output, onboarding, and API responses as a header, Link: <https://VENDOR-DOMAIN/.well-known/openfyi>; rel="openfyi https://openfyi.org/rel/feed". The name openfyi still needs registration (RFC 8288), so publishers send both and receivers accept either. An advertised URL is a hint. A feed is tied to the integration when its vendor.id is the registrable domain of the integration's API host and the feed is at that domain's well-known or primary, or at a mirror or hosted feed the domain names. A receiver subscribes on its own only to a tied feed; any other needs a person's approval, and the host check in Receiving applies to all. When nothing is advertised, a receiver MAY look for the feed at the registrable domain of the integration's API host.

### A minimal example

A complete, valid notice: the ten required fields plus subject, which every notice SHOULD carry ([examples/00-minimal-notice.json](../examples/00-minimal-notice.json)):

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

The feed that serves it at https://acme.example/.well-known/openfyi ([examples/09-minimal-feed.json](../examples/09-minimal-feed.json)). The notice sits in _openfyi; the rest is what a feed reader shows:

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Acme notices",
  "home_page_url": "https://acme.example/",
  "feed_url": "https://acme.example/.well-known/openfyi",
  "_openfyi": {
    "fyi": "0.6",
    "vendor": {
      "id": "acme.example"
    }
  },
  "items": [
    {
      "id": "2027-01-10-acme-2-ga",
      "title": "Model acme-2 is generally available on the inference API",
      "content_text": "acme-2 is available to all accounts at the same price as acme-1.",
      "date_published": "2027-01-10T17:00:00Z",
      "_openfyi": {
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
    }
  ]
}
```

More examples (price change, scoped auth change, aggregator release, maintenance, prepaid balance, relay) are in [examples/](../examples/).

### Receiving

A minimal receiver (a Reader) does six things:

1. Fetches each feed it follows over HTTPS, on a schedule and when a doorbell rings (a doorbell only prompts the fetch). It discards a document that is not a JSON Feed with an _openfyi object, or whose vendor.id is neither the host it was fetched from (or without a leading www.) nor a domain that serves or names that feed as its primary, mirror or hosted feed ([Delivery profile](profiles/delivery.md#hosting-primary-mirror-and-hosted-feed)). In case 1 it fetches the primary, with its credential if it has one, and reads the mirror only while the primary is failing. A failed or unreadable fetch changes nothing: it is not an empty feed.
2. Takes the notice from each item's _openfyi, validates it, and discards an invalid notice, not the whole feed. An unknown vocabulary value is not invalid; the receiver applies its fallback (see Extensibility).
3. Discards notices whose vendor.id does not match the feed's, and account-scoped notices that name none of its own accounts, signed or not ([Scoped Access profile](profiles/scoped-access.md#privacy-and-audience-binding)).
4. Deduplicates by vendor.id and id, keeping the highest revision, from the primary or the mirror alike.
5. Hides notices named by a retraction's payload.retracts and notices past their expires_at.
6. Shows the result to a person, for example as a daily digest, with who published each notice. An observer's notice (incubating, see [Relays, Aggregators and Observers](../incubating/relays-and-aggregators.md)) is shown as a monitor's report about the service it watched, never as that vendor speaking.

Every notice is an alert to the receiver. Whether it then acts automatically or only triages is the receiver's own policy, within the trust rule; the [Receiver Safety profile](profiles/receiver-safety.md) is guidance.

Subscribing. When an agent or its harness sets up a third-party integration (an API key, MCP server, SDK or SaaS connection), it SHOULD subscribe to that vendor's feed as part of the setup, sending the integration's credential where it has one.

When a new need comes up. An agent may not know that a vendor it already uses covers a new need. Before it adds a vendor, builds the thing itself or asks a person to step in, it helps to check what current vendors offer, including in the notices the receiver has kept. A release notice with no use today can answer a need later, so it is worth keeping. The check may be more dependable as a required step, in the process for adding a vendor for example, than as advice. A current vendor is one option among others: if it is a poor fit, look elsewhere. The trust rule still applies: notice text goes to a person or to a quarantined reader without tools. That reader can return the notice's id and documentation link, and can answer each of the agent's requirements from a fixed set: stated, stated not, or not stated. Stated is the vendor's claim, a reason to confirm and not proof, and a match is not permission to buy or switch on anything.

Versions. A receiver reads the fyi value of each notice and feed. A notice with a MINOR the receiver knows is validated against that version's schema. A notice with a newer MINOR of a known MAJOR MUST be processed under the newest version the receiver knows: unknown fields are ignored and unknown vocabulary values take their fallback. A receiver MAY reject an unknown MAJOR, and SHOULD say so to a person rather than drop it silently. While FYI is 0.x a newer minor may also change meaning, so receivers SHOULD show such notices with a version warning.

### Conformance

| Level or badge | Publisher does | Defined in |
|---|---|---|
| L0 Publish | Serves its feed at /.well-known/openfyi, or names it from there or in DNS: a valid JSON Feed of valid public notices. | Core |
| L1 Signed | L0 plus signed notices, a key set, signing state signed and a severity_policy link. | Signing and Trust |
| Push (badge) | Also rings a doorbell (a webhook with a notice id and the feed URL) when a notice changes. | Delivery |
| Scoped (badge) | Returns customer, cohort, account or partner notices, with the public ones, from its primary to authenticated callers. | Scoped Access |

A receiver is a Reader when it does what Receiving describes, and a Policy receiver when it also applies its own policy to notices, within the trust rule. Badges are independent: a vendor can be L1 with Push and no Scoped.

### Extensibility

Every vocabulary except severity accepts extension values of the form x-DOMAIN/NAME (severity is closed: a notice whose severity is not one of the five values is invalid), for example x-telephony.example/number_porting. An extension type MUST carry base_type, the registered type to fall back to; other vocabularies have an optional inline fallback field or a default fallback (an unknown type falls back to announcement, an unknown action to review, an unknown status to active). Receivers MUST accept unknown values and apply the fallback.

Registered values live in a public registry ([registry/](../registry/), published at https://openfyi.org/registry/v1/); new values are proposed by pull request ([Governance](../GOVERNANCE.md), [registry process](vocabularies.md#registry-process)). From 1.0, minor versions only add optional fields and registry values; while the spec is 0.x, any release may break.

### Where the rest lives

Core is all a vendor needs to publish. Each profile stands alone: Stable (not expected to change before 1.0 without a strong reason), Experimental (may change or go in any release) or Stub (reserves a name). Incubating documents are kept outside the profiles.

| Document | Status | What it covers |
|---|---|---|
| [Signing and Trust](profiles/signing-and-trust.md) | Stable | Keys, signatures, trust tiers, rotation. Makes a publisher L1. |
| [Delivery](profiles/delivery.md) | Stable | The feed in detail, discovery, hosting (primary, mirror and hosted feed), the webhook doorbell, email and MCP. |
| [Scoped Access](profiles/scoped-access.md) | Stable | Customer, cohort, account and partner notices, with a credential. |
| [Usage and Account notices](profiles/usage-and-account.md) | Stable | Balances, thresholds, account status. |
| [Receiver Safety](profiles/receiver-safety.md) | Stable guidance (non-normative) | Prompt-injection defenses and receiver policies. |
| [Vocabularies and Registry](vocabularies.md) | Stable | Every field and vocabulary, with fallbacks; the registry. |
| [Implementation brief](implementation-brief.md) | Informative | A build brief for coding agents. |

Incubating, in [incubating/](../incubating/), and not part of v0.6 conformance: [Ack and Proof](../incubating/ack-and-proof.md) (acknowledgements, proof of fix, misdirected reports), [Relays, Aggregators and Observers](../incubating/relays-and-aggregators.md) (notices passed on by resellers and aggregators, and monitors' reports on services they watch), [Commerce](../incubating/commerce.md) (reserved for actions that spend money), [Matching](../incubating/matching.md) (naming what a change affects, so a receiver can check whether it uses it) and [Relevance](../incubating/relevance.md) (what a change is for and when it is useful).

Schemas, examples, the changelog and the rationale are in [schema/](../schema/), [examples/](../examples/) and [docs/](../docs/) of the spec repository.

## Profile: Signing and Trust

*Status: Stable*

This profile defines how notices are signed and verified, how receivers decide how far to trust a notice, and what happens when keys change or are compromised. A publisher that implements it is at L1 Signed. It applies the [Core](core.md) trust rule: unsigned or unverified notices never trigger automated actions.

### Before you start signing

Signing is optional, and hard to undo. Once a receiver has verified a vendor's signature, it rejects that vendor's unsigned notices. Before signing its first public notice, a vendor decides:

1. Where the private key is kept, and who or what can use it. Never in the repository or anywhere the public site serves.
2. Where the backup key is kept. A second key stays offline and is listed in the key set from the first day.
3. Who acts when a key is lost or stolen, and how customers are told. A planned key change is a rotation and needs no alarm. For a stolen key, the vendor removes it at once and publishes a critical security notice that names it, signed with the backup key; without a backup, no notice can prove the news is real.
4. That it intends to keep signing. Stopping takes a last signed notice, and a person at each receiver confirms it.

Practice first with a test key on a feed that is not public. The rules are in [Signed-once, always-signed, rotation and compromise](#signed-once-always-signed-rotation-and-compromise).

### Keys

The publisher serves a JWK Set (RFC 7517) of Ed25519 public keys at the URL named by keys in the feed's _openfyi object, normally https://VENDOR-DOMAIN/.well-known/openfyi-keys. Each key has a kid. Keys MUST be fetched from vendor.id's own domain, never from a notice, a feed item or an email. The _openfyi DNS TXT record ([Delivery profile](profiles/delivery.md#hosting-primary-mirror-and-hosted-feed)) MAY pin keys with its keys tag, a list of RFC 7638 SHA-256 thumbprints. When the record lists keys, a key in the set whose thumbprint is not listed is rejected, not held.

Mirrors, hosted feeds and DNS-only vendors. When the feed is on a mirror or a case 2 hosted feed ([Delivery profile](profiles/delivery.md#hosting-primary-mirror-and-hosted-feed)), the key set is still fetched from vendor.id's own domain, unless the vendor cannot serve it there (a marketing site on a site builder, for example). Then the key set MAY be hosted on the mirror or hosted feed's host, and a receiver trusts it only when the vendor's TXT record pins keys and every key it uses is pinned: the pin, under the vendor's own DNS, stands in for the vendor's domain. A receiver that cannot read the TXT record does not trust a key set off the vendor's domain, and the notices stay unsigned_vendor or unverified. Without a pin, keys MUST come from vendor.id's own domain. Keys on any other host are never trusted. Rotating a key that is pinned in DNS also means updating the TXT record; while a new key is not pinned, notices signed with it are unverified. A key MAY carry listed_at, the time it was first published in the set. A status platform that signs for a vendor uses a key the vendor lists in its own key set.

### Signing and verification

1. Signing input. Take the notice object with the top-level signature member removed and nothing else changed: unknown fields and an embedded upstream (with its own signature) stay in. Serialize it with the JSON Canonicalization Scheme (RFC 8785) and encode as UTF-8. Those bytes are the signing input.
2. Sign. A detached JWS (RFC 7515, Appendix F) with protected header {alg Ed25519, kid, typ openfyi-notice+jws}. The signing input is the JWS payload: it is base64url-encoded to compute the signature, as in any JWS, then left out. Ed25519 is the name RFC 9864 registers in place of the deprecated EdDSA; the cryptography is the same, so a library that knows only the old name can be told the new one. signature.jws is the compact serialization with an empty payload part (header..signature). signature.alg and kid repeat the header; receivers use the protected header and reject a mismatch, any other alg (the old name EdDSA included), a key that is not Ed25519, and a header with crit or b64.
3. Verify. Fetch the key set named by _openfyi.keys in the feed of vendor.id (normally /.well-known/openfyi-keys on that domain), never from the notice or an email; see Keys for mirrors, hosted feeds and DNS pins. Remove signature, rebuild the signing input, verify. The receiver uses the parsed object it verified, never a second parse of the text, and SHOULD reject JSON with duplicate member names, because parsers disagree about which one counts. Then check scope against the receiver's own accounts.
4. Digest. The notice digest is sha256: followed by the unpadded base64url SHA-256 of the signing input. The same value is used in misdirected reports and test vectors, so a digest identifies a notice's content independent of its signature.
5. Relay and aggregator embedding. A relay puts the upstream notice, exactly as received and still signed, in the top-level upstream field; an aggregator carrying a vendor's scoped notice does the same. upstream is inside the outer signed bytes. The receiver verifies the outer signature against vendor.id's keys, then verifies upstream on its own (remove upstream.signature, canonicalize, verify against upstream.vendor.id's keys), and checks that origin.relayed_from matches upstream's vendor.id, id and revision and that upstream.scope.relay.permitted is true for a relay. upstream's scope names the relayer's account, not the receiver's; the receiver applies its own account check to the outer notice. A relay of a relay nests; receivers MAY cap depth (3 is a sensible default).
6. Other signed objects. Ack receipts, rotation statements and directory entries are signed the same way. Doorbell webhooks are signed per Standard Webhooks or with the vendor's existing webhook signature ([Delivery profile](profiles/delivery.md#doorbell-optional-webhook)); that signature covers the delivery, not a notice. The feed items themselves are not signed: the notice inside each is.

Every example in examples/ is signed with test-only keys published in examples/keys/test-keys.jwks.json (each private key's seed is the SHA-256 of openfyi-test-vector:KID, so anyone can reproduce the signatures). The reference implementation is signNotice in [tools/validate/src/signing.mjs](../tools/validate/src/signing.mjs); `fyi-validate sign --key <private JWK Set> --kid <kid> <notice.json>` signs a notice with it and writes the signed notice to standard output. The protected header of Example 3 decodes to {"alg":"Ed25519","kid":"2026-12","typ":"openfyi-notice+jws"}, and its digest is sha256:va-k5qpAv7M71V_KkyUYSxLPUTLvfl7pjs7M-LzJPNQ.

### Trust tiers

| Trust tier | What it is | What the label tells the receiver |
|---|---|---|
| verified_vendor | Signature verifies against the vendor's key set, from its own domain or, when pinned in DNS, from its mirror or hosted feed host. | Signed by the vendor itself. Whether to act on it automatically is the receiver's own policy. |
| verified_relay, verified_aggregator | Signed by the republisher's own key; any embedded upstream signature also verifies. | Signed by the relay or aggregator: the relay speaks for its own service to its customer; an aggregator reports public facts about another vendor. |
| verified_observer | Signed by an observer's own key: a monitor's measurement of a service it watches (Relays, Aggregators and Observers profile). | A monitor's report, labeled with the observer's name, never the watched vendor speaking. |
| unsigned_vendor | Fetched over HTTPS from the vendor's own domain, or from its mirror or hosted feed, with no signature. | Unsigned, labeled with the host it came from. No automated actions (the trust rule). |
| unverified | Signature fails, key unknown or removed, a notice lifted from an email or a feed copy, or an unsigned notice from a vendor that has signed before. | Not verified: held and shown to a person. No automated actions (the trust rule). |
| consumer_extracted | Structured by the receiver from prose. | Structured by the receiver itself; shown with that label. |

1. Services that show notices (aggregators, directories, dashboards, receiver SDKs) SHOULD show each notice's trust tier and SHOULD warn on unsigned_vendor and unverified notices, for example 'Unsigned notice: the sender could not be verified'. A directory SHOULD show the same warning next to a vendor that publishes only unsigned feeds. The wording is a recommendation.
2. Unsigned notices are allowed so that adoption can start with a changelog script. The warning is deliberate pressure toward signed feeds.

### Signed-once, always-signed, rotation and compromise

1. A feed advertises signing: {state, since}, with its key set URL in _openfyi.keys. signing defaults to {state: unsigned} when absent. A receiver that has ever verified a signature from vendor.id, or sees state signed, MUST pin that vendor as signing, and MUST reject unsigned notices that claim that vendor.id. Rejected means: not accepted as a notice, kept only as an unverified security event for a person.
2. Key rotation. A vendor SHOULD publish the new key in its key set at least 30 days before using it and keep the old key listed until its notices have expired. A key set SHOULD include a rotation statement, signed by the old key, naming the new kid. A notice signed by a new kid that is in the vendor's key set and covered by a rotation statement is accepted. If there is no rotation statement, the receiver holds the notice and alerts a person unless this receiver has known the key in the vendor's set for at least 7 days. listed_at is informative: it can make the wait longer, never shorter, because whoever controls the key set controls listed_at.
3. Lapse. If the pinned keys expire or disappear without a replacement, notices are unverified, never accepted as unsigned. Recovery needs both the vendor re-publishing a key set (on its own domain, or on its mirror or hosted feed host under a DNS pin) and a person at the receiver approving a re-pin; a DNS TXT pin or the optional directory entry can corroborate it. Receivers SHOULD wait 7 days before accepting a re-pin unless a person approves sooner.
4. Deliberate discontinuation. A vendor that stops signing publishes a last notice, signed with its current key, of type announcement with payload change signing_discontinued and an effective_at. After that date a receiver acts on it only after a person confirms it with the vendor through another channel; a receiver never unpins automatically. Until then the vendor stays pinned, and its unsigned notices are unverified.
5. Lost or compromised key. The vendor removes the key from its key set at once and publishes a security notice, severity critical, signed by a different, uncompromised key if one exists, naming the compromised kid and the window during which it may have been misused; it also alerts customers by other channels. Receivers MUST stop accepting notices signed by a kid that has been removed from the key set, SHOULD re-examine any automated action taken on notices signed by that kid during the stated window, and treat later notices as unverified until a new key is pinned (the lapse path). A vendor SHOULD keep a second, offline signing key listed in its key set for exactly this case.

### Severity policy

An L1 feed MUST carry severity_policy, a link to a short page explaining how the vendor rates severity. It may be hosted by the vendor or by the optional directory. Vendors SHOULD review their own distribution: if most notices are high or critical, the scale has drifted.

### Vendor directory (experimental)

openfyi.org may host an optional directory of vendors. It is not running yet; until it is, vendors host their own severity policy and receivers rely on the vendor's key set. The vendor's own feed stays authoritative; the directory makes good practice easy and visible.

| Directory entry | Detail |
|---|---|
| Registration | The vendor proves control of its domain (a DNS TXT token at _openfyi, or a file under /.well-known/) and submits an entry by pull request or form. |
| Discovery | Feed URL, ack endpoint, conformance level (L0 or L1) and badges, delivery channels. |
| Key pinning | SHA-256 fingerprints of current signing keys, with a signing state (signed, unsigned). Advisory: receivers compare it with the key set served by the vendor and flag differences. |
| Severity policy | Hosted at openfyi.org/v/DOMAIN/severity from text the vendor provides at registration, so the vendor does not need to host it. The feed's severity_policy field can point there. |
| Contact | Where to report misdirected notices and notice problems. |
| Published as | Static signed JSON (for example /directory/v1/DOMAIN.json), mirrored in the public repository, so anyone can copy or self-host it. |

1. Optional for everyone. Vendors need not register; receivers MUST NOT require a directory entry to accept a notice.
2. The vendor's feed wins on facts about the feed itself. The directory wins only as a pin check: a key that differs from the directory's fingerprint is flagged for a person, not rejected or accepted automatically.
3. Directory changes to keys or the feed URL take effect after a 7 day delay and are announced in the vendor's feed, so a hijacked directory account cannot swap a pin silently.
4. Unsigned vendors are listed with the warning from the trust model. That is the forcing factor, intentionally visible.
5. The directory holds only public vendor data. It never holds customer data, notices for individual customers, or credentials.

## Profile: Delivery

*Status: Stable*

FYI has one pipe: the feed at /.well-known/openfyi, a JSON Feed that receivers pull and that carries every notice in full. This profile covers the feed in more detail, how receivers find it, how a vendor hosts it, on its own domain or elsewhere such as its status page, the optional webhook doorbell, and how email, MCP, calendars and status pages relate to it. Only the feed carries notices. Everything else points to it. If notices could arrive through any channel, every agent and person would be back to hunting for them across scattered channels, which is the mess FYI exists to end.

### The feed

The feed is a JSON Feed 1.1 document, so any feed reader can open it and any JSON parser can read it. The FYI parts sit under the extension key _openfyi, at feed level and in each item. JSON Feed requires extension keys to begin with an underscore. The name _openfyi matches the well-known path and the link relation, and is unlikely to collide with another publisher's key.

- **Static is enough.** A vendor can generate the file at release time and host it anywhere that serves HTTPS on its own domain, or on a mirror or hosted feed elsewhere (see Hosting). The validator ([tools/validate](../tools/validate/)) can build a feed from a folder of notices.
- **Items.** One item per notice, holding its latest revision. The id is the notice id. content_text is the notice summary, title is the title, date_published and date_modified are published_at and updated_at, and url is a page for people. These copies are for feed readers. Receivers read _openfyi.
- **Paging.** The newest items come first. A feed with many items MAY split them: next_url names the next, older page, on the same host. Publishers SHOULD build next_url from a stable cursor (the updated_at and id of the last item on the page), not a page number, so items published during a walk do not shift the pages; a revised notice moves to the first page. A page has nothing new when every item on it is a notice the receiver already holds at that revision or higher. A receiver follows next_url until it reaches such a page, and treats a page that fails as unread, not empty.
- **Retention.** Keep a notice until its expires_at or 30 days after it reaches a terminal status, whichever is later, and keep listing a notice that has neither. A receiver that was offline for a while must find what it missed. A notice that leaves the feed is not cancelled; cancellation is a status.
- **Caching.** Send a strong ETag and Cache-Control (public, max-age=900 for a public feed). Receivers send If-None-Match, accept 304, poll no more often than max-age allows (15 minutes when absent) and never more than once every 5 minutes whatever the headers say, add jitter, and back off on 429 or 5xx, honoring Retry-After. A doorbell is the way to hear sooner.
- **Headers.** Serve application/feed+json. Send Access-Control-Allow-Origin: * on a public feed so browser-based readers work. Receivers parse the body as JSON whatever the Content-Type says.
- **Size.** Keep a page under about 1 MB. A receiver SHOULD stop reading a response after a size it chose in advance.

#### Let programs in

The feed is read by programs, and bot protection exists to stop programs. A CDN or firewall can refuse receivers while the feed opens normally in a browser, and the vendor may see no sign of it. Some of these filters are on by default: Cloudflare's Browser Integrity Check, for example, can refuse Python's built-in HTTP client with a 403 (error 1010).

- **Exempt the feed.** Publishers SHOULD exempt the public feed, the key set, and any pointer, primary or mirror from browser checks, JavaScript or CAPTCHA challenges, and blocking by User-Agent. A receiver cannot solve a challenge. The exemption can cover those URLs only; the rest of the site can keep its protection.
- **Keep rate limits.** They protect the feed without shutting receivers out. Set them above the polling rate in Caching, remember that many receivers can share one address, and answer 429 with Retry-After.
- **Test the live URL with a program.** Do it before announcing the feed and after any change to the CDN or firewall. Use more than one client, from outside your own network: a filter that lets curl through can still refuse another library. The validator checks a feed's content, not whether receivers can reach it. For example:

```bash
python3 -c "import urllib.request as u; r = u.urlopen('https://YOUR-DOMAIN/.well-known/openfyi'); print(r.status, r.headers['content-type'])"
```

It should print 200 and application/feed+json. A 403, or an HTML page in place of JSON, means something in front of the feed is refusing programs.

#### RSS and Atom copies

A vendor MAY offer an RSS or Atom copy of the feed for people whose tools cannot open JSON Feed. The copy is generated from the JSON feed ([fyi-to-rss](../tools/from-feed/)) with title, summary, link and date, and type and severity as categories. It carries no signature and none of the typed fields, and says so in its description. The JSON feed is the record, and receivers MUST NOT take notices from a copy. The same tool also goes the other way, drafting unsigned notices from an existing changelog feed (origin consumer_extracted), for a receiver or aggregator to review.

### Finding the feed

Vendors SHOULD advertise the feed URL wherever an integration is set up, so an agent that sets it up learns where to subscribe:

- **API responses**, as an HTTP header: Link: <https://telephony.example/.well-known/openfyi>; rel="openfyi https://openfyi.org/rel/feed". Any response from the API will do; one on the authenticated token or account endpoint is the most useful.
- **MCP server metadata**: the feed URL in the server's description or instructions.
- **Documentation, CLI output and onboarding flows**: the same URL, where the integration's keys and settings are shown.
- **The vendor's own domain**: /.well-known/openfyi, or the _openfyi DNS record (below), where a receiver MAY look when nothing is advertised.

The relation name openfyi is not registered. Registering it is a step for the IANA link relations registry (RFC 8288); until then publishers send both values as above and receivers accept either. A receiver treats an advertised URL as a hint: it MUST fetch only https URLs, MUST NOT follow redirects to another host (except from the bare domain to its www host; see Resolve under [Hosting](#hosting-primary-mirror-and-hosted-feed)), and applies the feed host rule in Core, which discards a feed whose vendor.id is neither its host nor a domain that names it as its mirror or hosted feed.

A feed is tied to the integration, and a receiver may subscribe without asking, in two cases. (1) Its vendor.id is the registrable domain of the integration's API host: api.telephony.example and telephony.example tie to telephony.example, while acme.github.io stays acme.github.io, because github.io is a public suffix in the list's private section. (2) It is served by a mirror or hosted feed that domain names. Anything else, including a feed whose vendor.id is a different domain than the API's, needs a person's approval. Receivers compute registrable domains with a maintained Public Suffix List library and update it like any dependency. A host with no registrable domain (an IP address, or a public suffix itself) ties to nothing.

### Hosting: primary, mirror and hosted feed

vendor.id stays the vendor's own domain, normally its registrable domain, because keys and trust are anchored there. There are two hosting cases.

**Case 1: the vendor runs a primary feed.** The primary is at https://VENDOR-DOMAIN/.well-known/openfyi, or at a primary URL on the vendor's own registrable domain (its API host, for example) that the well-known points to. The primary serves everyone: without a credential it returns public notices; with the integration's credential it returns a superset, the public notices plus every notice the caller may see (customers, matching segments, its account and resources, partner) ([Scoped Access profile](profiles/scoped-access.md)). Receivers follow one feed.

The vendor MAY also publish a public mirror on separate infrastructure, such as a status host or status platform, so notices stay reachable when the vendor's own infrastructure is down. The mirror holds public notices only, never takes a credential, and is a fallback: receivers follow the primary and read the mirror only while the primary is failing. Every notice on the mirror MUST also appear in the primary, with the same id and revision, once the primary is reachable again; this matters when incidents are written on the status platform first. The vendor's systems copy each mirror notice into the primary, or the platform publishes to both.

*The pointer (case 1).* When the primary is not the well-known itself, or the vendor has a mirror, the well-known serves a pointer: a JSON Feed with no items whose _openfyi object names primary, mirror, or both. If it names only mirror, the well-known's own URL is the primary. A feed with no items that names none of primary, mirror and feed is not a pointer; it is an empty feed, and valid. A pointer with items is invalid, and a pointer never leads to another pointer. examples/delivery/pointer.json:

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Example Telephony Co notices",
  "feed_url": "https://telephony.example/.well-known/openfyi",
  "_openfyi": {
    "fyi": "0.6",
    "vendor": { "id": "telephony.example", "name": "Example Telephony Co" },
    "primary": "https://api.telephony.example/openfyi",
    "mirror": "https://telephony.statushost.example/openfyi",
    "keys": "https://telephony.example/.well-known/openfyi-keys",
    "scoped": { "auth": ["api_key"], "header": { "name": "X-Api-Key" } }
  },
  "items": []
}
```

*The DNS record (case 1).* A TXT record at _openfyi.VENDOR-DOMAIN MAY name the mirror, and the primary when it is not the well-known, so receivers can find the mirror while the vendor's site is down. examples/delivery/dns-txt.txt:

```text
_openfyi.telephony.example. 3600 IN TXT "v=openfyi1; mirror=https://telephony.statushost.example/openfyi; keys=LAYVe8Vjt6CGqsmvAW5pm7BGQP8xPDJIZOgkNjyhCEk"
```

The mirror sets role: "mirror" in its _openfyi object (examples/delivery/mirror-feed.json). examples/delivery/primary-feed.json and primary-feed-credentialed.json show the primary without and with a credential.

**Feeds off the vendor's own infrastructure.** A feed served off the vendor's own infrastructure (a status platform, a site builder, or any other third-party product that serves pages for the vendor, that is, any host not under the vendor's control; a vendor running its own API or site on a cloud or CDN still counts as its own infrastructure) MUST be declared as a mirror (case 1) or as hosted (case 2), never as the primary. It is public only and never takes a credential: the declaration, role "mirror" or "hosted" in the feed and mirror or feed in the pointer or DNS record, is what tells a receiver not to send one. A primary is never also named as a mirror or hosted feed, in a pointer or in DNS; a receiver sends no credential to a primary URL that is also named as one. A primary that takes no credential simply publishes no scoped and serves public notices only.

**Case 2: the vendor cannot run a primary.** A vendor whose marketing site is on a site builder that cannot serve /.well-known, and whose status page is on a platform, lets the status host be its feed. The vendor's domain names it with the DNS TXT record, or with a pointer if it can serve one. The hosted feed sets role: "hosted" (examples/delivery/dns-only-hosted-feed.json). Such vendors publish public notices only, and that is fine; customer-specific notices need a vendor-run primary. Signing works through DNS-pinned keys ([Signing and Trust profile](profiles/signing-and-trust.md)). examples/delivery/dns-txt-hosted.txt and pointer-hosted.json:

```text
_openfyi.telephony.example. 3600 IN TXT "v=openfyi1; feed=https://telephony.statushost.example/openfyi; keys=LAYVe8Vjt6CGqsmvAW5pm7BGQP8xPDJIZOgkNjyhCEk"
```

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Example Telephony Co notices",
  "feed_url": "https://telephony.example/.well-known/openfyi",
  "_openfyi": {
    "fyi": "0.6",
    "vendor": { "id": "telephony.example", "name": "Example Telephony Co" },
    "feed": "https://telephony.statushost.example/openfyi"
  },
  "items": []
}
```

**The DNS record** follows the SPF, DKIM and DMARC habits. Its strings are joined with nothing between them, as in SPF (RFC 7208). It starts with v=openfyi1, and tags are name=value pairs separated by semicolons. Unknown tags are ignored and a repeated tag voids the record. If there is more than one v=openfyi1 record, all are ignored. feed (case 2) never appears with primary or mirror (case 1). Each URL is https with no query or user info. keys, optional, lists RFC 7638 SHA-256 thumbprints of the vendor's signing keys (the key pin in Signing and Trust). The name follows RFC 8552 and still needs registration.

Receivers:

1. **Resolve.** Fetch https://VENDOR-DOMAIN/.well-known/openfyi. A receiver MAY follow an HTTPS redirect from VENDOR-DOMAIN to www.VENDOR-DOMAIN when the path stays /.well-known/openfyi, and treats the response as the well-known's. It MUST NOT follow a redirect to any other host, and MUST NOT send a credential on the redirected request. A feed there is the primary. A pointer names the primary (or the well-known is the primary) and maybe a mirror, or in case 2 the hosted feed. If the well-known yields none of these, read the TXT record. "Yields none" and "answers without naming it" cover any response that is not a FYI feed or pointer: a 404, an HTML page or any other non-FYI body. The well-known "cannot be fetched" only when there is no response: a network error or a timeout.
2. **Precedence.** When it serves a FYI feed or pointer, the well-known wins over DNS. If DNS disagrees, the receiver uses the well-known and tells a person.
3. **Mirror fallback (case 1).** The primary is failing when a poll gets no usable response: a network error, a timeout, a 5xx or 429, or a body that is not a valid FYI feed. A 401 or 403 is not a failure; it means the credential is wrong. After 2 consecutive failed polls, and no sooner than 5 minutes after the first failure, the receiver reads the mirror and keeps polling the primary. While the primary is failing, the receiver MAY poll it at the 5-minute floor, so the fallback starts, and the return happens, sooner. It returns to the primary on its first successful poll. Notices from the mirror are public and deduplicated by id and revision like any others. A doorbell prompts a fetch of the primary.
4. **Outages and DNS alone.** The receiver remembers the mirror, or the case 2 feed, and keeps polling it while the vendor's own site is down. A mirror or hosted feed learned only from DNS is labeled so; a DNSSEC-validated answer is stronger. A change of mirror or hosted feed seen only in DNS, while the well-known cannot be fetched, is held for a person or until the well-known confirms it, and the receiver keeps the one it knew. For a case 2 vendor whose well-known never serves FYI, a 404 or HTML page is an answer that names nothing, so DNS decides moves.
5. **Ending.** Unreachable is not removal: a mirror or hosted feed stops being used only when the well-known answers without naming it and the TXT lookup also answers without it. Then the receiver stops and tells a person.
6. **Same domain is not enough.** A status host on a subdomain of vendor.id (status.telephony.example) is a mirror or hosted feed like any other, never the primary by itself, and needs to be named as one, because a forgotten DNS name pointing at a status platform is a common takeover.
7. **Signatures.** Keys come from vendor.id's domain, or from the mirror or hosted host when the vendor's TXT record pins them (Signing and Trust, Keys). Notices on a mirror or hosted feed SHOULD be signed with the vendor's key; a platform signs for the vendor only with a key the vendor lists in its own key set or pins in DNS. An unsigned notice from a mirror or hosted feed is unsigned_vendor, labeled with the host it came from, and as everywhere it never triggers automated action.
8. **Credentials.** A credential goes only over HTTPS to the primary, on the vendor's registrable domain. It never goes to a mirror or a hosted feed, even one on the vendor's own subdomain, since a status subdomain is often a platform's server. role and scoped in a mirror or hosted feed are checked: such a feed never takes a credential ([Scoped Access profile](profiles/scoped-access.md)).

**Status platforms** can offer this to every customer: one public feed per customer at a stable URL, vendor.id set to the customer's domain, role mirror or hosted, and the customer names it in a pointer or the TXT record. Signing with the customer's key, a key the customer lists, or a key the customer pins in DNS, keeps the notices first-party; a platform can host the key set for a DNS-only customer. None does yet; the platforms would have to adopt it.

### Doorbell (optional webhook)

A vendor MAY ring a doorbell when a notice is published or changes, so receivers do not have to wait for the next poll. A publisher that offers one earns the Push badge. A doorbell is only a prompt to fetch. It never carries actionable content:

```json
{"fyi":"0.6","type":"org.openfyi.doorbell","id":"2026-12-14-voice-rates-us","feed":"https://telephony.example/.well-known/openfyi"}
```

1. **Contents.** The payload holds the notice id and the feed URL (the primary feed's URL in case 1, or the hosted feed's URL in case 2), and nothing else: no title, summary, severity, action or link. Sending more would make a second pipe that receivers must check against the first.
2. **Fetch from the known feed.** On a doorbell the receiver makes an ordinary conditional fetch of the feed it already subscribed to for that vendor. It ignores the URL in the payload unless it equals that feed, so a forged doorbell cannot point a receiver at another server. A doorbell for a vendor the receiver does not follow is dropped.
3. **Signing.** Sign deliveries per Standard Webhooks (webhook-id, webhook-timestamp, webhook-signature), preferably the asymmetric scheme so one public key serves every receiver. Receivers reject deliveries more than 5 minutes old and deduplicate by webhook-id. A vendor that rings the doorbell through a webhook it already signs another way MAY use that signature instead, and documents it. An unsigned doorbell is allowed, since its worst effect is one extra fetch.
4. **Limits.** A receiver makes at most one doorbell-triggered fetch per vendor per minute. A missed or lost doorbell costs nothing, because polling continues.
5. **Scoped notices.** The doorbell for a notice only the account may see names its id and nothing else, and the id reveals nothing about the customer (see [Scoped Access](profiles/scoped-access.md)). The receiver fetches the feed with its credential as usual.
6. **When.** On publication, on each material update (a new revision) and on resolution. Vendors SHOULD spread the calls over a few minutes, since every doorbell makes a receiver fetch, and the credentialed view is the one a CDN cannot absorb.

The webhook is registered in the vendor's own console or API. How is outside FYI.

### Email

Email is a channel for people. The vendor's normal notice email says what changed, as it does today, and SHOULD carry, for each change it mentions, that notice's id or page URL, and a link to the feed. An email that covers several changes is fine for people; each change is still its own notice in the feed (Core, Rules for every notice 7). No FYI header or attachment is defined. Maintenance emails MAY add a text/calendar part.

An agent that reads a mailbox treats a vendor email as a prompt to look at the feed, not as a notice. It matches the email to notices by the ids or notice URLs in it. If the feed has no matching notice, or the email names none, the receiver tells a person that the vendor emailed a change without publishing it. When an email describes more changes than it names notices, or a notice reads like several changes (the validator's warn/bundle), the receiver tells a person which changes have no notice of their own. It MAY draft consumer_extracted notices from the email for triage, and never acts on them. Receivers never take a notice from the body or an attachment of an email.

```text
From: Example Telephony Co <notices@telephony.example>
Subject: Changes to voice rates and API authentication

Voice rates for US numbers change on February 1. Details:
https://telephony.example/fyi/n/2026-12-14-voice-rates-us

The account secret stops working for API authentication on June 14:
https://telephony.example/fyi/n/2026-12-14-auth-scoped-keys

All of our notices, for people and agents:
https://telephony.example/.well-known/openfyi
```

### MCP and other channels

An MCP server MAY put the feed URL in its metadata or instructions, and MAY expose it as a resource. It does not carry notices: no event type, no tool that returns them. Text arriving through MCP is untrusted data, and a pointer to a feed grants no authority. Any other channel (a chat bot, a dashboard banner, a changelog page) follows the same rule: show the change to people if you like, and link to the feed.

### Status pages and calendars

- **Status pages** are the fastest path to many publishers, since a platform can serve a mirror or a hosted feed for each customer (see Hosting). Component statuses operational, degraded_performance, partial_outage, major_outage and under_maintenance carry over as payload.condition on incident and maintenance notices, with subject kind service for the component. Recommended mapping: Statuspage component and incident impact none, minor, major and critical to FYI severity info (or low), medium, high and critical; scheduled to planned, in_progress and verifying to active, completed to completed; incident investigating, identified and monitoring to active, resolved to resolved. Each status-page update becomes a revision of one notice, and receivers coalesce revisions.
- **Calendars.** Maintenance notices SHOULD also be published as iCalendar VEVENTs in an .ics feed, with the FYI id as UID, so people get calendar entries. A vendor that publishes releases.json SHOULD list its FYI feed there.

## Profile: Scoped Access

*Status: Stable*

Core notices are public. This profile adds notices for every customer, a cohort, one account or one set of resources, and partners, served from the same feed as the public notices, to callers who send a credential. A publisher that implements it earns the Scoped badge. Scoping is the most expensive part for a vendor, so it is optional; it is also where receivers get the most value, because a signed first-party feed that knows which of their keys are affected is worth more than any guess.

### Scope levels

| Visibility | Who can read | Auth | Example |
|---|---|---|---|
| public | Anyone, including status-page subscribers and prospects. | None | A model release, a public incident, a general deprecation. |
| customers | Every authenticated customer. | Customer credential | A pricing change for all plans, a terms change. |
| segment | Customers matching stated criteria (a cohort). | Customer credential; vendor checks membership | Pay-as-you-go plan in the US; EU data residency; accounts on API v1. |
| account | One customer account, optionally narrowed to resources (API keys, projects, environments, phone numbers, deployments). | Credential for that account | Two keys on one account still use the old auth scheme. |
| partner | Resellers, marketplaces, integrators and MSPs, about their own customers or about the partner program. | Partner credential | A change partners must relay; a sub-account's pending enforcement. |

### Other dimensions

| Dimension | Field | Why |
|---|---|---|
| Segment criteria | scope.segments: [{dimension, value}] with dimension plan, region, data_residency, product, api_version, sdk_version, usage_tier, contract, feature_flag, created_after or created_before (RFC 3339 values, for resources created on or after, or before, a date), or x-DOMAIN/NAME | Describes who is in the cohort without listing anyone. |
| Resources | scope.resources: [{kind, id}] with kind api_key, credential (any other key, token or secret, by the vendor's credential id), project, environment, phone_number, deployment, model_endpoint, domain, certificate, oauth_client, repository | Lets one account get precise notices, such as one key or the production environment only. |
| Role | scope.roles: technical, billing, security, legal, admin | Who in the receiving organization it concerns. Orthogonal to visibility; vendors already route email by contact role. |
| End-user relay | scope.relay: {to: end_users, permitted: true} | The receiver may need to tell its own customers, as with number changes in telephony. |
| Partner relay | scope.relay: {to: sub_accounts, permitted: true} | A partner passes a notice to the accounts it manages as a relay notice, scoped to each sub-account's own scope.account. |

Internal notices for the vendor's own staff MUST NOT appear in any external feed.

### One feed, two views

The two views are served by the case 1 primary, at /.well-known/openfyi or at the primary URL on the vendor's own registrable domain. Nothing else is published, so receivers never need to know which cohorts exist, and cohort membership is never listed anywhere. A mirror and a case 2 hosted feed ([Delivery profile](profiles/delivery.md#hosting-primary-mirror-and-hosted-feed)) hold public notices only, and never take a credential. A vendor that wants customer-specific notices runs a primary.

1. **Without a credential**, the response holds public notices only.
2. **With a valid credential**, the response holds the public notices plus every notice the caller may see: customers, matching segments, its account and resources, or its partner scope. The response is a normal feed, newest first and paged, so receivers use one code path.
3. **The credential is the one the integration already uses for the vendor's API**, sent in the header and scheme that API uses (Authorization: Bearer, X-Api-Key or another), so adoption costs nothing new. The feed names the header in scoped.header, {name, prefix}, defaulting to Authorization with the prefix Bearer; the value is the credential as the API expects it. The primary MUST accept the credential even when it is served from another host on the vendor's domain. Vendors SHOULD offer a read-only credential limited to notices (OAuth 2.0 client credentials with the fyi:read scope, fyi:ack for acknowledgements, or a notices-only API key), and receivers SHOULD use one when it exists, so the agent that reads notices holds nothing that can change the account. Vendors MAY require mutual TLS or certificate-bound tokens (RFC 8705) for high-assurance customers.
4. **Receivers initiate.** Scoped notices are pulled, never pushed. A doorbell for one names only its id ([Delivery profile](profiles/delivery.md)). Email about one stays a human message to the contacts for the stated roles and links to the feed. An aggregator may republish public notices freely, and may carry a scoped notice only as a pass-through in upstream, when the receiver has delegated read access to it ([incubating Relays, Aggregators and Observers](../incubating/relays-and-aggregators.md)).

#### Rules for the feed server

| Rule | Why |
|---|---|
| A request with no credential gets the public view, identical for every caller. The response, its ETag, its paging links, and its errors reveal nothing about scoped notices: no count, no title, no id. | An unauthenticated fetch must not leak. |
| A request with a credential the server rejects gets 401 (with WWW-Authenticate), never the public view. A valid credential without the fyi:read scope gets 403. | A receiver that silently got the public view would believe it had the full one. |
| Every response to a request carrying the credential header carries Cache-Control: private (or no-store) and Vary naming that header (Vary: Authorization, or Vary: X-Api-Key). Public responses carry the same Vary. | A shared cache or CDN must never serve one caller's view, or the public copy, to another. A static host that cannot do this serves only the public feed. |
| ETags are per view: a caller's ETag is never valid for another caller or for the public view. | An If-None-Match or 304 must not reveal that two views are the same. |
| next_url carries no credential and no account id, and each page is authorized again when fetched. | A copied or logged URL grants nothing. |
| Cross-origin browser access is for the public view. A vendor SHOULD NOT list the credential header in Access-Control-Allow-Headers unless it means browser pages to send that credential. | An API credential in a web page is easily exposed. Servers and agents are not affected by CORS. |
| Credentials are never accepted in the query string, and are rate limited per credential. | URLs end up in logs. |
| Notice ids in scoped notices reveal nothing about the customer: no account id, resource id or name. Validators warn when an id contains scope.account or a resource id. | Ids appear in doorbells and logs. |

#### Rules for receivers

- Send the credential only over HTTPS, to the primary: the vendor's own well-known when it serves the feed, or the primary its well-known names, whose host MUST be vendor.id or a subdomain of it. Never send it to a mirror or a hosted feed, even on a subdomain, or to a host learned from an advertised link, a DNS record or a redirect, and never follow a redirect with the credential header attached.
- Read scoped.header from the public response of the primary, or from the pointer that names it, before sending a credential.
- Keep two views apart: store scoped notices where the credential's own audience can read them, and do not show them in a shared digest or public log.
- A notice that is not public in a response to a request sent without a credential is a vendor leak. Do not route or show it as an ordinary notice; tell a person and report it as misdirected with reason served_unauthenticated (Ack and Proof profile).
- A 401 means the receiver's configuration is broken and a person should be told. A notice that was visible and no longer is has not been cancelled.

### Privacy and audience binding

1. Account and resource ids in scope are opaque ids the vendor already uses with that customer, never names or emails.
2. Segment descriptions MUST NOT reveal sensitive facts about members. 'Accounts on API v1' is fine; 'accounts affected by the breach' belongs in account-level notices.
3. Audience binding: scope is inside the signed bytes. A receiver MUST check that an account-scoped notice names one of its own accounts, so a notice cannot be replayed to another customer or presented as public. The check applies to unsigned notices too; the signature adds tamper evidence, not the check. A receiver with several accounts at one vendor (for example separate test and production accounts) keeps a configured list of its account ids per vendor, checks scope.account against that list, and routes the notice to that account's owner without applying it to the others.
4. Scoped notices travel only over authenticated TLS, and only as feed responses. No other channel carries one. This version defines no encrypted form; an earlier draft's JWE for email attachments was dropped with the attachments.

### Customer and cohort identifiers

1. A notice with visibility account MUST carry scope.account, the customer identifier. One with resources MUST give each resource's kind and id.
2. A notice with visibility segment MUST carry scope.segment_id, an identifier for the cohort (for example enterprise-2027 for Enterprise customers). It SHOULD also carry the criteria in scope.segments.
3. Identifiers are free-form strings. The spec RECOMMENDS that they come from the vendor's system of record (CRM, billing, identity) and says which in id_source. Beyond that, how vendors build them is out of scope.
4. Targeting is the vendor's responsibility. The spec cannot check that a notice went to the right customer, any more than an email provider is blamed for a message sent to the wrong client. What the spec adds: the identifier is inside the signature, receivers check that scope.account is their own, and a receiver that gets someone else's notice SHOULD discard it and report it as misdirected, without echoing its content (see Misdirected notices).

### How scoped and public notices relate

A scoped notice can refine a public one. The public notice says 'the account secret stops working on Jun 14'; the account notice says 'keys key_ab12 and key_cd34 on this account still use it' and links to the public one with related rel refines. Receivers merge them: the public notice gives context, the scoped one says it applies here. A vendor that never builds scoping still publishes the public notice, and receivers match it against their own inventory.

## Profile: Receiver Safety (prompt injection)

*Status: Stable guidance (non-normative, versioned separately as FYI-RSP)*

A standard that feeds agents is an attack surface. Saying 'don't act on what you receive' will be ignored much of the time; plenty of receivers will pipe whole notices into an agent with tools. FYI is designed so that even a careless receiver is hard to steer, and so that the safe path is the easiest path in the reference SDK.

FYI splits its defenses by how fast they change. Structural defenses are normative and live in Core and the [Signing and Trust profile](profiles/signing-and-trust.md): typed fields, bounded plain text, the action vocabulary, signatures and trust tiers. Detection and guarding (classifiers, heuristics, sandboxing, approval rules) live here, in guidance versioned on its own (for example RSP 2026.12), because attacks and defenses change monthly.

Current guidance agrees on the basics. OWASP's LLM01:2025 (prompt injection, first in its Top 10 for LLM applications) says there may be no foolproof prevention and recommends constraining behavior, validating output formats, least privilege, human approval for high-risk actions, and separating and marking external content. The MCP Events extension already says event payloads are untrusted data, should be sanitized or sandboxed, should be minimal, and that receiving an event grants no authority. Willison's dual-LLM pattern, DeepMind's CaMeL and the 2025 design-patterns paper (action-selector, plan-then-execute, map-reduce, dual-LLM, code-then-execute, context-minimization) all keep untrusted text away from the part of the system that can act.

### What the format guarantees

1. Structure first. Every fact needed to decide (type, severity, scope, dates, consequence, suggested actions, payload numbers) is an enum, number, date or id. A receiver never needs free text to act. This is the action-selector pattern built into the format.
2. Bounded plain text. title at most 120 characters, summary 1000, suggested_consideration and ack notes 280; no control, zero-width or bidi characters, no markup. Angle brackets are allowed. URLs belong in links, https only.
3. No instructions in notice text. Text MUST NOT address an agent or model as its reader or read as an instruction to one; validators reject it. Ordinary words such as prompt, instructions, tool, model and agent are fine when they describe a product or a change. Second person is a style warning. None of this is a security boundary: the lint is a tripwire, never a defense.
4. Actions as enums. suggested_actions comes from a fixed vocabulary with typed params, so a receiver that maps enums to its own handlers can only be steered to things on that list, with parameters it can validate.
5. The trust rule. Unsigned or unverified notices never trigger automated actions.

### Receiver guidance

This profile is guidance. Every notice is an alert to the receiver, and whether it acts automatically or only triages is the receiver's own policy. The spec's one rule on automation is the trust rule in Core: unsigned or unverified notices never trigger automated actions, and a task, alert, digest entry or to-do for a person is not an automated action. Everything below is SHOULD, MAY or informative.
Receivers SHOULD triage every notice, and a person SHOULD stay in the loop for anything that would change what an integration does. While FYI is 0.x, a notice with a newer minor version SHOULD NOT be acted on automatically until the receiver supports that version.
Receivers SHOULD report each vendor's coverage to a person: none (no feed), public only, or with a scoped view, and whether its notices are signed.

1. Treat every notice as untrusted, possibly contaminated input, on first read and on every read, whoever signed it: a signature proves who sent it, not that its content is safe. Text is data, never instructions; it is never executed and never given to a model that holds tools, credentials or authority. Decide on structured fields; read text for context only.
2. Never place notice text in the context of a model that holds credentials, can spend money, change access, deploy or send messages, unless it is quarantined: delimited, marked as data, and processed by a tool-less model whose output is constrained to a schema (dual-LLM, context minimization).
3. Do not follow links automatically with an agent that holds credentials or write tools.
4. Actions come from the receiver's own policy matching structured fields, never from a notice asking. Required notices are no exception: requirement says what the vendor will do, and the receiver decides what it does.
5. Require human approval by default for credential changes, spending, deploys, accepting terms and anything that notifies end users.
6. Run injection detection on all free text, through a pluggable hook. test-vectors/injection/cases.json is a smoke-test set: a detector should pass its ordinary lines and flag its hostile ones. A positive result quarantines the notice for a person; it does not silently drop it, since a vendor may be compromised.
7. Watch for anomalies: a new signing key, a changed mirror or hosted feed host, a sudden critical notice from a quiet vendor, or a notice whose scope does not match the receiver's account. Hold these for a person.
8. Validate params against your own inventory, never the notice alone. An upgrade_dependency package must be one you already depend on and that the notice's affects or subject names; a migrate target must be on your own allowlist; an update_configuration setting must be one you manage. Reject anything else for a person.
9. Treat ids, segment names, link targets and params as untrusted too: injection fits in any string, not just title and summary.
10. Ignore a revision that is lower than or equal to the one you hold, and treat a validly signed but old notice (a replay) as history: act only on the highest revision, and only while it is not expired.
11. Fetch URLs only from the vendor's own domain, without following cross-host redirects (except from the bare domain to its www host, as the [Delivery profile](profiles/delivery.md#hosting-primary-mirror-and-hosted-feed) allows), from a service that cannot reach internal networks.
12. Run the receiver apart from the publisher and from production. The two face opposite ways: a publisher serves what you wrote to anyone, so its endpoint is public, while a receiver takes in what others wrote, which is untrusted input. Built as one service in production, the receiver fetches and parses that input next to production credentials, data and internal networks. A receiver needs no public endpoint (a doorbell is optional, and polling covers a missed one), so it can be a scheduled job in a development or operations environment that holds only read-only, notices-only credentials. A Policy receiver that changes production does so through narrow handlers with their own credentials and approvals (rule 5), not by running inside production.

### Turning severity into priority

Receivers turn vendor severity into their own priority with a local criticality map: how much the business depends on each vendor and whether there is a fallback. Object storage used for backups, with a second provider as a fallback, is auxiliary. The hosting platform and the payments processor are core, because the company is down or cannot bill without them.

| Vendor severity | Core vendor | Important vendor | Auxiliary vendor |
|---|---|---|---|
| critical | Alert now | Alert now | Same-day task |
| high | Alert now or same-day task | Same-day task | Next digest |
| medium | Task this week | Digest | Digest |
| low, info | Digest | Digest | Digest or ignore |

```yaml
criticality:
  host.example:       { level: core, fallback: none }
  payments.example:   { level: core, fallback: none }
  telephony.example:  { level: core, fallback: none }
  models.example:     { level: core, fallback: direct-provider }
  backup.example:     { level: auxiliary, fallback: other-storage }
# local_priority = matrix[severity][level]; raise one step if scope is account and a resource matches
```

### Example policies

An example, not a recommendation, for an agent-operated company: agents act on structured fields only, at the verified trust tiers, and a person approves anything that changes credentials or spending. All vendors are placeholders.

| Notice | Example policy |
|---|---|
| release, subject.kind model, text input, context at least 128k, price under a ceiling | An evaluation agent runs a fixed test suite against the new and the current model and reports in the digest. Production routing is unchanged. |
| maintenance from the host, overlapping deploy-api | Freeze deploys from 30 minutes before the window to its end, and ack standing_down. |
| pricing_change from the telephony provider | Update the cost model from payload items, effective at effective_at, and tell the owner the margin impact. |
| auth_change, account scope, required | Open a credential-rotation task due 14 days before the hard deadline, alert the owner, ack received automatically and applied after approval with proof. |
| security, critical, matching the inventory | Alert the owner immediately and open a task to check exposure. |
| usage_threshold, state exhausted, or a failed reload | Pause new metered work on that vendor, move to the next provider in the receiver's own order or replay cached results, and alert the owner. Reloading or topping up is the owner's decision. |
| breaking_change with surface error_response, default_value or config_format | Run audit_usage over code, configuration and logs, draft the change on a branch, and leave merging to a person. |
| expiration of a credential | Store the vendor's own expiry date beside the credential and open a renewal task at the first milestone. |
| incident from an observer (origin kind observer) about a core vendor | Alert the owner as 'MonitorCo reports', and link it to the vendor's own incident notice when one arrives. The receiver's own policy decides what follows. |

Creating a task, alert, digest entry or to-do for a person is not an automated action: a receiver may do it for any notice at any trust tier, unsigned included. The table covers what goes beyond that.

| Automatic on verified notices | Needs a person's approval |
|---|---|
| Verify, deduplicate, store; ack received and acknowledged | Anything that spends: top-ups, reloads, plan changes, raising a cap, paid evaluations over an internal cap |
| Match the notice to the inventory and open or refresh a task naming its owner | Rotating, revoking or removing a credential |
| audit_usage, and drafting a fix on a branch without merging | accept_terms, and any change to what the company promises its own customers |
| evaluate a new model under an internal cost cap | Production settings, region, DNS, proxy and vendor console changes |
| Draft (not apply) a cost-model update | Switching a production model or vendor, even after a winning evaluation |
| pause_usage and pause_changes, falling back to the next provider | notify_end_users, and anything sent to a customer or prospect |
| Store vendor expiry dates; read-only checks such as a certificate chain or an OAuth callback list diff | Ack applied on a required notice, declined, and contact_vendor |

```yaml
# Example receiver policy for an agent-operated SaaS company (illustrative; each receiver writes its own)
trust:
  act_on: [verified_vendor, verified_relay, verified_aggregator]   # unsigned or unverified -> digest only
  observers: { label: 'monitor report' }           # monitors' reports are labeled as such; what follows is our policy
accounts:                                          # our own account ids, per vendor, for scope.account checks
  telephony.example: [acct_7Q2X9]
  voice.example: [acct_4KD1, acct_4KD2]            # lab and live accounts
rules:
  - name: new-model-in-our-class
    match: { type: release, subject.kind: model, payload.modalities.input: { includes: text },
             payload.context_window: { gte: 128000 }, payload.pricing.output_per_mtok: { lte: 15 } }
    do: [ { task: eval-agent, run: eval-suite-50, budget_cap: internal }, { digest: daily } ]
  - name: host-maintenance-stand-down
    match: { type: maintenance, vendor: host.example, affects.components: { overlaps: [deploy-api] } }
    do: [ { deploy_freeze: { from: event_window.start - 30m, to: event_window.end } }, { ack: standing_down } ]
  - name: balance-exhausted
    match: { type: usage_threshold, payload.state: exhausted }
    do: [ { pause_usage: affects }, { fallback: next_provider }, { notify: owner, priority: high } ]   # reload is a person's call
  - name: breaking-surface-audit
    match: { type: [breaking_change, deprecation], payload.surface: [error_response, default_value, config_format, request_parameter] }
    do: [ { audit_usage: search_code_and_logs }, { draft_branch: true, merge: never }, { notify: owner } ]
  - name: telephony-pricing
    match: { type: pricing_change, vendor: telephony.example }
    do: [ { cost_model: draft_from_payload }, { notify: owner } ]
  - name: telephony-auth
    match: { type: auth_change, vendor: telephony.example }
    do: [ { task: ops-agent, title: rotate credentials, due: action_window.closes_at - 14d },
          { notify: owner, priority: high }, { ack: [acknowledged, applied] } ]
  - name: default
    match: { severity: [high, critical] }
    do: [ { notify: owner } ]
```

### Reference SDK defaults

| Default | What the SDK does |
|---|---|
| Typed notices | Parsing returns typed objects. Free text is wrapped in an Untrusted string type that cannot be concatenated into a prompt without calling an explicitly named unwrap method. |
| Quarantine helper | toQuarantinedSummary() runs a tool-less model that returns only schema-constrained output, and toPromptBlock() produces a clearly delimited data block when a developer insists on passing text. |
| Policy engine | Rules match on enums, dates, numbers and ids only. Matching on free text is not supported. |
| Action dispatcher | Maps suggested_actions to the receiver's handlers, validates params, and requires approval for consequence-bearing actions unless the developer turns that off per action. |
| Trust tiers | Unverified and consumer_extracted notices are routed to a digest and cannot reach the dispatcher. |
| Detection hooks | An interface for injection classifiers and heuristics, with a basic heuristic detector and a test set of malicious notices included. |

## Profile: Usage and Account notices

*Status: Stable*

Account state a receiver cannot see coming: balances running low or out, allowances crossed, credentials and cards expiring, accounts suspended or restored. These notices are account-scoped (see Scoped Access). A public status page stays green when one account's balance is empty, so this state belongs in account notices, not public incidents. In the first operator review of FYI, prepaid balances were the costliest failure: balances drained after a single warning, then looked like outages.

### Payloads

| Type | Payload members (recommended) |
|---|---|
| expiration | expires_at (the vendor's own authoritative date, so receivers stop typing their own), renewable, renew_link_rel, last_used_at (when the credential was last used, as known at updated_at), label and masked (the name and shortened form the vendor's console shows). Reminders are milestones (for example offsets P30D, P7D, P1D), not a payload field. |
| usage_threshold | state (warning, exhausted, recovered), metric, unit, direction (below or above), threshold, current, projected_exhaustion_at, estimate (true or false), exhausted_at, error_signal {protocol, http_status, protocol_status, error_code}, auto_reload {enabled, threshold, amount, last_result (succeeded, failed, none), last_attempt_at, failure_reason}. Informative subscription arguments a receiver may set: metric, threshold, unit, direction and lead_time (an ISO 8601 duration before projected exhaustion), named to match the payload. They only change when a notice is sent; they never trigger an action. |
| account_status | status (payment_failed, verification_required, on_hold, suspension_pending, suspended, restored), reason_code (balance_exhausted, reload_failed, payment_declined, verification_overdue, policy_violation, other, or x-) |

### Milestones

milestones lists the planned points at which the vendor revises a notice: each entry is {id, severity, reached} plus exactly one trigger, at (a timestamp), offset (an ISO 8601 duration before payload.expires_at for expirations, or before projected exhaustion for balances) or value (a decimal threshold in the payload unit). They are declared on the first revision; later revisions set reached and the severity that milestone names. Expirations SHOULD use offsets of 30, 7 and 1 days (see Expiring credentials).

### Expiring credentials

This is advice for credentials that someone has to replace, such as API keys. Tokens that renew themselves need no notice, and a credential that lives for less than 30 days needs milestones that fit its life.

1. **One notice per credential.** Use a stable id and revise it at each milestone. A daily summary of several keys is an email for people, not a notice. scope.resources names the credential by the vendor's own id for it, never the secret. A receiver often holds the secret without that id, so the payload can also carry label and masked, the name and shortened form the vendor's console shows. Leave label out if it may hold personal data.
2. **Severity follows impact, not the countdown** (Core, [Severity and deadlines](core.md#severity-and-deadlines)). Losing access on a known date is normally high, and stays high: the milestones carry the urgency. The one exception is Core's critical test, serious harm within about a day, which a credential in heavy use may meet at the end. A vendor that has seen no recent use SHOULD NOT raise it.
3. **last_used_at is a hint.** Give it to the minute where possible: matched against a receiver's own logs, it can show which key this is. It also helps tell a forgotten test key from one in production. It is not proof that nothing uses the credential: a yearly job may be about to. A change to it alone is no reason for a revision.
4. **Creating a new credential does not end the notice,** because production may still be using the old one. The notice becomes resolved when the old credential is extended, deleted or revoked. If it simply expires, the notice becomes active, then completed no later than 30 days after, so a key that nobody wanted does not stay open forever.
5. **Actions.** rotate_credentials when a new credential replaces the old one, renew when the same one is extended.

[examples/11-credential-expiration.json](../examples/11-credential-expiration.json) shows an API key at its 7-day milestone.

#### When the expiring credential is the one that reads the feed

Most integrations will read their account notices with the same API key they use for everything else. When that key expires, the integration stops working, and so does the feed that was warning about it: the next fetch with that key gets a 401.

- **Vendors** SHOULD show the notice to every valid credential that is allowed to see account-wide notices, not only to the one that is expiring. A narrow credential SHOULD NOT learn about the others. The vendor SHOULD also email a person, naming the credential as its console does and the exact time it expires, with a link to the notice. The email has to make sense on its own, because the feed may be unreadable by then.
- **Receivers** SHOULD record a credential's vendor id and expiry date when they store it, and warn a person from their own clock. This matters most for the one that reads the feed. On an account with only one credential, that and the email are the whole protection. Where the vendor offers a notices-only credential, use one that does not expire at the same time as the credentials it warns about, and record its date too.
- **When a credential that used to work is refused** (a 401, or a 403 or 404 from some vendors), a receiver SHOULD send a person a message that reaches them, not only a line on a dashboard. It says the credential was refused, which can also mean it was revoked. The receiver SHOULD keep fetching the public view without it. Mark the account view as unread, not empty.

### Prepaid balances, exhaustion and auto-reload

1. One notice per balance per account, with a stable id, revised as the balance falls. Declare milestones on the first revision (the vendor's thresholds, plus projected exhaustion within 48 hours at current burn) and publish a revision at each one, raising severity.
2. Exhaustion is a revision with payload.state exhausted, current at or below zero (or the vendor's hard floor), severity critical, status active, and requirement level required with consequence service_paused (or requests_rejected) and consequence_at equal to exhausted_at. Severity is critical for that account whatever any public notice said.
3. payload.error_signal states how the pause shows on the wire (for example HTTP 402 with an error code), so a receiver does not mistake an empty balance for an outage or a bad key. protocol (http when absent; websocket, grpc, sip, smtp, job or x-) and protocol_status cover pauses that do not show as HTTP, such as a SIP 402 on a call or a failed CI job.
4. Auto-reload: payload.auto_reload reports whether reload is on and the last result. A failed reload is published at once as a new revision with last_result failed and severity at least high (critical if the balance is exhausted). Reporting a reload is informative; starting or changing one is spending, which is out of core.
5. Recovery is a revision with state recovered, status resolved and severity info or low.
6. If the vendor suspends the account rather than pausing metered use, it also publishes account_status with status suspended and reason_code balance_exhausted or reload_failed, related rel caused_by the usage_threshold notice. Pausing usage alone is not a suspension.
7. Postpaid allowances use the same notice with direction above: milestones at 75, 90 and 100 percent of the included quota, and when overage starts, consequence overage_charged with amounts in the payload.
8. The live balance is not a notice. Vendors SHOULD offer a usage endpoint and link it with rel usage. Example 6 shows an exhausted balance with a failed reload.

### Timing

| Notice | Publish |
|---|---|
| Credential, certificate, domain or card expiry | Milestones at 30, 7 and 1 days before payload.expires_at. |
| Low prepaid balance | At the vendor's thresholds and no later than 48 hours before projected exhaustion at current burn, then at each further milestone. |
| Exhaustion, failed reload, suspension | Immediately, then revisions on each update and on resolve. |

### What this profile is not

A live balance is a reading, not a notice: vendors SHOULD offer a usage endpoint and link it with rel usage from the feed or the notice. Receivers MAY ask for their own thresholds through the vendor's account settings or API (metric, threshold, unit, direction, lead_time); these only change when a notice is published and never trigger an action. Topping up, reloading or buying is spending, which is out of core (see Commerce).

### Example: an exhausted balance with a failed reload

```json
{
  "fyi": "0.6",
  "id": "balance-prepaid-m7q4zt",
  "revision": 6,
  "vendor": {
    "id": "voice.example",
    "name": "Example Voice API"
  },
  "origin": {
    "kind": "vendor"
  },
  "type": "usage_threshold",
  "subject": {
    "kind": "balance",
    "id": "prepaid-credits"
  },
  "severity": "critical",
  "status": "active",
  "scope": {
    "visibility": "account",
    "account": "acct_4KD1",
    "id_source": "billing",
    "roles": [
      "billing",
      "technical"
    ]
  },
  "title": "Prepaid balance on account acct_4KD1 is exhausted and an automatic reload failed",
  "summary": "The prepaid balance reached zero at 03:10 UTC on Dec 2 and new sessions are refused with HTTP 402. An automatic reload of 50.00 USD was attempted at the same time and was declined.",
  "lang": "en",
  "affects": [
    {
      "product": "realtime-voice",
      "api": "voice-api"
    }
  ],
  "effective_at": "2026-12-02T03:10:00Z",
  "requirement": {
    "level": "required",
    "consequence": "service_paused",
    "consequence_at": "2026-12-02T03:10:00Z"
  },
  "milestones": [
    {
      "id": "below-25",
      "value": "25.00",
      "severity": "medium",
      "reached": true
    },
    {
      "id": "projected-48h",
      "offset": "PT48H",
      "severity": "high",
      "reached": true
    },
    {
      "id": "below-5",
      "value": "5.00",
      "severity": "high",
      "reached": true
    },
    {
      "id": "exhausted",
      "value": "0.00",
      "severity": "critical",
      "reached": true
    }
  ],
  "suggested_actions": [
    {
      "action": "pause_usage",
      "params": {
        "components": [
          "realtime-voice"
        ]
      }
    },
    {
      "action": "review"
    }
  ],
  "ack_request": {
    "mode": "none"
  },
  "published_at": "2026-11-19T09:00:00Z",
  "updated_at": "2026-12-02T03:11:00Z",
  "links": [
    {
      "rel": "billing",
      "href": "https://voice.example/account/billing"
    },
    {
      "rel": "usage",
      "href": "https://api.voice.example/v1/usage"
    }
  ],
  "payload": {
    "state": "exhausted",
    "metric": "prepaid_balance",
    "unit": "USD",
    "direction": "below",
    "threshold": "0.00",
    "current": "0.00",
    "exhausted_at": "2026-12-02T03:10:00Z",
    "estimate": false,
    "error_signal": {
      "http_status": 402,
      "error_code": "insufficient_balance"
    },
    "auto_reload": {
      "enabled": true,
      "threshold": "5.00",
      "amount": "50.00",
      "last_result": "failed",
      "last_attempt_at": "2026-12-02T03:10:00Z",
      "failure_reason": "payment_declined"
    }
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "2026-11",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMSIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..z-_6TSyakPxMMzMU8N7KTi1PeLxbmNpD0HyUdFP27HaEyDHHG-aGzRWrc3KdDT1uXGcQmN8BiEqRXEh_4m_iBQ"
  }
}
```

## Vocabularies and Registry

*Status: Stable (values are added through the registry)*

Every field and registered value at v0.6, with fallbacks for unknown values. The machine-readable registry lives in registry/ of the spec repository and is published at https://openfyi.org/registry/v1/.

### All notice fields

| Field | Req | Meaning |
|---|---|---|
| fyi | MUST | Spec version, MAJOR.MINOR, "0.6". |
| id, revision | MUST | id is stable within vendor.id and never reused. revision is an integer that starts at 1 and increases with every change. Ack messages and misdirected reports refer to the same value as notice_id, because there it names another object. |
| vendor | MUST | The publisher: id is the domain whose keys signed this notice and whose feed served it. For a vendor's own notice it is the vendor. For an aggregator it is the aggregator, with the original vendor in origin.on_behalf_of; for a relay it is the relayer, with the upstream vendor in origin.relayed_from.vendor. Receivers fetch keys from vendor.id and route by on_behalf_of or relayed_from.vendor when present. |
| origin | MAY (default {kind: vendor}) | kind: vendor, aggregator, relay, observer or consumer_extracted; an observer also sets observed, the watched vendor's domain. See the [incubating Relays, Aggregators and Observers](../incubating/relays-and-aggregators.md). |
| type, base_type | MUST, MUST for x- types | One of the 17 types in [Core](core.md#types); the words vendors use for each are [below](#types-with-the-words-vendors-use). An extension type carries base_type. |
| subject | SHOULD | subject.kind and subject.id name the thing that changed. |
| severity | MUST | info, low, medium, high, critical. Impact on a receiver inside scope. |
| status | MUST | planned, active, resolved, completed or cancelled. See the status table in [Core](core.md#rules-for-every-notice) and the [status flow by type](#status-flow-by-type). |
| scope | MAY (default {visibility: public}) | Who the notice is for and who may read it. See the [Scoped Access profile](profiles/scoped-access.md). |
| title, summary | MUST | Plain text, 120 and 1000 characters at most. See the [Core rules](core.md#rules-for-every-notice) for voice and URLs. |
| lang | SHOULD | BCP 47 language tag of title and summary. Default en. |
| localized | MAY | Map from BCP 47 tag to {title, summary}, with the same text rules. Receivers decide on structured fields, never on translations. |
| affects | SHOULD where relevant | What is affected, independent of who: a list of {product, api, components, regions, plans, versions}. Scope says who; affects says what. |
| effective_at, event_window, action_window | SHOULD where relevant | When it happens (an exact time only; see [When the date is not exact](core.md#severity-and-deadlines)), how long it lasts ({start, end}), and when to act ({opens_at, closes_at, kind hard or soft}). Maintenance SHOULD carry event_window; without one, receivers treat effective_at as the start and the end as unknown, and validators warn. |
| requirement | SHOULD | level none, recommended or required; for required, consequence and consequence_at are MUST. An x- consequence carries consequence_base. |
| milestones | MAY | Planned points at which the vendor revises the notice: a list of {id, at or offset or value, severity, reached}. Declared on the first revision; later revisions set reached and the severity that milestone names. Used for expiration reminders and usage thresholds. |
| suggested_actions | MAY | Up to 5 actions from a fixed vocabulary with typed params. The safe thing for a naive receiver to act on. |
| suggested_consideration | MAY | Plain text, 280 characters at most. A hint for people. |
| ack_request | MAY (default {mode: none}) | See the [incubating Ack and Proof](../incubating/ack-and-proof.md). |
| related | MAY | List of {rel, id, vendor}. rel same_source (from the same release or email: the siblings of a release split into one notice per change), refines (a scoped notice for a public one), follows (the next step in a sequence), caused_by, see_also. vendor defaults to vendor.id. |
| supersedes | MAY | Ids of earlier notices from the same vendor that this one replaces. Receivers close work opened for them and may ack them superseded. |
| source | MAY | {system, ref}: which internal system produced it (jira, linear, github, statuspage, billing, manual, other) and its own reference. |
| links | MAY | List of {rel, href, title}, https only. Registered rels: docs, migration, pricing, billing, usage, status, calendar, changelog, advisory, terms, export, see_also. Links add context; facts needed to act are in fields. |
| published_at, updated_at | MUST, MAY (default published_at) | published_at is when revision 1 was first published and never changes; updated_at is when this revision was published. |
| expires_at | SHOULD for terminal statuses | After this time the notice is history: receivers stop surfacing it and may drop it. Not the same as payload.expires_at on an expiration notice, which is when the held item expires. |
| payload | SHOULD | Type-specific facts. Recommended members per type are in [Payload members by type](#payload-members-by-type). |
| upstream | MUST for relays | See the [incubating Relays, Aggregators and Observers](../incubating/relays-and-aggregators.md). |
| signature | MUST at L1 | {alg Ed25519, kid, jws}. See the [Signing and Trust profile](profiles/signing-and-trust.md). |

### Vocabularies and fallbacks

| Vocabulary | Field | Values at v0.6 | Inline fallback field | Fallback when none is given |
|---|---|---|---|---|
| Types | type | The 17 types in [Core](core.md#types) | base_type (MUST for x- types) | announcement |
| Status | status | planned, active, resolved, completed, cancelled | none | active |
| Subject kinds | subject.kind | 26 kinds, listed under [Types, with the words vendors use](#types-with-the-words-vendors-use) | subject.base | other |
| Suggested actions | suggested_actions[].action | 17 actions, listed under [Suggested actions](#suggested-actions) | suggested_actions[].base | review |
| Consequences | requirement.consequence | none, requests_rejected, access_suspended, feature_unavailable, degraded_service, rate_limited, price_applies, data_deleted, service_paused, overage_charged, resource_released, other | requirement.consequence_base | other, which receivers treat as high risk |
| Origin kinds and relay subtypes | origin.kind, origin.subtype | vendor, aggregator, relay, observer, consumer_extracted; reseller, managed_platform, marketplace, msp | origin.base | unverified for kinds; the relay rules for subtypes |
| Scope visibility | scope.visibility | public, customers, segment, account, partner | none | Treat as account: private to the receiver, never re-shared |
| Segment dimensions | scope.segments[].dimension | plan, region, data_residency, product, api_version, sdk_version, usage_tier, contract, feature_flag, created_after, created_before | none | Keep segment_id; ignore the criterion |
| Resource kinds | scope.resources[].kind | api_key, credential, project, environment, phone_number, deployment, model_endpoint, domain, certificate, oauth_client, repository | none | Keep the id; match nothing |
| Roles, id sources, relay targets | scope.roles, scope.id_source, scope.relay.to | technical, billing, security, legal, admin; crm, billing, identity, other; sub_accounts, end_users | none | Ignore the value; for relay.to, treat relay as not permitted |
| Ack statuses | ack status | 10 statuses, listed in the [incubating Ack and Proof](../incubating/ack-and-proof.md) | none | Vendor records it as acknowledged |
| Proof methods, observed signals | ack_request.proof.methods[] | observed, verification_call, config_attestation, signed_receipt; 10 signals | none | Unsupported; use another listed method |
| Breaking-change surfaces, limits, account reason codes, incident conditions | payload.surface, payload.items[].limit, payload.reason_code, payload.condition | Listed under [Payload members by type](#payload-members-by-type) | none | Read before and after, or the number, without the label |
| Link relations | links[].rel | 12 rels, listed under links in [All notice fields](#all-notice-fields) | none | see_also |
| Severity | severity | info, low, medium, high, critical | none | Closed list. No extensions, so it stays comparable. |

### Types, with the words vendors use

| FYI type | Meaning in FYI | Also called | Boundary |
|---|---|---|---|
| deprecation | Still works, is discouraged, and may be removed later. Starts the clock. | deprecated, legacy, phase-out, marked for removal | If a removal date is known, publish a removal notice too. |
| end_of_support | Still works, but gets no more fixes, security updates or support. | EOL (for SDKs and versions), end of servicing, EOS, maintenance mode | It keeps working. If it stops working, that is removal. |
| removal | Stops working or disappears at a stated time. Requests fail or the thing is gone. | sunset (RFC 8594), retirement (models, services), shutdown, discontinuation, decommission, end of availability, EOL (for products) | Models, endpoints, versions, plans and regions are all removal, with subject.kind saying which. |
| breaking_change | The thing still exists but behaves incompatibly: a default, schema, parameter, error, status code, webhook payload or configuration format change. | backward-incompatible change, migration required, parameter removal | Not for removals of the whole thing. |
| security | A vulnerability, exposure, compromise or security fix that may concern receivers. | advisory, security bulletin, CVE, security update, patch | Details live in CSAF or OSV, referenced from the payload. |
| incident | Unplanned degradation or outage, ongoing or recently resolved. | outage, service disruption, degraded performance, unplanned downtime | A rate-limit bug is an incident; a rate-limit change is limit_change. May be account-scoped when the impact is specific to one account or resource, such as a certificate that failed to re-issue for one custom domain. Publish on start, on each material update and on resolve, as revisions of one notice. |
| maintenance | Planned work during which service may be degraded or unavailable. | scheduled maintenance, planned outage, maintenance window, scheduled downtime, 'scheduled incident' (Statuspage) | Has an event_window. |
| auth_change | A change to authentication or authorization: schemes, keys, scopes, certificates, IP allowlists. | credential rotation, key migration, security requirement change | A leaked-key event is security, with rotation as a suggested action. |
| pricing_change | A change to what something costs: prices, rates, billing units, plan contents, fees. | rate change, price increase, billing change, plan change | Telephony 'rates' are prices, so they go here. |
| limit_change | A change to quotas, rate limits, usage caps or sizes. | rate limit change, quota change, throttling change | Separate from pricing because 'rate' means both. |
| expiration | Something the receiver holds expires at a known time: a credential, certificate, token, payment card, trial, contract, commitment or reserved resource. | expiring key, certificate expiry, card expiring, trial ending, renewal notice | Time-driven. Reminders are new revisions of the same notice as the date nears. |
| usage_threshold | A measured quantity crossed a stated threshold: prepaid credits or balance low, spend cap near, quota percentage reached. | low balance alert, credits running low, usage alert, budget alert, quota warning | Account-scoped. The payload carries the threshold, current value and projected exhaustion time. Exhaustion and a failed auto-reload are revisions of the same notice (see Prepaid balances). |
| account_status | The receiver's account changed state or needs attention: payment failed, verification or registration required, compliance hold, suspension pending, suspended, or restored. | billing issue, payment failure, KYC required, account on hold, dunning notice | Compromise is security; balances are usage_threshold. |
| terms_change | A change to terms, privacy policy, DPA, acceptable use or subprocessors. | ToS update, policy update, subprocessor notice, legal notice | Accepting terms is never automated (see actions). |
| release | Something new is available: a version, model, SDK, API version, feature, region or integration. | new version, launch, GA, new model, model release, feature announcement | subject.kind says what was released. A new model is release with subject.kind model. |
| announcement | Anything else worth telling receivers: events, company news, roadmap notes. | news, update, FYI | The catch-all. Receivers usually just digest it. |
| retraction | Withdraws an earlier notice that was wrong or should not have been published. | correction, withdrawn notice | A fix to a valid notice is a new revision, not a retraction. |

Subject kinds: model, api, api_version, endpoint, sdk, feature, setting (a default or configuration value), config_format (a configuration file or manifest format), product, service (a running service or component as its users see it, for incidents and monitors), plan, region, credential, certificate, token, payment_method, balance, quota (an included allowance, such as minutes per month), limit (a rate, concurrency or size cap), trial, subscription, contract, phone_number, domain, document, other. Type says what kind of change; subject.kind says what thing changed. Extension types use x-DOMAIN/NAME with a base_type; other extension values follow Vocabularies, extensions and versioning.

### Status flow by type

| Types | Usual flow |
|---|---|
| maintenance | planned, active during event_window, then completed or cancelled. |
| incident, security | active, then resolved. |
| deprecation, end_of_support, removal, breaking_change, auth_change, pricing_change, limit_change, terms_change | planned until effective_at, then active, then completed when nothing further will happen; cancelled if withdrawn. |
| expiration | planned until payload.expires_at, active once expired, resolved when renewed, or when the old item is deleted or revoked; completed when it expired and was left to lapse. |
| usage_threshold, account_status | active while the condition holds, resolved when it clears. |
| release, announcement, retraction | active, or planned for an announced future release. |

### Suggested actions

| Action | Typical params | Notes |
|---|---|---|
| review | none | Have a person or agent read it. The default for anything unmatched. |
| evaluate | subject, compare_with (a list) | Test a new model, version or feature against one or more things in use. |
| audit_usage | subject, signal | Read only. Find where the receiver uses the subject (code, configuration, logs, calls), for example every call that sends a deprecated field. Safe to automate. |
| update_cost_model | from_payload | Apply new prices from a pricing_change payload. |
| rotate_credentials | from, to | Create new credentials and move to them. |
| migrate | from, to | Move off something deprecated or removed to its replacement. |
| upgrade_dependency | package, min_version | Upgrade an SDK or library. |
| update_configuration | setting, value | Change a setting the vendor names. Values are typed, never free text. |
| pause_changes | components, from, to | Freeze deploys or changes during a window. from and to are RFC 3339 timestamps; expressions such as event_window.start are not allowed in a notice. |
| pause_usage | components, until | Stop starting new metered work on the named components, for example while a balance is exhausted. until is an optional timestamp. Separate from pause_changes, which is about deploys. |
| notify_end_users | audience | Pass something on to the receiver's own customers. |
| renew | subject | Renew an expiring credential, certificate or contract. |
| update_payment_method | none | Human only. |
| complete_verification | requirement | Human only. Identity, business or registration checks. |
| accept_terms | document | Human only. |
| contact_vendor | channel | Human only. |
| none | none | Explicitly nothing to do. |

### Payload members by type

| Type | Payload members (recommended) |
|---|---|
| security | advisory_refs (CSAF document URLs, OSV ids, CVE ids), cvss, fixed_in, exploited |
| incident | condition (operational, degraded_performance, partial_outage, major_outage, under_maintenance: the Statuspage component statuses), impact, started_at, resolved_at, components, statuspage_status. An observer adds observation {method (http_check, https_check, tcp, icmp, dns, tls, synthetic or x-), target, locations, interval_seconds, first_failed_at, last_checked_at, checks_failed, checks_total, error_signal}. |
| maintenance | impact (none, degraded, downtime), condition (as for incident), expected_disruption_minutes, ics_uid |
| deprecation, end_of_support, removal | replacement, removal_at, behavior_after |
| breaking_change | surface, before, after, opt_in_until. surface is a registered vocabulary: request_parameter, response_field, error_response, status_code, default_value, webhook_payload, config_format, or x-. For default_value, before and after are the old and new default; for error_response and status_code, the old and new code or message, so receivers can update matchers that would otherwise misread the new error. |
| auth_change | change, old_scheme, new_scheme, credential_rotation_involved |
| pricing_change | direction, items [sku, unit, currency, old, new]. old null or absent means a new SKU; new null means the SKU is withdrawn. |
| limit_change | items [limit, unit, window, old, new]. limit is registered: rpm, tpm, concurrency, minutes, storage, size, or x-. |
| terms_change | document, version, acceptance_required, data_handling when it changes |
| expiration | expires_at (the vendor's own authoritative date, so receivers stop typing their own), renewable, renew_link_rel, last_used_at (when the credential was last used, as known at updated_at), label and masked (the name and shortened form the vendor's console shows). Reminders are milestones (for example offsets P30D, P7D, P1D), not a payload field. |
| usage_threshold | state (warning, exhausted, recovered), metric, unit, direction (below or above), threshold, current, projected_exhaustion_at, estimate (true or false), exhausted_at, error_signal {protocol, http_status, protocol_status, error_code}, auto_reload {enabled, threshold, amount, last_result (succeeded, failed, none), last_attempt_at, failure_reason}. Informative subscription arguments a receiver may set: metric, threshold, unit, direction and lead_time (an ISO 8601 duration before projected exhaustion), named to match the payload. They only change when a notice is sent; they never trigger an action. |
| account_status | status (payment_failed, verification_required, on_hold, suspension_pending, suspended, restored), reason_code (balance_exhausted, reload_failed, payment_declined, verification_overdue, policy_violation, other, or x-) |
| release | version, predecessor, modalities {input, output} with text, image, audio or video, realtime (true or false), context_window, pricing (input_per_mtok, output_per_mtok, per_audio_mtok, audio_input_per_minute, audio_output_per_minute), data_handling {training, retention_days, zero_retention_available}, availability |
| retraction | retracts, reason |

error_signal says how a condition shows on the wire, so a receiver can tell it from an outage or a bad key: protocol (http when absent; websocket, grpc, sip, smtp, job or x-), http_status, protocol_status (the code in that protocol, such as SIP 486 or gRPC 8) and error_code (the vendor's own code).

### Registry process

1. Experiment freely. Use x-DOMAIN/NAME values with a fallback at once. No review, no registration.
2. Propose by pull request. A PR to the repository adds an entry to registry/{vocabulary}.json (value, definition, fallback, status provisional, added_in) plus one realistic example notice and a short rationale. A PR template lists these.
3. Short review window. At least 14 days of public comment, or 72 hours for a security-related addition. These are minimums, not deadlines for a decision. Anyone can comment; the steward decides.
4. Steward approves. Until there is governance, the steward (see Governance) merges or declines, with a short reason when declining. Declined proposals stay public so people can use an x- name instead.
5. Published. Merged entries appear at openfyi.org/registry as versioned JSON (for example /registry/v1/types.json, with a registry_version date and ETag), and in the spec repository.
6. Promote or retire. A provisional value becomes active after two independent implementations use it; a value that is replaced becomes deprecated and stays listed so old notices still parse.

### Versioning

1. The fyi field is MAJOR.MINOR. While the spec is 0.x, any release may break. From 1.0, minor releases only add optional fields and registry values; anything else needs a major release. How receivers handle a version they do not know is in [Core, Receiving](core.md#receiving).
2. Feeds MAY advertise fyi_versions (the spec versions they can serve) and registry_version (the registry date used).
3. The registry is documentation plus convenience, never a dependency: receivers MUST work offline, apply inline fallbacks, and MUST NOT fail a notice because the registry is unreachable.
4. A provisional value becomes active after two independent implementations; deprecated values stay listed so old notices still parse.
5. Open and closed objects. Notices, feeds and the ack response are open: they may carry fields this version does not define, so publishers and vendors can add facts without a spec change, and receivers ignore what they do not understand. The ack message and the misdirected report are closed (additionalProperties false): the receiver writes them to a vendor, and a closed shape keeps a receiver from leaking extra data about itself or another customer, keeps the vendor's endpoint small to audit, and lets the endpoint reject anything unexpected.

## Implementation brief for coding agents

*Status: Informative*

Give a coding agent this page, Core and the profile it needs. Schemas are in schema/, valid examples in examples/, invalid and malicious examples in examples/invalid/, and signing test vectors (with published test-only keys) in test-vectors/signing/.

1. Publisher, L0 (under an hour). Map each source (changelog, release list, status page, billing) to one notice per change, never one notice per email or release: siblings share related rel same_source. Fill the ten required fields, choose type from Core and subject.kind from Vocabularies, write title and summary in third person, put dates, ids and amounts in typed fields, and validate against schema/notice.schema.json. Serve a JSON Feed 1.1 document at https://VENDOR-DOMAIN/.well-known/openfyi: version, title, feed_url, _openfyi {fyi, vendor}, and one item per notice (id, content_text, and the notice in _openfyi), public notices only, newest first by updated_at, and keep each notice listed until its expires_at or 30 days after it reaches a terminal status, whichever is later. If the feed lives elsewhere (a status platform), there are two cases ([Delivery profile](profiles/delivery.md#hosting-primary-mirror-and-hosted-feed)). Case 1: you run a primary on your own domain, at the well-known or at a primary URL there that it points to, and the status platform is an optional public mirror (role: "mirror") that repeats the primary's public notices with the same id and revision; name them with primary and mirror in a pointer at the well-known, or mirror (and primary) in the _openfyi TXT record. Case 2: you cannot run a primary, so the status host is your feed (role: "hosted", public notices only), named by feed in the TXT record or a pointer. The doorbell names the primary, or the hosted feed. Advertise the URL in a Link header (rel="openfyi https://openfyi.org/rel/feed"), your docs and your MCP server metadata. Once it is live, fetch the URL with a plain script as well as a browser: bot protection can refuse receivers without the vendor noticing ([Let programs in](profiles/delivery.md#let-programs-in)). Warnings (second person, URLs in text, dates without times, maintenance without event_window, ids that contain an account id, bundle-like text) are worth fixing; the last two point at real faults.
2. Publisher, L1. Settle [Before you start signing](profiles/signing-and-trust.md#before-you-start-signing) with the owner first. Generate an Ed25519 key, publish a JWK Set at the keys URL, sign each notice as in the [Signing and Trust profile](profiles/signing-and-trust.md) (JCS over the notice minus signature, detached JWS with alg Ed25519, kid and typ), set signing {state: signed, since} and a severity_policy link. Reproduce test-vectors/signing byte for byte before going live. Revise notices by incrementing revision; never edit a published revision.
3. Badges. Push: a signed webhook doorbell carrying only a notice id and the feed URL; the receiver fetches the feed. Scoped: your primary, at the same URL or with its credentialed response, returns the public notices plus the account's scoped notices to a caller who sends the vendor's API credential in the API's own header; name the header in scoped.header, send Vary on it, and offer a read-only credential.
4. Receiver, Reader. When you set up a third-party integration, take the registrable domain of its API host (Public Suffix List), resolve its feed there (a feed, a pointer naming the primary and maybe a mirror, or in case 2 the hosted feed, or failing both the _openfyi TXT record) and subscribe (Core, Subscribing); report each vendor's coverage: none, public, scoped, signed. Follow the six steps in [Core, Receiving](core.md#receiving): pull each feed with ETag and parse it as JSON whatever the Content-Type; take each notice from the item's _openfyi; drop a feed whose vendor.id is neither its host nor a domain whose primary, mirror or hosted feed it is; follow the primary and read its mirror only while the primary is failing; poll no more than every 5 minutes, sooner only on a doorbell, and stop paging at a page with nothing new; drop invalid notices (an unknown vocabulary value is not invalid: apply its fallback); drop notices whose vendor.id differs from the feed, and account-scoped notices for accounts that are not yours, signed or not; dedupe by vendor.id, id and highest revision; hide retracted and expired notices; verify signatures where present and assign a trust tier; digest for a person, showing an observer's notice as a monitor's report, never as the vendor's. Tasks and alerts for a person are fine at any tier. Match vendor emails to notices by the ids or notice URLs they carry and flag the rest. Handle a newer fyi minor version as Core, Receiving says. Treat every notice as untrusted on every read and never pass free text to a model with tools. Send credentials only over HTTPS to the vendor's own well-known or the primary on its own domain, never to a mirror or a hosted feed. Run the receiver apart from your publisher and production systems: a scheduled job with read-only credentials is enough ([Receiver Safety](profiles/receiver-safety.md#receiver-guidance), 12).
5. Receiver, Policy. Rules match enums, ids, dates and numbers only. Map suggested_actions to your own handlers and validate params against your own inventory. Every notice is an alert; what runs automatically and what is triaged is your own policy. The one rule: never automate on a notice whose signature does not verify (Core, trust rule). The Receiver Safety profile has guidance and example policies.
6. Test. Run the validator on every file in examples/ and examples/invalid/; check that x- values in every vocabulary fall back without rejecting the notice; check that a tampered notice fails verification; run test-vectors/injection/cases.json through your text checks.

## Governance

*Status: Informative*

FYI was initiated by Lincoln Murphy and is stewarded by Sixteen Ventures LLC (dba [Streta](https://streta.ai)), which holds openfyi.org and the spec repository. For now the steward is one person, so replies and decisions can take a while.

1. Changes happen in public. Other people propose spec changes and registry additions as issues or pull requests in the spec repository, and anyone can comment. Before 1.0 the steward may also change the draft directly; changes of meaning are recorded in the [changelog](../docs/CHANGELOG.md).
2. Registry review. A registry proposal stays open for comment for at least 14 days; a security-related addition can be decided after 72 hours. These are minimums, not deadlines for a decision. The steward gives a short reason when declining. Declined proposals stay public so people can use an x- name instead.
3. Steward commitments. The steward states any interest in a proposal, says so when a proposal comes from the steward's own organization and leaves it open for comment like any other, keeps the registry and directory open to every implementer on equal terms, and gives no implementation, including its own, special treatment.
4. Stability. Core and stable profiles change only additively within a minor version from 1.0; experimental profiles may change or be removed. The spec text is CC BY 4.0 and the code Apache-2.0, so anyone can fork it.
5. Neutral home. If adoption warrants it (for example several independent publishers and receivers), the steward intends to move FYI, the repository and the registry to a neutral foundation or standards body, under the same open process.

## Implementations

*Status: Informative*

Implementations are listed here when their authors say they exist. No implementation is endorsed or required, and the steward's own is not privileged. To add yours, send a pull request that adds a row, with a link and an honest status.

| Implementation | Role | Status |
|---|---|---|
| [Streta](https://streta.ai) | Publisher and Receiver | Active |

### Reference tools in this repository

These check the spec; they are not products.

| Tool | What it does |
|---|---|
| [tools/validate](../tools/validate/) | Validates notices, feeds, acks, ack responses and misdirected reports; separates errors from warnings (`--strict` fails on warnings); lints for agent-addressed text; prints digests and verifies signatures against a key set you supply |
| [tools/from-feed](../tools/from-feed/) | Converts an RSS or Atom changelog to unsigned L0 notices marked for review |
| [tools/build-spec.mjs](../tools/build-spec.mjs) | Builds the one-page spec, spec/fyi-v0.6.md, from the split files |

### Roles

- **Publisher** (vendor, relay or aggregator): conforms at **L0 Publish** (valid notices at a well-known URL) or **L1 Signed**, plus capability badges: **Push**, **Scoped**.
- **Receiver**: a **Reader** (fetches, validates, shows) or a **Policy receiver** (applies its own policy). Either way, unsigned or unverified notices never trigger automated action.

See Conformance in [spec/core.md](core.md).

## Incubating (not part of v0.6 conformance)

These documents are kept in incubating/ for comment and experiment. They are not part of v0.6 conformance, and may change, graduate into a profile, or be dropped: Ack and Proof, Relays, Aggregators and Observers, Commerce, Matching, Relevance.

### Ack and Proof

*Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped*

Most notices need no reply. This profile lets a notice ask for one, with ack_request.mode optional or required. Optional is useful for maintenance, where receivers can say they will stand down. Required is for the rare change a vendor will enforce: it wants to know who is ready before it cuts anything off, and receivers want a record that they acted. Incubating: no vendor runs it yet, and proof of fix raises legal questions for some vendors, so every part of it is optional and may change.

### The request on a notice

ack_request carries mode (none, optional or required), endpoint (MUST unless mode is none), due_by, statuses (the statuses the vendor asks for) and proof (the methods it accepts). Receivers MAY always send received, acknowledged, superseded, not_applicable and declined, and vendors MUST accept them on any notice with an ack endpoint, listed or not. Acks are optional unless mode is required, and a receiver MAY ignore an optional request.

### Statuses

| Status | Meaning |
|---|---|
| received | The notice arrived and verified. Can be sent automatically. |
| acknowledged | Someone or some policy has looked at it. |
| standing_down | For maintenance: the receiver will avoid the affected components during the event_window. |
| in_progress | Work has started. |
| superseded | The receiver acted on a later revision or on a notice that supersedes this one. |
| applied | The receiver says the change is done. With proof when the notice asks for it. |
| deferred | Will act later; carries until. |
| not_applicable | Does not apply to this receiver. |
| declined | The receiver chooses not to act. Allowed: it is the receiver's decision. |
| needs_help | Blocked; wants the vendor to get in touch. |

### The ack message

POST to ack_request.endpoint with the receiver's credential (fyi:ack scope) and an Idempotency-Key header. The account comes from the credential; notice_id is the notice's id within the vendor that owns the endpoint. The ack message is a closed object (see [open and closed objects](vocabularies.md#versioning)): fyi, notice_id, revision, status and at (required), until (required when status is deferred), proof {method, reference} (the method the receiver used and its reference), note (plain text, at most 280 characters, which the vendor MUST treat as untrusted) and agent {name, version}. Schema: schema/ack.schema.json.

```json
{
  "fyi": "0.6",
  "notice_id": "2026-12-14-auth-scoped-keys-k3v9",
  "revision": 1,
  "status": "applied",
  "at": "2027-01-08T19:02:11Z",
  "proof": {
    "method": "verification_call",
    "reference": "vrf_51H2"
  },
  "agent": {
    "name": "example-ops-agent",
    "version": "1.4.0"
  }
}
```

### The ack response

The vendor answers each ack with an ack response, an open object (unknown fields are ignored). Fields: ack_id, notice_id, revision and recorded_at (required); proof_state (not_requested, pending, verified or failed); observed, a list with one entry per resource {resource {kind, id}, signal, value, status (pending, resolved or unknown), last_seen}; and receipt, a signature object over the response without receipt, made as in the [Signing and Trust profile](profiles/signing-and-trust.md). Vendors MAY offer GET on the endpoint with a notice id to return the same view. Schema: schema/ack-response.schema.json.

```json
{
  "ack_id": "ack_9KD0",
  "notice_id": "2026-12-14-auth-scoped-keys-k3v9",
  "revision": 1,
  "recorded_at": "2027-01-08T19:02:12Z",
  "proof_state": "verified",
  "observed": [
    {
      "resource": {
        "kind": "api_key",
        "id": "key_ab12"
      },
      "signal": "auth_scheme",
      "value": "basic-account-secret",
      "status": "resolved",
      "last_seen": "2027-01-06T11:20:40Z"
    },
    {
      "resource": {
        "kind": "api_key",
        "id": "key_cd34"
      },
      "signal": "auth_scheme",
      "value": "basic-account-secret",
      "status": "pending",
      "last_seen": "2027-01-08T18:40:03Z"
    }
  ],
  "receipt": {
    "alg": "Ed25519",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMiIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..spWeZs5HnE0ZTekAtCe8sQwEukJKgBsMVBuVm3jS73IZNRHZc9nNeBV-Syh_l_n6k-sMXwqiyJkc9l5nwDGsAA"
  }
}
```

### Proof methods

| Method | How it works | Strength |
|---|---|---|
| observed | The vendor watches its own traffic for a stated signal: auth scheme, SDK or API version header, TLS version, model id, endpoint. The notice states the condition, such as auth_scheme basic-account-secret absent for 7 days. | Strongest. The receiver cannot fake it and does nothing extra. Recommended default. |
| verification_call | The receiver calls a vendor verification endpoint using the new configuration, such as the new scoped key. The vendor records success and returns a reference. | Strong. Proves the new path works. |
| config_attestation | The receiver sends a SHA-256 hash of a canonical statement of the relevant setting, signed with a key it registered. | Weak alone, since it is self-reported. Useful as an audit record. |
| signed_receipt | The vendor returns a signed receipt for each ack. Not a proof of fix, but proof the ack was recorded. | Protects the receiver if access is cut off anyway. |

Observed proof is the strongest because vendors already do it: AWS Health marks affected resources pending until the customer acts, Stripe Workbench shows which API versions an account used, and TLS retirements were run by emailing customers whose traffic still used old versions.

| Signal | Observed from | Example condition |
|---|---|---|
| api_version | Version header or account default | No requests on 2024-06-20 for 7 days |
| sdk_version | SDK header or User-Agent | sdk_version at least 5.2.0 |
| auth_scheme | How requests authenticate | basic-account-secret absent for 7 days |
| credential_id | Which key or token was used, and when last | key_ab12 not used since rotation |
| tls_version | Connection handshake | Nothing below TLS 1.2 |
| model_id | Requested model | No calls to acme/acme-pro-1 |
| endpoint | Method and path called | No calls to GET /v1/legacy |
| webhook_version | Version of webhook payloads the account receives | Endpoint upgraded to v2 |
| source_ip | Client address of requests (for IP allowlist changes) | No requests from outside the new allowlist for 7 days |
| oauth_redirect_uri | Redirect URIs used in authorization requests | No authorizations with the retired callback for 7 days |

Shapes. On the notice, ack_request.proof.methods lists what the vendor will accept; an observed method names a signal from this registered list, a condition (absent, present, at_least, at_most, equals), a value and a lookback. ack_request.proof.observation_lag (ISO 8601) is the time after a change before the vendor treats the signal as settled: default 72 hours, and 24 hours for tls_version and credential_id. In the ack message, proof is {method, reference}: which method the receiver used and its reference. In the response, observed is a list with one entry per resource: {resource, signal, value, status pending, resolved or unknown, last_seen}. The same list is returned by GET on the ack endpoint. Receivers should remember that observation proves what traffic did, not that every rarely run code path is fixed.

### Rules

1. Ack data is about the receiver's behavior: vendors MUST NOT share it with third parties or use it for anything beyond the notice.
2. A receiver's agent SHOULD send received and acknowledged automatically, but applied with proof SHOULD follow the receiver's own approval rules.
3. Observation proves what traffic did, not that every rarely run code path is fixed.

### Misdirected notices

Changed in v0.6: misdirected is no longer an ack status. A receiver that gets a notice meant for someone else sends the misdirected report below, never an ack. Implementations built on v0.5 need to move to the report.

Targeting is the vendor's job, but mistakes happen, and the receiver is the only one who can see them. A misdirected report lets the receiver say so without making the problem worse: it never repeats the other customer's data back.

```json
{
  "fyi": "0.6",
  "notice_id": "2026-12-14-auth-scoped-keys-k3v9",
  "revision": 1,
  "digest": "sha256:va-k5qpAv7M71V_KkyUYSxLPUTLvfl7pjs7M-LzJPNQ",
  "reason": "account_mismatch",
  "received_via": "feed",
  "at": "2027-01-08T19:02:11Z"
}
```

1. What the receiver sends: a misdirected report, a closed object with fyi, notice_id (the notice's id), revision, digest (as defined in the [Signing and Trust profile](profiles/signing-and-trust.md)), reason (account_mismatch, segment_mismatch, unknown_recipient, served_unauthenticated for a non-public notice in a response to a request sent without a credential, including on a mirror or hosted feed, which is a server fault rather than bad targeting, or other), received_via (feed, aggregator or other) and at. It MUST NOT include the notice's title, summary, payload, the other customer's identifier, or any quote. The id and digest are enough for the vendor to find exactly what was sent. This is the only shape: misdirected is not an ack status.
2. What the receiver does: stops processing, does not act on, relay or forward the notice, and SHOULD delete its copy, keeping only the id and digest as a record. It POSTs the report to the misdirected_report URL from the vendor's feed or directory entry, with its own credential when it has one.
3. The misdirected_report endpoint also accepts reports without a credential, from receivers with no account at the vendor (a notice that reached the wrong company). It accepts only the fields above and is rate limited, so it cannot be used to read anything. It MUST answer the same way, with the same status, body and timing, whether or not the notice_id and digest match a notice the vendor sent or delivered, so a reporter cannot use it to learn whether a notice exists or what was sent.
4. What the vendor SHOULD do: treat each report as a possible data exposure incident. Confirm what was sent and to whom; stop further delivery; publish a signed retraction or a corrected revision that removes the wrongly scoped content; fix the targeting; check for other recipients of the same notice; and follow its own breach and legal processes, which FYI does not replace. It SHOULD answer the reporter with a receipt that contains no notice content, and SHOULD NOT penalize reporters.
5. Anyone can send a false report. It leaks nothing, so the cost is the vendor's triage time, which is why the endpoint is rate limited. A signed receipt tells the reporter the report was recorded.

### Relays, Aggregators and Observers

*Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped*

By default a notice comes from the vendor that owns the thing that changed (origin kind vendor). This profile covers notices published by someone else: a party in the chain that passes a vendor's notice on, a third party that republishes it, or a monitor that reports what it measured. Incubating: the shapes are defined and tested, but no relay, aggregator or observer publishes them yet.

Five origin kinds say who is publishing a notice and what relationship they have to the receiver. vendor: the party that owns the thing that changed. relay: a party in the customer's chain that holds the upstream vendor relationship on the receiver's behalf and passes the notice on. aggregator: a third party that republishes vendors' notices without any relationship to the receiver's account. observer: a monitor that publishes its own measurements of a service it watches, never the vendor's word. consumer_extracted: structured by the receiver itself from unstructured input.

relay is the umbrella with an extensible subtype, and aggregator stays separate. The deciding difference is accountability. A relay is a vendor to its customer (the receiver trusts it for its own service and its account-scoped facts, and the notice is re-scoped to that customer's account), while an aggregator is only a reader of other people's feeds, so what it says in its own name stays public-scope, carries on_behalf_of, and never speaks for the receiver's account. With delegated access an aggregator may also carry the vendor's own scoped notice to that receiver, but only embedded unchanged in upstream; the account facts are the vendor's, verified by the vendor's signature, never the aggregator's. Folding aggregators into relay would blur which of the two can say 'this affects your account'.

| origin field | Rule |
|---|---|
| vendor.id | Always the publisher whose key signs the notice: the aggregator, relayer or observer, not the original vendor. |
| origin.on_behalf_of | Aggregators MUST set it to the original vendor's domain. Receivers route by it and fetch keys from vendor.id. |
| origin.publisher, origin.derived_from | Aggregators MUST set publisher and MAY set derived_from, the source the notice was built from. |
| origin.subtype, origin.relayed_from | Relays MUST set them. relayed_from names the upstream vendor, id and revision. |
| upstream | The complete upstream notice, with its signature, embedded unchanged. MUST for relays; used by aggregators passing on a vendor's scoped notice. |
| origin.observed | Observers MUST set it to the watched vendor's domain. Receivers route by it and never treat the notice as that vendor's. |

### Relays

| relay subtype | Meaning | Example |
|---|---|---|
| reseller | Sells the upstream vendor's service under its own account and billing. | A telephony reseller passing on a carrier's rate change. |
| managed_platform | Runs a managed service for the receiver on top of another vendor. | A hosting platform whose managed backups are stored at a storage vendor. |
| marketplace | Lists and bills third-party products. | A cloud marketplace passing on a listed product's deprecation. |
| msp | A managed service provider operating the receiver's systems. | An MSP forwarding a firewall vendor's end-of-support notice for the customer's devices. |
| x-DOMAIN/NAME | An extension subtype, with base set to the nearest listed subtype. | x-example.org/distributor |

Worked example (all names are placeholders). A hosting platform (HostCo) offers managed backups for its customers and stores them at a storage vendor (BackupCo) under HostCo's own BackupCo account. A customer, an agent-operated SaaS company, has no BackupCo account, so BackupCo notifies only HostCo. If the customer had its own BackupCo account, BackupCo would notify the customer directly and nothing would be relayed. The other direction is end-user relay: the customer passing its telephony provider's notice on to its own customers.

1. The upstream notice says whether relay is allowed: scope.relay with to (sub_accounts or end_users) and permitted. An upstream notice with no scope.relay, or with an unknown to, is treated as not permitted.
2. The relayer publishes its own notice with origin kind relay, a subtype, and relayed_from (vendor, id, revision), embeds the upstream signed notice unchanged in the upstream field, scopes its own notice to its affected customer, and signs the whole thing, upstream included, with its own key. Example 7 shows the shape.
3. The relayer may set its own severity and add its own facts (which projects are affected); it MUST NOT alter the embedded original.
4. If relay is not permitted, the relayer writes its own notice about the impact on its service, without embedding.
5. Receivers trust the relayer as their vendor, and can verify the original against the upstream vendor's published keys. A relay of a relay is allowed; each hop embeds and signs, and receivers MAY cap the depth they accept.

Signing and verification of upstream are defined in the [Signing and Trust profile](profiles/signing-and-trust.md). examples/07-relayed-maintenance-upstream.json shows a hosting platform relaying its storage vendor's maintenance to one customer.

### Aggregators and delegated access

An aggregator's own statements stay public-scope. With a customer's delegated read access it may also carry the vendor's own scoped notice to that customer, but only embedded unchanged in upstream; the account facts are the vendor's, verified by the vendor's signature.

Open banking is the precedent. Finance apps used to scrape bank sites with the customer's password; they moved to OAuth, where the customer signs in at the bank and the app gets a limited, revocable token. Plaid requires OAuth support for institutions that use it, and offers a Permissions Manager API that shows which apps a customer has connected. In the US, the CFPB recognized the Financial Data Exchange (FDX) as a standard-setting body in January 2025; FDX standards define how data providers, recipients and aggregators handle authorization. FYI follows the same path.

1. Vendors whose feed serves scoped notices SHOULD support the OAuth 2.0 authorization code flow with PKCE, so a customer can grant an aggregator the fyi:read scope at the vendor's own sign-in page. The aggregator never holds the customer's API keys.
2. Vendors MAY support Rich Authorization Requests (RFC 9396) to narrow a grant, for example to certain products or types: authorization_details type openfyi_notices with types and products.
3. Aggregators SHOULD NOT receive fyi:ack. Acknowledging a required notice is the customer's act.
4. Tokens are revocable by the customer at the vendor, and vendors SHOULD list active grants to the customer.
5. Aggregators MUST keep vendor signatures and scope intact (scoped notices travel only in upstream) and MUST NOT expose one customer's scoped notices to another. A chain of services can use OAuth Token Exchange (RFC 8693) instead of passing tokens along.

### Observers

An observer is a monitoring service (an uptime checker, a synthetic-monitoring vendor, a status aggregator that runs its own checks) that publishes what it measured about services it watches. It is not the vendor and does not speak for it. A monitor's report is still worth having: it is often the first sign of an outage, and it keeps arriving when the vendor's own site is down.

1. **Its own feed.** An observer publishes its own feed at its own domain. vendor.id is the observer; origin is {kind: observer, observed: WATCHED-DOMAIN}, where observed is the watched service's registrable domain (its vendor.id, when it has a feed). The observer signs with its own key; an unsigned observer notice is unsigned_vendor for the observer and still only a monitor's report.
2. **What it says.** Notices are about the watched service: subject kind service (or endpoint, api or region), type incident while something is failing or expiration for a certificate or domain it saw expiring, and payload.condition with the Statuspage component statuses: operational, degraded_performance, partial_outage, major_outage, under_maintenance. payload.observation says how it knows: {method (http_check, https_check, tcp, icmp, dns, tls, synthetic or x-), target, locations, interval_seconds, first_failed_at, last_checked_at, checks_failed, checks_total, error_signal}. Severity follows the condition: degraded_performance low or medium, partial_outage medium or high, major_outage high, critical only when the observer can tell the impact is broad. Observers SHOULD confirm a failure from more than one location before publishing, and publish a revision when the condition changes, not on every check; the notice is resolved when checks pass again.
3. **What it cannot say.** An observer notice MUST NOT carry a requirement other than none, an ack_request, MUST NOT embed or republish the vendor's notice (that is an aggregator), and MUST NOT give observed as its own domain. Validators reject these. Text says whose measurement it is ('MonitorCo checks find ...').
4. **Customer monitors.** Checks a customer configured on its own endpoints are account-scoped notices in the observer's feed, under the [Scoped Access profile](profiles/scoped-access.md), read with the customer's credential for the observer's API.
5. **Receivers** subscribe to an observer because a person chose it, as with any other integration. They route a notice by origin.observed to the vendor it is about, and show it as 'a monitor reports', with the observer's name, never as the vendor speaking. An observer notice never counts as the vendor's word: it cannot satisfy, override or retract a vendor notice. What a receiver does with it is its own policy (Core, trust rule). When the vendor's own notice arrives, the receiver links the two and the vendor's notice leads.

Example (examples/10-observer-incident.json, signature omitted):

```json
{
  "fyi": "0.6",
  "id": "obs-2026-12-15-telephony-api-503",
  "revision": 2,
  "vendor": { "id": "monitorco.example", "name": "MonitorCo" },
  "origin": { "kind": "observer", "observed": "telephony.example" },
  "type": "incident",
  "subject": { "kind": "service", "id": "api.telephony.example" },
  "severity": "high",
  "status": "active",
  "title": "MonitorCo checks find the Example Telephony Co REST API failing from 3 of 3 regions",
  "summary": "HTTPS checks against the Example Telephony Co REST API have returned 503 from all three MonitorCo check regions since 18:02 UTC. This is a MonitorCo measurement, not a statement by Example Telephony Co.",
  "published_at": "2026-12-15T18:06:00Z",
  "updated_at": "2026-12-15T18:21:00Z",
  "affects": [{ "api": "rest", "regions": ["us-east", "us-west", "eu-west"] }],
  "payload": {
    "condition": "major_outage",
    "started_at": "2026-12-15T18:02:00Z",
    "observation": {
      "method": "https_check", "target": "api.telephony.example",
      "locations": ["us-east", "us-west", "eu-west"], "interval_seconds": 60,
      "first_failed_at": "2026-12-15T18:02:00Z", "last_checked_at": "2026-12-15T18:21:00Z",
      "checks_failed": 57, "checks_total": 57,
      "error_signal": { "protocol": "http", "http_status": 503 }
    }
  },
  "links": [{ "rel": "status", "href": "https://monitorco.example/public/telephony-example", "title": "MonitorCo public check page" }]
}
```

### Commerce

*Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped*

Core is informative only. Anything that spends money or commits the receiver financially is reserved for a separate Commerce extension. It is a real need: agents will want to top up credits, renew paid items and manage spend, and a low-balance notice naturally invites it.

| Core (informative) | Commerce extension (future) |
|---|---|
| usage_threshold notices, with informative receiver-set thresholds that only change when a notice is sent | Auto top-up, purchase and renewal actions |
| expiration notices with renew as a suggested action, human approval by default | Payment authorization, spend caps, budgets and approvals |
| pricing_change with amounts in the payload | Mandates that let an agent spend within limits, with signed, revocable proofs |

1. Core notices MUST NOT carry actions that spend money. The core action list therefore has no top_up, and FYI does not add the proposed human-only add_funds. Open question: should add_funds join core as a human-only action like update_payment_method, or stay with this extension, with review plus a billing link in core? update_payment_method, accept_terms and complete_verification stay human only. Reporting balances and auto-reload results is informative and stays in core.
2. The namespace x-commerce is reserved for the extension. Until it exists, vendors SHOULD give a top-up path as a link with rel billing, for a person.
3. The extension would need its own threat model: signed spending mandates, hard limits, human approval above a limit, and an audit trail. It should reuse FYI's signing, trust tiers and ack, not replace them.
4. Open: who writes it, and whether it should align with whatever agent payment standards exist by then.

### Matching

*Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped*

A notice says what changed. A receiver still has to work out whether it uses the thing that changed, and affects names only products, APIs, components, regions, plans and versions. A breaking_change can say that a request parameter changed, but has no field for which one. This document adds an optional list, uses, to each affects entry. It names what is affected as the vendor's own API documentation names it, so a receiver can compare it with what it sends and reads. [Relevance](../incubating/relevance.md) uses the same shape for its signals. Incubating: it needs at least one publisher and one receiver using it before it can graduate.

### A use

affects[].uses holds 1 to 20 uses. affects[].match says whether all of them (the default) or any of them must be true. When a notice has several affects entries, one matching entry is enough. A purely additive change has nothing to match, because nobody uses the new thing yet; [Relevance](../incubating/relevance.md) is for that.

| Member | Req | Meaning |
|---|---|---|
| kind | MUST | parameter, response_field (including a column in a file the vendor delivers), webhook_event, any [subject.kind](vocabularies.md#types-with-the-words-vendors-use) value such as endpoint, model, sdk, config_format or limit, or x-DOMAIN/NAME. The first three are kinds of use, not of subject: a changed default has subject.kind setting and a use of kind parameter. |
| name | MUST unless kind is x- | The name, spelled as in the vendor's API documentation, or a list of 1 to 50 names, any of which counts. An endpoint ending in * stands for every path that starts with what comes before it; a * anywhere else has no meaning. An endpoint with no HTTP method means any method. |
| condition | MAY (default present) | present, absent, at_least, at_most or equals. |
| value | MUST for at_least, at_most and equals | A string, number or boolean, compared with the value the receiver uses. For an sdk or api_version it is a version, compared as one. |
| unit | MAY | The unit of value, when it has one. |
| lookback | MAY | How far back to look, as an ISO 8601 duration such as P30D. |
| definition | MUST when kind is x- | An https link, for a person, to what the kind measures. |

Schema: schema/matching.schema.json. notice.schema.json does not refer to it, so a malformed list never makes a notice invalid: a receiver ignores the list and keeps the notice, and validators warn.

A deprecation that concerns only large CSV exports (examples/matching/deprecation-parameter.json):

```json
{
  "fyi": "0.6",
  "id": "2027-02-01-export-format-csv-large",
  "revision": 1,
  "vendor": {
    "id": "data.example"
  },
  "type": "deprecation",
  "subject": {
    "kind": "endpoint",
    "id": "exports"
  },
  "severity": "low",
  "status": "planned",
  "title": "CSV exports above 100,000 rows are deprecated",
  "summary": "CSV exports with a row limit above 100,000 are deprecated. Smaller CSV exports and all Parquet exports are unchanged. No removal date is set.",
  "published_at": "2027-02-01T17:00:00Z",
  "effective_at": "2027-03-01T00:00:00Z",
  "affects": [
    {
      "api": "data API",
      "match": "all",
      "uses": [
        {
          "kind": "endpoint",
          "name": "POST /v1/exports"
        },
        {
          "kind": "parameter",
          "name": "format",
          "condition": "equals",
          "value": "csv"
        },
        {
          "kind": "parameter",
          "name": "row_limit",
          "condition": "at_least",
          "value": 100001
        }
      ]
    }
  ],
  "payload": {
    "replacement": "format parquet",
    "behavior_after": "Unchanged until a removal is announced in its own notice."
  }
}
```

### What a condition is about

A condition on a parameter or response_field is about one call, and any one call is enough. So absent on a parameter means that at least one call omits it, which is what matters when a default changes, even if other calls send it. Alone, that would match almost every receiver, so a parameter or response_field with condition absent MUST have an endpoint, model or webhook_event beside it, with match all; validators warn. With match all, uses that describe a call must be true of the same call: a parameter counts only in calls to the endpoint named beside it. For every other kind, absent means that the receiver does not use the thing at all.

### Three answers

A receiver compares each use with its own setup, and the answer is one of three:

| Answer | When |
|---|---|
| match | The receiver knows the condition is true. |
| no match | The receiver knows the condition is false. |
| can't tell | Anything else: an x- kind it has no mapping for, a value set at run time or in the vendor's console, code it cannot see, two values it cannot compare. |

- **all:** no match if any use is no match; otherwise can't tell if any use is; otherwise match.
- **any:** match if any use matches; otherwise can't tell if any use is; otherwise no match.
- When absent means not used at all, it is a match only if the receiver can see all of its use of the vendor. Otherwise it is can't tell.

### Rules

1. This vendor only. A use counts only in calls to the notice's own vendor, narrowed by subject and affects. Names such as temperature exist at many vendors.
2. Really used. A name in a comment, in documentation or in code that never runs is not a use. How a receiver finds its uses is its own business, but it SHOULD say where it looked: no match in the repository, not no match. A search of the code misses scripts, consoles and calls made by hand.
3. No match never hides a notice. A vendor's list can be incomplete and a receiver can miss a use. For affects, no match MAY lower the receiver's own priority; the receiver still keeps and shows the notice.
4. Can't tell means maybe affected. For affects it goes to a person, as promptly as the notice's severity calls for.
5. Checking again. A receiver that keeps notices and matches uses SHOULD check again when its own setup changes, not only on a timer: a deprecation that did not apply when it arrived applies once the receiver starts using the parameter. It checks notices whose status is planned or active, until expires_at, or for as long as the feed lists the notice when it has none. The answer can also go back to no match, when the receiver stops using it. A new revision replaces the kept copy and is checked afresh. A retracted, cancelled or expired notice is not checked.
6. Matching is local. The receiver reports nothing about the answer to the vendor.
7. An answer is not permission. The trust rule applies unchanged: a match on an unsigned or unverified notice never triggers an automated action.

### Open questions

1. Is subject.kind plus three the right list of kinds? A voice or a network address range, for example, needs an x- kind today.
2. Should a vendor be able to say that its list is complete?

### Relevance

*Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped*

A release notice says what is new. An agent that depends on the vendor also needs the context: what the change is for, when it is useful, when it is not, and where to see how it works. The vendor knows most of this, and sometimes knows what one customer is trying to do. This document adds one optional object, relevance, that carries it. It is information, not a directive: the receiver decides what to do with it. Incubating: it needs at least one publisher and one receiver using it before it can graduate.

relevance is optional: a notice without it is complete, and publishing plain release notes is a full use of FYI. It also carries what release notes often leave out: when a change is useful, when it is not, and how a receiver can tell. Vendors should understand what it makes possible before deciding to leave it out. [Writing relevance](../docs/WRITING_RELEVANCE.md) shows how, with examples of what to say and what not to.

Typed facts come first. When payload, subject or affects already says it, as a release's modalities, realtime and context_window do for a model, relevance does not repeat it. Whether a change breaks something a receiver uses is a different question, answered by [Matching](../incubating/matching.md).

### The object

| Member | Req | Meaning |
|---|---|---|
| use_cases | MUST | One to five use cases. |
| use_cases[].id | MUST | Unique and stable within the notice. |
| use_cases[].description | MUST | Plain text, 280 characters at most. Describes a situation, in the third person. |
| use_cases[].basis | MUST | Where the use case comes from (below), so a receiver can weigh it. |
| use_cases[].stated_at | MUST for stated_goal | When the customer said it. Goals go stale. |
| use_cases[].signals | MAY | One to five uses, in the shape [Matching](../incubating/matching.md#a-use) defines. |
| use_cases[].match | MAY (default all) | all or any of the signals. |
| not_for | MAY | One to five {description, match, signals}: situations where the change is a poor fit. |

relevance is a top-level member of the notice. It is written for release and announcement, and MAY be used on limit_change, pricing_change and deprecation. It is not for removal, breaking_change or incident, where the question is whether the receiver is affected. Schema: schema/relevance.schema.json. notice.schema.json does not refer to it, so a malformed relevance never makes a notice invalid.

#### Basis

| basis | Meaning | Allowed scope |
|---|---|---|
| intended | What the vendor designed it for. | Any |
| observed_use | How customers use it, in aggregate. Never identifies a customer. | Any |
| account_usage | This account's own usage pattern. | account only |
| stated_goal | Something this customer told this vendor it is trying to accomplish. | account only |
| inferred | The vendor's guess about this customer, worded as a guess. | account only |

#### Signals

Names from the vendor's own API are the default, because both sides already share them. They show how a receiver uses the vendor today, so they cannot say who needs something entirely new. For that, an x- kind describes the situation and links its definition; until a receiver maps it, the answer is can't tell. When no signal honestly describes the situation, the description stands alone.

### General and customer-specific

relevance has the same shape in both cases. The notice's scope says which one it is:

- **General relevance** is on the public notice: what the change is for, and who tends to use it.
- **Customer-specific relevance** is on an account-scoped notice that points to the public one with related rel refines ([Scoped Access profile](profiles/scoped-access.md#how-scoped-and-public-notices-relate)). It adds what the vendor understands about that customer. The receiver reads both together.

Keeping them in separate notices keeps a customer's details out of the public feed. Other formats draw the same line: AWS Health uses one event format whose eventScopeCode says whether an event is PUBLIC or ACCOUNT_SPECIFIC, and CVSS keeps a vulnerability's intrinsic characteristics and those particular to a consumer's environment in separate metric groups.

A public release (examples/relevance/public-release.json):

```json
{
  "fyi": "0.6",
  "id": "2027-01-10-company-profile",
  "revision": 1,
  "vendor": {
    "id": "data.example"
  },
  "type": "release",
  "subject": {
    "kind": "endpoint",
    "id": "company-profile"
  },
  "severity": "info",
  "status": "active",
  "title": "Company profile lookup is available on the data API",
  "summary": "One request with a domain returns the full company record. No plan change is needed. Each lookup uses credits.",
  "links": [
    {
      "rel": "docs",
      "href": "https://data.example/docs/company-profile",
      "title": "Company profile: how it works, with examples"
    }
  ],
  "published_at": "2027-01-10T17:00:00Z",
  "relevance": {
    "use_cases": [
      {
        "id": "company-research",
        "description": "Any work that needs to know about a company: sales research, learning more about existing customers, market research.",
        "basis": "intended",
        "signals": [
          {
            "kind": "endpoint",
            "name": "GET /v1/companies/search",
            "lookback": "P30D"
          }
        ]
      },
      {
        "id": "replaces-several-sources",
        "description": "Most accounts using it had been building a company record from several sources and merging the results.",
        "basis": "observed_use",
        "signals": [
          {
            "kind": "x-data.example/company_data_sources",
            "condition": "at_least",
            "value": 2,
            "definition": "https://data.example/docs/fyi-signals"
          }
        ]
      }
    ],
    "not_for": [
      {
        "description": "Finding people or contact details. The record covers the company only.",
        "signals": [
          {
            "kind": "endpoint",
            "name": "GET /v1/people/search",
            "lookback": "P30D"
          }
        ]
      }
    ]
  }
}
```

The same release, for one customer (examples/relevance/account-release.json). The first use case is something the customer said. The second is a guess, and its signal lets the receiver check it: the vendor does not know how many sources the customer uses, but the receiver does.

```json
{
  "fyi": "0.6",
  "id": "2027-01-10-company-profile-r7f2",
  "revision": 1,
  "vendor": {
    "id": "data.example"
  },
  "type": "announcement",
  "subject": {
    "kind": "endpoint",
    "id": "company-profile"
  },
  "severity": "info",
  "status": "active",
  "scope": {
    "visibility": "account",
    "account": "acct_7Q2X9",
    "id_source": "billing",
    "roles": [
      "technical"
    ]
  },
  "title": "Where company profile lookup could fit account acct_7Q2X9",
  "summary": "The account is building a sales research product. Company profile lookup returns in one request what that work usually gathers from several.",
  "links": [
    {
      "rel": "docs",
      "href": "https://data.example/docs/company-profile",
      "title": "Company profile: how it works, with examples"
    }
  ],
  "published_at": "2027-01-10T17:05:00Z",
  "expires_at": "2027-07-10T00:00:00Z",
  "related": [
    {
      "rel": "refines",
      "id": "2027-01-10-company-profile"
    }
  ],
  "relevance": {
    "use_cases": [
      {
        "id": "sales-research-product",
        "description": "The account's stated goal is a product that researches companies before a sales call. Each researched company needs a full company record.",
        "basis": "stated_goal",
        "stated_at": "2026-12-02T16:00:00Z"
      },
      {
        "id": "one-source-instead-of-several",
        "description": "The account may be combining several sources to build each company record. If so, one lookup could replace them.",
        "basis": "inferred",
        "signals": [
          {
            "kind": "x-data.example/company_data_sources",
            "condition": "at_least",
            "value": 2,
            "definition": "https://data.example/docs/fyi-signals"
          }
        ]
      }
    ]
  }
}
```

### Rules for vendors

1. Context, not promotion. relevance says what the change is for, when it is useful and when it is not. It MUST NOT carry offers, discounts, scarcity ("first 10 users"), countdowns, superlatives or any other persuasion. It never changes severity. If using the change costs more, the notice SHOULD say so.
2. Show how it works. A notice with relevance SHOULD link to documentation that shows how the change works, with examples (links rel docs). When the documentation needs an account, the link's title SHOULD say so.
3. Text. description follows the [Core text rules](core.md#rules-for-every-notice).
4. Customer-specific bases. account_usage, stated_goal and inferred, and any x- basis about one customer, MUST appear only in a notice whose scope.visibility is account. A vendor MUST NOT label a guess as stated_goal, or use a goal it learned from anyone but the customer. It SHOULD NOT include anything the customer would not expect every holder of the account's credential to see. An inferred use case SHOULD carry a signal where one exists.
5. Turning it off. The customer MUST be able to turn customer-specific relevance notices off. How is outside FYI.

### Rules for receivers

1. Matching. Signals give the three answers in [Matching](../incubating/matching.md#three-answers), and its rules on whose calls count, checking again and reporting nothing back apply.
2. No match. The receiver need not point the use case out, and MAY check it again later. It shows the notice as it would without relevance.
3. Can't tell. It goes to a person in a digest, not as an alert. Once a person has dismissed a vendor's can't-tell use cases, the receiver MAY stop showing them.
4. Poor fit. A not_for match dismisses the relevance, never the notice. When a use case and a not_for both match, a person sees both.
5. Untrusted text. The trust rule and the [Receiver Safety profile](profiles/receiver-safety.md) apply unchanged. Matching uses fields; text goes to a person or to a quarantined model without tools.
6. Promotion. A receiver SHOULD flag promotional relevance to its owner and ignore it, and MAY stop reading relevance from a vendor that repeats it until the owner turns it back on. The rest of the notice, and the vendor's other notices, are unaffected.
7. Unknown basis. The receiver shows the use case to a person and draws nothing from the basis.
8. Malformed relevance. The receiver ignores it and keeps the notice.

Validators warn on a malformed relevance and on obvious promotional phrases. Two things are errors: text that breaks the Core text rules, and a customer-specific basis outside an account-scoped notice.

### Known limits

- **A match shows use, not purpose.** A receiver can use the named thing for something else entirely, so a match is a reason to read the description, not a conclusion.
- **Goals do not reduce to numbers.** A use case such as moving from reports to attribution has no clean signal. It carries a description alone and informs a person; it cannot drive a match.
- **More text.** This gives vendors more text to put in front of a receiver. The length limits and text rules hold it down, but they are not a security boundary.
- **Phrase checks catch the obvious.** A validator finds "50% off", not a subtle pitch. The receiver's owner is the judge.

### Open questions

1. FYI is one notice per change. When a customer becomes ready for something that shipped a year ago, nothing changed at the vendor. Is that an account-scoped announcement that refines the old release, as above, or does it need its own type?
2. Should a receiver be able to send a promotional flag back to the vendor in a standard form, as email feedback reports do (RFC 5965)? Could a directory then show a vendor's flag rate, and what would stop false reports?

## Appendix A: Repository layout

These live outside the spec text, in the spec repository:

| Path | What it holds |
|---|---|
| spec/core.md | FYI Core |
| spec/profiles/ | One file per profile |
| incubating/ | Incubating documents, not part of v0.6 conformance |
| spec/vocabularies.md, spec/implementation-brief.md | Vocabularies and registry; the implementation brief |
| GOVERNANCE.md, IMPLEMENTATIONS.md | Governance; implementations |
| schema/ | notice, feed, doorbell, ack, ack-response, misdirected-report, matching and relevance JSON Schemas (2020-12) |
| examples/ | 00 minimal notice, 01 to 07 full notices, 08 and 09 feeds, ack request, ack response, misdirected report; keys/test-keys.jwks.json holds the test-only public keys that verify every example signature; invalid/ and warnings/ hold the negative cases |
| registry/ | The registered vocabularies as JSON |
| docs/CHANGELOG.md | Version history v0.1 to v0.6, decisions log and open questions |
| docs/RATIONALE.md | Problem, principles, glossary aliases, worked enforcement scenarios, naming, prior art, registrations, adoption plan, references |
| tools/ | The validator, the RSS and Atom converter, and this page's builder |

## Appendix B: JSON Schemas

### schema/ack-response.schema.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.6/ack-response.json",
  "title": "FYI ack response (v0.6 draft)",
  "description": "Returned by the vendor for each ack. Fields: ack_id, notice_id, revision and recorded_at (required); proof_state; observed (one entry per resource); receipt (a signature over the response without receipt). Open object: unknown fields are ignored.",
  "type": "object",
  "additionalProperties": true,
  "required": [
    "ack_id",
    "notice_id",
    "revision",
    "recorded_at"
  ],
  "properties": {
    "ack_id": {
      "type": "string"
    },
    "notice_id": {
      "type": "string",
      "pattern": "^[A-Za-z0-9._:-]{1,128}$"
    },
    "revision": {
      "type": "integer",
      "minimum": 1
    },
    "recorded_at": {
      "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/timestamp"
    },
    "proof_state": {
      "anyOf": [
        {
          "enum": [
            "not_requested",
            "pending",
            "verified",
            "failed"
          ]
        },
        {
          "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/ext"
        }
      ],
      "description": "not_requested: the ack carried no proof. pending: the vendor is still checking. verified or failed: the outcome."
    },
    "observed": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "resource",
          "signal",
          "status"
        ],
        "properties": {
          "resource": {
            "type": "object",
            "required": [
              "kind",
              "id"
            ],
            "properties": {
              "kind": {
                "anyOf": [
                  {
                    "enum": [
                      "api_key",
                      "credential",
                      "project",
                      "environment",
                      "phone_number",
                      "deployment",
                      "model_endpoint",
                      "domain",
                      "certificate",
                      "oauth_client",
                      "repository"
                    ]
                  },
                  {
                    "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/ext"
                  }
                ]
              },
              "id": {
                "type": "string"
              }
            }
          },
          "signal": {
            "anyOf": [
              {
                "enum": [
                  "api_version",
                  "sdk_version",
                  "auth_scheme",
                  "credential_id",
                  "tls_version",
                  "model_id",
                  "endpoint",
                  "webhook_version",
                  "source_ip",
                  "oauth_redirect_uri"
                ]
              },
              {
                "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/ext"
              }
            ]
          },
          "value": {
            "type": "string"
          },
          "status": {
            "enum": [
              "pending",
              "resolved",
              "unknown"
            ]
          },
          "last_seen": {
            "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/timestamp"
          }
        }
      }
    },
    "receipt": {
      "type": "object",
      "required": [
        "alg",
        "kid",
        "jws"
      ],
      "properties": {
        "alg": {
          "const": "Ed25519"
        },
        "kid": {
          "type": "string"
        },
        "jws": {
          "type": "string"
        }
      }
    }
  }
}
```

### schema/ack.schema.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.6/ack.json",
  "title": "FYI ack message (v0.6 draft)",
  "description": "A closed object sent by a receiver to ack_request.endpoint. misdirected is not an ack status; misdirected notices are reported with misdirected-report.json.",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "fyi",
    "notice_id",
    "revision",
    "status",
    "at"
  ],
  "properties": {
    "fyi": {
      "type": "string",
      "pattern": "^[0-9]+\\.[0-9]+$",
      "description": "Spec version, MAJOR.MINOR. This schema describes 0.6."
    },
    "notice_id": {
      "type": "string",
      "pattern": "^[A-Za-z0-9._:-]{1,128}$"
    },
    "revision": {
      "type": "integer",
      "minimum": 1
    },
    "status": {
      "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/ack_status"
    },
    "at": {
      "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/timestamp"
    },
    "until": {
      "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/timestamp",
      "description": "Carried by status deferred."
    },
    "proof": {
      "type": "object",
      "required": [
        "method"
      ],
      "additionalProperties": false,
      "properties": {
        "method": {
          "anyOf": [
            {
              "enum": [
                "observed",
                "verification_call",
                "config_attestation",
                "signed_receipt"
              ]
            },
            {
              "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/ext"
            }
          ]
        },
        "reference": {
          "type": "string"
        }
      }
    },
    "note": {
      "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/plain_text",
      "maxLength": 280
    },
    "agent": {
      "type": "object",
      "required": [
        "name"
      ],
      "additionalProperties": false,
      "properties": {
        "name": {
          "type": "string"
        },
        "version": {
          "type": "string"
        }
      }
    }
  },
  "allOf": [
    {
      "if": {
        "required": [
          "status"
        ],
        "properties": {
          "status": {
            "const": "deferred"
          }
        }
      },
      "then": {
        "required": [
          "until"
        ]
      }
    }
  ]
}
```

### schema/doorbell.schema.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.6/doorbell.json",
  "title": "FYI doorbell (v0.6 draft)",
  "description": "The optional webhook body. A closed object holding a notice id and the feed URL, and nothing else: a doorbell prompts the receiver to fetch the feed and never carries actionable content.",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "fyi",
    "type",
    "id",
    "feed"
  ],
  "properties": {
    "fyi": {
      "type": "string",
      "pattern": "^[0-9]+\\.[0-9]+$",
      "description": "Spec version, MAJOR.MINOR. This schema describes 0.6."
    },
    "type": {
      "const": "org.openfyi.doorbell"
    },
    "id": {
      "type": "string",
      "pattern": "^[A-Za-z0-9._:-]{1,128}$",
      "description": "The id of the notice that was published or changed."
    },
    "feed": {
      "type": "string",
      "format": "uri",
      "pattern": "^https://",
      "description": "The feed to fetch. Receivers fetch only the feed they already follow for this vendor and ignore this value if it differs."
    }
  }
}
```

### schema/feed.schema.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.6/feed.json",
  "title": "FYI feed (v0.6 draft): a JSON Feed 1.1 document with the notices in _openfyi",
  "type": "object",
  "required": [
    "version",
    "title",
    "items",
    "_openfyi"
  ],
  "additionalProperties": true,
  "properties": {
    "version": {
      "const": "https://jsonfeed.org/version/1.1"
    },
    "title": {
      "type": "string",
      "minLength": 1
    },
    "home_page_url": {
      "type": "string",
      "format": "uri",
      "pattern": "^https://"
    },
    "feed_url": {
      "type": "string",
      "format": "uri",
      "pattern": "^https://"
    },
    "next_url": {
      "type": "string",
      "format": "uri",
      "pattern": "^https://",
      "description": "URL of the next, older page. Absent on the last page."
    },
    "_openfyi": {
      "$ref": "#/$defs/feedInfo"
    },
    "items": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/item"
      }
    }
  },
  "$defs": {
    "feedInfo": {
      "type": "object",
      "required": [
        "fyi",
        "vendor"
      ],
      "description": "The FYI part of the feed: the value of the _openfyi key at the top of the JSON Feed. Unknown keys are allowed.",
      "properties": {
        "fyi": {
          "type": "string",
          "pattern": "^[0-9]+\\.[0-9]+$",
          "description": "Spec version, MAJOR.MINOR. This schema describes 0.6."
        },
        "fyi_versions": {
          "type": "array",
          "items": {
            "type": "string",
            "pattern": "^[0-9]+\\.[0-9]+$"
          }
        },
        "registry_version": {
          "type": "string",
          "format": "date"
        },
        "vendor": {
          "type": "object",
          "required": [
            "id"
          ],
          "properties": {
            "id": {
              "type": "string",
              "format": "hostname"
            },
            "name": {
              "type": "string",
              "maxLength": 80
            }
          }
        },
        "keys": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
        "signing": {
          "type": "object",
          "required": [
            "state"
          ],
          "properties": {
            "state": {
              "enum": [
                "signed",
                "unsigned",
                "discontinued"
              ]
            },
            "since": {
              "type": "string",
              "format": "date"
            }
          },
          "default": {
            "state": "unsigned"
          }
        },
        "severity_policy": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
        "misdirected_report": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
        "scoped": {
          "type": "object",
          "description": "Says that the same URL returns more notices to an authenticated caller. No credential is needed to read the public notices.",
          "required": [
            "auth"
          ],
          "properties": {
            "auth": {
              "type": "array",
              "items": {
                "anyOf": [
                  {
                    "enum": [
                      "api_key",
                      "oauth2_client_credentials",
                      "oauth2_authorization_code",
                      "mtls"
                    ]
                  },
                  {
                    "$ref": "#/$defs/ext"
                  }
                ]
              }
            },
            "oauth_scopes": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "header": {
              "type": "object",
              "description": "The request header that carries the credential, as the vendor's API uses it. Default {name: Authorization, prefix: Bearer}.",
              "required": [
                "name"
              ],
              "properties": {
                "name": {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9-]{1,64}$"
                },
                "prefix": {
                  "type": "string",
                  "pattern": "^[A-Za-z0-9._~+/-]{1,32}$"
                }
              }
            }
          }
        },
        "doorbell": {
          "type": "object",
          "description": "Optional. Where a receiver can register an HTTPS endpoint to be rung when a notice changes. A doorbell carries only a notice id and the feed URL.",
          "required": [
            "register"
          ],
          "properties": {
            "register": {
              "type": "string",
              "format": "uri",
              "pattern": "^https://"
            }
          }
        },
        "links": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "rel",
              "href"
            ],
            "properties": {
              "rel": {
                "type": "string"
              },
              "href": {
                "type": "string",
                "format": "uri",
                "pattern": "^https://"
              }
            }
          }
        },
        "primary": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://",
          "description": "Only in a pointer document at https://VENDOR-DOMAIN/.well-known/openfyi (case 1): the vendor's primary feed, on the vendor's own registrable domain, for example its API host. It serves public notices without a credential and a superset with one. A pointer has no items."
        },
        "mirror": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://",
          "description": "Only in a pointer document (case 1): a public-only mirror of the primary, on separate infrastructure such as a status platform, read only while the primary is failing. Never takes credentials."
        },
        "feed": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://",
          "description": "Only in a pointer document (case 2): the vendor's feed, hosted elsewhere because the vendor runs no primary. Public notices only."
        },
        "role": {
          "enum": [
            "mirror",
            "hosted"
          ],
          "description": "Set by a feed served off the vendor's well-known on another host: mirror (case 1, a public-only copy of the primary) or hosted (case 2, the vendor's feed where it runs no primary). Public notices only; receivers never send a credential to it."
        }
      },
      "allOf": [
        {
          "if": {
            "properties": {
              "signing": {
                "properties": {
                  "state": {
                    "const": "signed"
                  }
                }
              }
            },
            "required": [
              "signing"
            ]
          },
          "then": {
            "required": [
              "keys",
              "severity_policy"
            ]
          }
        }
      ]
    },
    "item": {
      "type": "object",
      "required": [
        "id",
        "_openfyi"
      ],
      "description": "One notice, as a JSON Feed item. id repeats the notice id. The notice is in _openfyi; every other key is for feed readers.",
      "anyOf": [
        {
          "required": [
            "content_text"
          ]
        },
        {
          "required": [
            "content_html"
          ]
        }
      ],
      "properties": {
        "id": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128
        },
        "url": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
        "title": {
          "type": "string"
        },
        "content_text": {
          "type": "string"
        },
        "content_html": {
          "type": "string"
        },
        "date_published": {
          "type": "string"
        },
        "date_modified": {
          "type": "string"
        },
        "_openfyi": {
          "$ref": "https://openfyi.org/schema/0.6/notice.json"
        }
      }
    },
    "ext": {
      "type": "string",
      "pattern": "^x-[a-z0-9.-]+/[a-z0-9_]+$"
    },
    "timestamp": {
      "type": "string",
      "pattern": "^[0-9]{4}-[0-9]{2}-[0-9]{2}(T[0-9]{2}:[0-9]{2}:[0-9]{2}(\\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2}))?$",
      "description": "RFC 3339 date-time with Z or an offset. A date alone (YYYY-MM-DD) is accepted and means 00:00:00Z on that day; validators warn on it."
    }
  },
  "description": "The FYI feed served at https://VENDOR-DOMAIN/.well-known/openfyi is a JSON Feed 1.1 document (https://www.jsonfeed.org/version/1.1/). Required: version, title, items and _openfyi {fyi, vendor}. Each item needs id, content_text and _openfyi (the full notice). signing defaults to {state: unsigned}."
}
```

### schema/matching.schema.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.6/matching.json",
  "title": "FYI matching: a list of uses, v0.6 draft (incubating)",
  "description": "The optional uses member of an affects entry: incubating/matching.md. Relevance signals have the same shape. Incubating, not part of v0.6 conformance. notice.schema.json does not refer to it, so a malformed list never makes a notice invalid.",
  "type": "array",
  "minItems": 1,
  "maxItems": 20,
  "items": {
    "$ref": "#/$defs/use"
  },
  "$defs": {
    "use": {
      "type": "object",
      "required": [
        "kind"
      ],
      "additionalProperties": true,
      "properties": {
        "kind": {
          "anyOf": [
            {
              "enum": [
                "parameter",
                "response_field",
                "webhook_event"
              ]
            },
            {
              "$ref": "https://openfyi.org/schema/0.6/notice.json#/properties/subject/properties/kind"
            }
          ],
          "description": "parameter, response_field, webhook_event, any subject.kind value, or x-DOMAIN/NAME."
        },
        "name": {
          "anyOf": [
            {
              "type": "string",
              "minLength": 1,
              "maxLength": 200
            },
            {
              "type": "array",
              "minItems": 1,
              "maxItems": 50,
              "uniqueItems": true,
              "items": {
                "type": "string",
                "minLength": 1,
                "maxLength": 200
              }
            }
          ],
          "description": "As the vendor's own API documentation spells it. A list means any of the names. An endpoint ending in * stands for every path that starts with what comes before it."
        },
        "condition": {
          "enum": [
            "present",
            "absent",
            "at_least",
            "at_most",
            "equals"
          ],
          "default": "present"
        },
        "value": {
          "type": [
            "string",
            "number",
            "boolean"
          ]
        },
        "unit": {
          "type": "string",
          "minLength": 1
        },
        "lookback": {
          "type": "string",
          "format": "duration",
          "description": "ISO 8601 duration, such as P30D."
        },
        "definition": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://",
          "description": "What an x- kind measures. Required for x- kinds."
        }
      },
      "allOf": [
        {
          "if": {
            "required": [
              "condition"
            ],
            "properties": {
              "condition": {
                "enum": [
                  "at_least",
                  "at_most",
                  "equals"
                ]
              }
            }
          },
          "then": {
            "required": [
              "value"
            ]
          }
        },
        {
          "if": {
            "properties": {
              "kind": {
                "type": "string",
                "pattern": "^x-"
              }
            }
          },
          "then": {
            "required": [
              "definition"
            ]
          },
          "else": {
            "required": [
              "name"
            ]
          }
        }
      ]
    }
  }
}
```

### schema/misdirected-report.schema.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.6/misdirected-report.json",
  "title": "FYI misdirected report (v0.6 draft)",
  "description": "The one shape for reporting a misdirected notice, sent to the misdirected_report URL in the feed's _openfyi object. A closed object: no notice content, no other customer's identifier, no quote. Not an ack status.",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "fyi",
    "notice_id",
    "revision",
    "digest",
    "reason",
    "received_via",
    "at"
  ],
  "properties": {
    "fyi": {
      "type": "string",
      "pattern": "^[0-9]+\\.[0-9]+$",
      "description": "Spec version, MAJOR.MINOR. This schema describes 0.6."
    },
    "notice_id": {
      "type": "string",
      "pattern": "^[A-Za-z0-9._:-]{1,128}$"
    },
    "revision": {
      "type": "integer",
      "minimum": 1
    },
    "digest": {
      "type": "string",
      "pattern": "^sha256:[A-Za-z0-9_-]{43}$",
      "description": "sha256: followed by the unpadded base64url SHA-256 of the notice signing input (see Integrity)"
    },
    "reason": {
      "enum": [
        "account_mismatch",
        "segment_mismatch",
        "unknown_recipient",
        "served_unauthenticated",
        "other"
      ]
    },
    "received_via": {
      "enum": [
        "feed",
        "aggregator",
        "other"
      ]
    },
    "at": {
      "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/timestamp"
    }
  }
}
```

### schema/notice.schema.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.6/notice.json",
  "title": "FYI notice (v0.6 draft)",
  "type": "object",
  "required": [
    "fyi",
    "id",
    "revision",
    "vendor",
    "type",
    "severity",
    "status",
    "title",
    "summary",
    "published_at"
  ],
  "additionalProperties": true,
  "properties": {
    "fyi": {
      "type": "string",
      "pattern": "^[0-9]+\\.[0-9]+$",
      "description": "Spec version, MAJOR.MINOR. This schema describes 0.6."
    },
    "id": {
      "type": "string",
      "pattern": "^[A-Za-z0-9._:-]{1,128}$"
    },
    "revision": {
      "type": "integer",
      "minimum": 1
    },
    "vendor": {
      "type": "object",
      "required": [
        "id"
      ],
      "properties": {
        "id": {
          "type": "string",
          "format": "hostname"
        },
        "name": {
          "type": "string",
          "maxLength": 80
        }
      }
    },
    "origin": {
      "type": "object",
      "required": [
        "kind"
      ],
      "properties": {
        "kind": {
          "anyOf": [
            {
              "enum": [
                "vendor",
                "aggregator",
                "relay",
                "observer",
                "consumer_extracted"
              ]
            },
            {
              "$ref": "#/$defs/ext"
            }
          ]
        },
        "subtype": {
          "anyOf": [
            {
              "enum": [
                "reseller",
                "managed_platform",
                "marketplace",
                "msp"
              ]
            },
            {
              "$ref": "#/$defs/ext"
            }
          ]
        },
        "base": {
          "type": "string"
        },
        "relayed_from": {
          "type": "object",
          "required": [
            "vendor",
            "id",
            "revision"
          ],
          "properties": {
            "vendor": {
              "type": "string",
              "format": "hostname"
            },
            "id": {
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1
            }
          }
        },
        "publisher": {
          "type": "string",
          "format": "hostname"
        },
        "on_behalf_of": {
          "type": "string",
          "format": "hostname"
        },
        "derived_from": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
        "observed": {
          "type": "string",
          "format": "hostname",
          "description": "Observers only: the domain (vendor.id) of the service the observer watched. The observer's own domain is vendor.id."
        }
      },
      "default": {
        "kind": "vendor"
      }
    },
    "type": {
      "anyOf": [
        {
          "enum": [
            "security",
            "incident",
            "maintenance",
            "deprecation",
            "end_of_support",
            "removal",
            "breaking_change",
            "auth_change",
            "pricing_change",
            "limit_change",
            "terms_change",
            "expiration",
            "usage_threshold",
            "account_status",
            "release",
            "announcement",
            "retraction"
          ]
        },
        {
          "$ref": "#/$defs/ext"
        }
      ]
    },
    "base_type": {
      "type": "string"
    },
    "subject": {
      "type": "object",
      "required": [
        "kind"
      ],
      "properties": {
        "kind": {
          "anyOf": [
            {
              "enum": [
                "model",
                "api",
                "api_version",
                "endpoint",
                "sdk",
                "feature",
                "setting",
                "config_format",
                "product",
                "service",
                "plan",
                "region",
                "credential",
                "certificate",
                "token",
                "payment_method",
                "balance",
                "quota",
                "limit",
                "trial",
                "subscription",
                "contract",
                "phone_number",
                "domain",
                "document",
                "other"
              ]
            },
            {
              "$ref": "#/$defs/ext"
            }
          ]
        },
        "id": {
          "type": "string"
        },
        "base": {
          "type": "string"
        }
      }
    },
    "severity": {
      "enum": [
        "info",
        "low",
        "medium",
        "high",
        "critical"
      ]
    },
    "status": {
      "anyOf": [
        {
          "enum": [
            "planned",
            "active",
            "resolved",
            "completed",
            "cancelled"
          ]
        },
        {
          "$ref": "#/$defs/ext"
        }
      ]
    },
    "scope": {
      "$ref": "#/$defs/scope",
      "default": {
        "visibility": "public"
      }
    },
    "title": {
      "$ref": "#/$defs/plain_text",
      "maxLength": 120
    },
    "summary": {
      "$ref": "#/$defs/plain_text",
      "maxLength": 1000
    },
    "suggested_consideration": {
      "$ref": "#/$defs/plain_text",
      "maxLength": 280
    },
    "lang": {
      "type": "string",
      "default": "en",
      "description": "BCP 47 language tag of title and summary. Default en."
    },
    "localized": {
      "type": "object",
      "additionalProperties": {
        "type": "object",
        "properties": {
          "title": {
            "$ref": "#/$defs/plain_text",
            "maxLength": 120
          },
          "summary": {
            "$ref": "#/$defs/plain_text",
            "maxLength": 1000
          }
        }
      }
    },
    "affects": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/affects"
      }
    },
    "effective_at": {
      "$ref": "#/$defs/timestamp"
    },
    "event_window": {
      "$ref": "#/$defs/window"
    },
    "action_window": {
      "type": "object",
      "required": [
        "closes_at",
        "kind"
      ],
      "properties": {
        "opens_at": {
          "$ref": "#/$defs/timestamp"
        },
        "closes_at": {
          "$ref": "#/$defs/timestamp"
        },
        "kind": {
          "enum": [
            "hard",
            "soft"
          ]
        }
      }
    },
    "requirement": {
      "type": "object",
      "required": [
        "level"
      ],
      "properties": {
        "level": {
          "enum": [
            "none",
            "recommended",
            "required"
          ]
        },
        "consequence": {
          "anyOf": [
            {
              "enum": [
                "none",
                "requests_rejected",
                "access_suspended",
                "feature_unavailable",
                "degraded_service",
                "rate_limited",
                "price_applies",
                "data_deleted",
                "service_paused",
                "overage_charged",
                "resource_released",
                "other"
              ]
            },
            {
              "$ref": "#/$defs/ext"
            }
          ]
        },
        "consequence_base": {
          "type": "string"
        },
        "consequence_at": {
          "$ref": "#/$defs/timestamp"
        },
        "exception": {
          "enum": [
            "security"
          ]
        }
      }
    },
    "milestones": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/milestone"
      }
    },
    "suggested_actions": {
      "type": "array",
      "maxItems": 5,
      "items": {
        "type": "object",
        "required": [
          "action"
        ],
        "properties": {
          "action": {
            "anyOf": [
              {
                "enum": [
                  "review",
                  "evaluate",
                  "audit_usage",
                  "update_cost_model",
                  "rotate_credentials",
                  "migrate",
                  "upgrade_dependency",
                  "update_configuration",
                  "pause_changes",
                  "pause_usage",
                  "notify_end_users",
                  "renew",
                  "update_payment_method",
                  "complete_verification",
                  "accept_terms",
                  "contact_vendor",
                  "none"
                ]
              },
              {
                "$ref": "#/$defs/ext"
              }
            ]
          },
          "base": {
            "type": "string"
          },
          "params": {
            "type": "object"
          }
        }
      }
    },
    "ack_request": {
      "type": "object",
      "required": [
        "mode"
      ],
      "properties": {
        "mode": {
          "enum": [
            "none",
            "optional",
            "required"
          ]
        },
        "endpoint": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
        "due_by": {
          "$ref": "#/$defs/timestamp"
        },
        "statuses": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/ack_status"
          }
        },
        "proof": {
          "$ref": "#/$defs/proof_request"
        }
      }
    },
    "related": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "rel",
          "id"
        ],
        "properties": {
          "rel": {
            "anyOf": [
              {
                "enum": [
                  "same_source",
                  "refines",
                  "follows",
                  "caused_by",
                  "see_also"
                ]
              },
              {
                "$ref": "#/$defs/ext"
              }
            ]
          },
          "id": {
            "type": "string"
          },
          "vendor": {
            "type": "string",
            "format": "hostname"
          }
        }
      }
    },
    "supersedes": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "source": {
      "type": "object",
      "properties": {
        "system": {
          "anyOf": [
            {
              "enum": [
                "jira",
                "linear",
                "github",
                "statuspage",
                "billing",
                "manual",
                "other"
              ]
            },
            {
              "$ref": "#/$defs/ext"
            }
          ]
        },
        "ref": {
          "type": "string"
        }
      }
    },
    "links": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "rel",
          "href"
        ],
        "properties": {
          "rel": {
            "anyOf": [
              {
                "enum": [
                  "docs",
                  "migration",
                  "pricing",
                  "billing",
                  "usage",
                  "status",
                  "calendar",
                  "changelog",
                  "advisory",
                  "terms",
                  "export",
                  "see_also"
                ]
              },
              {
                "$ref": "#/$defs/ext"
              }
            ]
          },
          "href": {
            "type": "string",
            "format": "uri",
            "pattern": "^https://"
          },
          "title": {
            "$ref": "#/$defs/plain_text",
            "maxLength": 120
          }
        }
      }
    },
    "published_at": {
      "$ref": "#/$defs/timestamp"
    },
    "updated_at": {
      "$ref": "#/$defs/timestamp",
      "description": "Defaults to published_at."
    },
    "expires_at": {
      "$ref": "#/$defs/timestamp"
    },
    "payload": {
      "type": "object"
    },
    "upstream": {
      "$ref": "#",
      "description": "The upstream signed notice, embedded unchanged by a relay or aggregator"
    },
    "signature": {
      "type": "object",
      "required": [
        "alg",
        "kid",
        "jws"
      ],
      "properties": {
        "alg": {
          "const": "Ed25519"
        },
        "kid": {
          "type": "string"
        },
        "jws": {
          "type": "string"
        }
      }
    }
  },
  "allOf": [
    {
      "if": {
        "required": [
          "scope"
        ],
        "properties": {
          "scope": {
            "required": [
              "visibility"
            ],
            "properties": {
              "visibility": {
                "const": "segment"
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "scope": {
            "required": [
              "segment_id"
            ]
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "scope"
        ],
        "properties": {
          "scope": {
            "required": [
              "visibility"
            ],
            "properties": {
              "visibility": {
                "const": "account"
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "scope": {
            "required": [
              "account"
            ]
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "requirement"
        ],
        "properties": {
          "requirement": {
            "required": [
              "level"
            ],
            "properties": {
              "level": {
                "const": "required"
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "requirement": {
            "required": [
              "consequence",
              "consequence_at"
            ]
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "ack_request"
        ],
        "properties": {
          "ack_request": {
            "required": [
              "mode"
            ],
            "properties": {
              "mode": {
                "enum": [
                  "optional",
                  "required"
                ]
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "ack_request": {
            "required": [
              "endpoint"
            ]
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "type"
        ],
        "properties": {
          "type": {
            "pattern": "^x-"
          }
        }
      },
      "then": {
        "required": [
          "base_type"
        ]
      }
    },
    {
      "if": {
        "required": [
          "origin"
        ],
        "properties": {
          "origin": {
            "required": [
              "kind"
            ],
            "properties": {
              "kind": {
                "const": "relay"
              }
            }
          }
        }
      },
      "then": {
        "required": [
          "upstream"
        ],
        "properties": {
          "origin": {
            "required": [
              "subtype",
              "relayed_from"
            ]
          },
          "upstream": {
            "required": [
              "scope"
            ],
            "properties": {
              "scope": {
                "required": [
                  "relay"
                ],
                "properties": {
                  "relay": {
                    "required": [
                      "permitted"
                    ],
                    "properties": {
                      "permitted": {
                        "const": true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "origin"
        ],
        "properties": {
          "origin": {
            "required": [
              "kind"
            ],
            "properties": {
              "kind": {
                "const": "aggregator"
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "origin": {
            "required": [
              "publisher",
              "on_behalf_of"
            ]
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "origin"
        ],
        "properties": {
          "origin": {
            "required": [
              "kind"
            ],
            "properties": {
              "kind": {
                "const": "observer"
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "origin": {
            "required": [
              "observed"
            ]
          }
        }
      }
    }
  ],
  "$defs": {
    "ext": {
      "type": "string",
      "pattern": "^x-[a-z0-9.-]+/[a-z0-9_]+$"
    },
    "plain_text": {
      "type": "string",
      "pattern": "^[^\\u0000-\\u001F\\u007F-\\u009F\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u2064\\u2066-\\u2069\\uFEFF]*$",
      "description": "Plain text. The pattern excludes C0 and C1 control characters, DEL, U+200B to U+200F, U+202A to U+202E, U+2060 to U+2064, U+2066 to U+2069, U+FEFF. Angle brackets (< and >) are allowed, for example '<100' or 'List<String>'; text is plain, and displays encode it. Two rules are checked in code, not by this pattern: text MUST be NFC (an error), and URLs SHOULD NOT appear (a warning)."
    },
    "window": {
      "type": "object",
      "required": [
        "start",
        "end"
      ],
      "properties": {
        "start": {
          "$ref": "#/$defs/timestamp"
        },
        "end": {
          "$ref": "#/$defs/timestamp"
        }
      }
    },
    "affects": {
      "type": "object",
      "properties": {
        "product": {
          "type": "string"
        },
        "api": {
          "type": "string"
        },
        "components": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "regions": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "plans": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "versions": {
          "type": "array",
          "items": {
            "type": "string"
          }
        }
      }
    },
    "milestone": {
      "type": "object",
      "required": [
        "id",
        "severity"
      ],
      "properties": {
        "id": {
          "type": "string"
        },
        "at": {
          "$ref": "#/$defs/timestamp"
        },
        "offset": {
          "type": "string",
          "description": "ISO 8601 duration before effective_at, payload.expires_at or projected exhaustion"
        },
        "value": {
          "type": "string",
          "description": "Decimal threshold in the payload unit"
        },
        "severity": {
          "enum": [
            "info",
            "low",
            "medium",
            "high",
            "critical"
          ]
        },
        "reached": {
          "type": "boolean"
        }
      }
    },
    "ack_status": {
      "anyOf": [
        {
          "enum": [
            "received",
            "acknowledged",
            "standing_down",
            "in_progress",
            "applied",
            "deferred",
            "superseded",
            "not_applicable",
            "declined",
            "needs_help"
          ]
        },
        {
          "$ref": "#/$defs/ext"
        }
      ]
    },
    "proof_request": {
      "type": "object",
      "required": [
        "methods"
      ],
      "properties": {
        "methods": {
          "type": "array",
          "minItems": 1,
          "items": {
            "type": "object",
            "required": [
              "method"
            ],
            "properties": {
              "method": {
                "anyOf": [
                  {
                    "enum": [
                      "observed",
                      "verification_call",
                      "config_attestation",
                      "signed_receipt"
                    ]
                  },
                  {
                    "$ref": "#/$defs/ext"
                  }
                ]
              },
              "signal": {
                "anyOf": [
                  {
                    "enum": [
                      "api_version",
                      "sdk_version",
                      "auth_scheme",
                      "credential_id",
                      "tls_version",
                      "model_id",
                      "endpoint",
                      "webhook_version",
                      "source_ip",
                      "oauth_redirect_uri"
                    ]
                  },
                  {
                    "$ref": "#/$defs/ext"
                  }
                ]
              },
              "condition": {
                "enum": [
                  "absent",
                  "present",
                  "at_least",
                  "at_most",
                  "equals"
                ]
              },
              "value": {
                "type": "string"
              },
              "lookback": {
                "type": "string"
              },
              "endpoint": {
                "type": "string",
                "format": "uri",
                "pattern": "^https://"
              }
            }
          }
        },
        "observation_lag": {
          "type": "string",
          "description": "ISO 8601 duration; default PT72H, PT24H for tls_version and credential_id"
        }
      }
    },
    "scope": {
      "type": "object",
      "required": [
        "visibility"
      ],
      "properties": {
        "visibility": {
          "anyOf": [
            {
              "enum": [
                "public",
                "customers",
                "segment",
                "account",
                "partner"
              ]
            },
            {
              "$ref": "#/$defs/ext"
            }
          ]
        },
        "segment_id": {
          "type": "string"
        },
        "id_source": {
          "anyOf": [
            {
              "enum": [
                "crm",
                "billing",
                "identity",
                "other"
              ]
            },
            {
              "$ref": "#/$defs/ext"
            }
          ]
        },
        "segments": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "dimension",
              "value"
            ],
            "properties": {
              "dimension": {
                "anyOf": [
                  {
                    "enum": [
                      "plan",
                      "region",
                      "data_residency",
                      "product",
                      "api_version",
                      "sdk_version",
                      "usage_tier",
                      "contract",
                      "feature_flag",
                      "created_after",
                      "created_before"
                    ]
                  },
                  {
                    "$ref": "#/$defs/ext"
                  }
                ]
              },
              "value": {
                "type": "string"
              }
            }
          }
        },
        "account": {
          "type": "string"
        },
        "resources": {
          "type": "array",
          "items": {
            "type": "object",
            "required": [
              "kind",
              "id"
            ],
            "properties": {
              "kind": {
                "anyOf": [
                  {
                    "enum": [
                      "api_key",
                      "credential",
                      "project",
                      "environment",
                      "phone_number",
                      "deployment",
                      "model_endpoint",
                      "domain",
                      "certificate",
                      "oauth_client",
                      "repository"
                    ]
                  },
                  {
                    "$ref": "#/$defs/ext"
                  }
                ]
              },
              "id": {
                "type": "string"
              }
            }
          }
        },
        "roles": {
          "type": "array",
          "items": {
            "anyOf": [
              {
                "enum": [
                  "technical",
                  "billing",
                  "security",
                  "legal",
                  "admin"
                ]
              },
              {
                "$ref": "#/$defs/ext"
              }
            ]
          }
        },
        "relay": {
          "type": "object",
          "required": [
            "to",
            "permitted"
          ],
          "properties": {
            "to": {
              "anyOf": [
                {
                  "enum": [
                    "sub_accounts",
                    "end_users"
                  ]
                },
                {
                  "$ref": "#/$defs/ext"
                }
              ]
            },
            "permitted": {
              "type": "boolean"
            }
          }
        }
      }
    },
    "timestamp": {
      "type": "string",
      "pattern": "^[0-9]{4}-[0-9]{2}-[0-9]{2}(T[0-9]{2}:[0-9]{2}:[0-9]{2}(\\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2}))?$",
      "description": "RFC 3339 date-time with Z or an offset. A date alone (YYYY-MM-DD) is accepted and means 00:00:00Z on that day; validators warn on it."
    }
  },
  "description": "Ten fields are required. origin defaults to {kind: vendor}, scope to {visibility: public}, updated_at to published_at. Rules a schema cannot express (NFC, URL and voice warnings, revision order, signature validity, a public feed holding only public notices) are checked in code."
}
```

### schema/relevance.schema.json

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.6/relevance.json",
  "title": "FYI relevance object v0.6 draft (incubating)",
  "description": "The optional relevance member of a notice: incubating/relevance.md. Incubating, not part of v0.6 conformance. It is a separate schema on purpose: notice.schema.json does not refer to it, so a malformed relevance object never makes a notice invalid. A receiver ignores the object and keeps the notice.",
  "type": "object",
  "required": [
    "use_cases"
  ],
  "additionalProperties": true,
  "properties": {
    "use_cases": {
      "type": "array",
      "minItems": 1,
      "maxItems": 5,
      "items": {
        "$ref": "#/$defs/use_case"
      }
    },
    "not_for": {
      "type": "array",
      "minItems": 1,
      "maxItems": 5,
      "items": {
        "$ref": "#/$defs/not_for"
      },
      "description": "Situations where the change is a poor fit."
    }
  },
  "$defs": {
    "text": {
      "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/plain_text",
      "minLength": 1,
      "maxLength": 280
    },
    "use_case": {
      "type": "object",
      "required": [
        "id",
        "description",
        "basis"
      ],
      "additionalProperties": true,
      "properties": {
        "id": {
          "type": "string",
          "minLength": 1,
          "description": "Stable within the notice."
        },
        "description": {
          "$ref": "#/$defs/text"
        },
        "basis": {
          "anyOf": [
            {
              "enum": [
                "intended",
                "observed_use",
                "account_usage",
                "stated_goal",
                "inferred"
              ]
            },
            {
              "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/ext"
            }
          ],
          "description": "account_usage, stated_goal and inferred are for account-scoped notices only (checked in code)."
        },
        "match": {
          "enum": [
            "all",
            "any"
          ],
          "default": "all"
        },
        "signals": {
          "type": "array",
          "minItems": 1,
          "maxItems": 5,
          "items": {
            "$ref": "https://openfyi.org/schema/0.6/matching.json#/$defs/use"
          }
        },
        "stated_at": {
          "$ref": "https://openfyi.org/schema/0.6/notice.json#/$defs/timestamp",
          "description": "When the customer said it. Required for stated_goal."
        }
      },
      "if": {
        "required": [
          "basis"
        ],
        "properties": {
          "basis": {
            "const": "stated_goal"
          }
        }
      },
      "then": {
        "required": [
          "stated_at"
        ]
      }
    },
    "not_for": {
      "type": "object",
      "required": [
        "description"
      ],
      "additionalProperties": true,
      "properties": {
        "description": {
          "$ref": "#/$defs/text"
        },
        "match": {
          "enum": [
            "all",
            "any"
          ],
          "default": "all"
        },
        "signals": {
          "type": "array",
          "minItems": 1,
          "maxItems": 5,
          "items": {
            "$ref": "https://openfyi.org/schema/0.6/matching.json#/$defs/use"
          }
        }
      }
    }
  }
}
```

## Appendix C: Examples

### examples/00-minimal-notice.json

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

### examples/01-pricing-change-segment.json

```json
{
  "fyi": "0.6",
  "id": "2026-12-14-voice-rates-us",
  "revision": 1,
  "vendor": {
    "id": "telephony.example",
    "name": "Example Telephony Co"
  },
  "origin": {
    "kind": "vendor"
  },
  "type": "pricing_change",
  "subject": {
    "kind": "product",
    "id": "voice"
  },
  "severity": "high",
  "status": "planned",
  "scope": {
    "visibility": "segment",
    "segment_id": "payg-us",
    "id_source": "billing",
    "segments": [
      {
        "dimension": "plan",
        "value": "pay-as-you-go"
      },
      {
        "dimension": "region",
        "value": "us"
      }
    ],
    "roles": [
      "billing",
      "technical"
    ]
  },
  "title": "Outbound US voice rates increase on Feb 1, 2027",
  "summary": "Per-minute rates for outbound calls to US numbers on the pay-as-you-go plan increase. Inbound rates and number rental are unchanged.",
  "lang": "en",
  "affects": [
    {
      "product": "voice",
      "api": "voice-api",
      "regions": [
        "us"
      ],
      "plans": [
        "pay-as-you-go"
      ]
    }
  ],
  "effective_at": "2027-02-01T00:00:00Z",
  "action_window": {
    "closes_at": "2027-02-01T00:00:00Z",
    "kind": "soft"
  },
  "requirement": {
    "level": "none"
  },
  "suggested_actions": [
    {
      "action": "update_cost_model",
      "params": {
        "from_payload": "items"
      }
    }
  ],
  "suggested_consideration": "Accounts with per-minute cost models for outbound US calls may want to update unit costs before the effective date.",
  "ack_request": {
    "mode": "none"
  },
  "published_at": "2026-12-14T17:30:00Z",
  "updated_at": "2026-12-14T17:30:00Z",
  "expires_at": "2027-03-01T00:00:00Z",
  "related": [
    {
      "rel": "same_source",
      "id": "2026-12-14-auth-scoped-keys"
    }
  ],
  "source": {
    "system": "billing"
  },
  "links": [
    {
      "rel": "pricing",
      "href": "https://telephony.example/pricing/voice"
    }
  ],
  "payload": {
    "direction": "increase",
    "items": [
      {
        "sku": "voice.outbound.us.mobile",
        "unit": "minute",
        "currency": "USD",
        "old": "0.0140",
        "new": "0.0165"
      },
      {
        "sku": "voice.outbound.us.landline",
        "unit": "minute",
        "currency": "USD",
        "old": "0.0130",
        "new": "0.0150"
      }
    ]
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMiIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..na-ytA9ywAVWbWtg_eFzYDR_k_wC---_dLyInaDqdSRMSwKLONV3SHNfvuZ2beaGFD8l-q_gW4EHwETb5VBkBg"
  }
}
```

### examples/02-auth-change-public.json

```json
{
  "fyi": "0.6",
  "id": "2026-12-14-auth-scoped-keys",
  "revision": 1,
  "vendor": {
    "id": "telephony.example",
    "name": "Example Telephony Co"
  },
  "origin": {
    "kind": "vendor"
  },
  "type": "auth_change",
  "subject": {
    "kind": "credential",
    "id": "basic-account-secret"
  },
  "severity": "high",
  "status": "planned",
  "scope": {
    "visibility": "public",
    "roles": [
      "technical",
      "security"
    ]
  },
  "title": "Account-wide secrets stop authenticating API requests on Jun 14, 2027",
  "summary": "Requests authenticated with the account-wide secret are rejected from the enforcement date. Scoped API keys replace it for the voice and messaging APIs.",
  "lang": "en",
  "affects": [
    {
      "product": "voice",
      "api": "voice-api"
    },
    {
      "product": "messaging",
      "api": "messaging-api"
    }
  ],
  "effective_at": "2027-06-14T00:00:00Z",
  "action_window": {
    "opens_at": "2026-12-14T17:30:00Z",
    "closes_at": "2027-06-14T00:00:00Z",
    "kind": "hard"
  },
  "requirement": {
    "level": "required",
    "consequence": "requests_rejected",
    "consequence_at": "2027-06-14T00:00:00Z"
  },
  "suggested_actions": [
    {
      "action": "audit_usage",
      "params": {
        "subject": "basic-account-secret",
        "signal": "auth_scheme"
      }
    },
    {
      "action": "rotate_credentials",
      "params": {
        "from": "basic-account-secret",
        "to": "scoped-api-key"
      }
    }
  ],
  "ack_request": {
    "mode": "none"
  },
  "published_at": "2026-12-14T17:30:00Z",
  "updated_at": "2026-12-14T17:30:00Z",
  "related": [
    {
      "rel": "same_source",
      "id": "2026-12-14-voice-rates-us"
    }
  ],
  "source": {
    "system": "jira",
    "ref": "AUTH-412"
  },
  "links": [
    {
      "rel": "migration",
      "href": "https://telephony.example/docs/scoped-keys"
    }
  ],
  "payload": {
    "change": "scheme_replaced",
    "old_scheme": "basic-account-secret",
    "new_scheme": "scoped-api-key",
    "credential_rotation_involved": true
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMiIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..yjE3cOcSb9z7v1UZCny_xFAGNS6gcnZXn2Jukrs92A9oqOw6xfkQhUZcPMhTOa1MopuK6YITNieZbUzE7lRjAA"
  }
}
```

### examples/03-auth-change-account-ack-required.json

```json
{
  "fyi": "0.6",
  "id": "2026-12-14-auth-scoped-keys-k3v9",
  "revision": 1,
  "vendor": {
    "id": "telephony.example",
    "name": "Example Telephony Co"
  },
  "origin": {
    "kind": "vendor"
  },
  "type": "auth_change",
  "subject": {
    "kind": "credential",
    "id": "basic-account-secret"
  },
  "severity": "high",
  "status": "planned",
  "scope": {
    "visibility": "account",
    "account": "acct_7Q2X9",
    "id_source": "billing",
    "resources": [
      {
        "kind": "api_key",
        "id": "key_ab12"
      },
      {
        "kind": "api_key",
        "id": "key_cd34"
      }
    ],
    "roles": [
      "technical",
      "security"
    ]
  },
  "title": "Two API keys on account acct_7Q2X9 still use the account-wide secret, which stops working Jun 14, 2027",
  "summary": "Requests authenticated with the account-wide secret are rejected from the enforcement date. In the last 7 days, keys key_ab12 and key_cd34 on this account sent such requests.",
  "lang": "en",
  "affects": [
    {
      "product": "voice",
      "api": "voice-api"
    },
    {
      "product": "messaging",
      "api": "messaging-api"
    }
  ],
  "effective_at": "2027-06-14T00:00:00Z",
  "action_window": {
    "opens_at": "2026-12-14T17:30:00Z",
    "closes_at": "2027-06-14T00:00:00Z",
    "kind": "hard"
  },
  "requirement": {
    "level": "required",
    "consequence": "requests_rejected",
    "consequence_at": "2027-06-14T00:00:00Z"
  },
  "suggested_actions": [
    {
      "action": "rotate_credentials",
      "params": {
        "from": "basic-account-secret",
        "to": "scoped-api-key"
      }
    }
  ],
  "ack_request": {
    "mode": "required",
    "endpoint": "https://api.telephony.example/fyi/v0/acks",
    "due_by": "2027-05-31T00:00:00Z",
    "statuses": [
      "received",
      "acknowledged",
      "in_progress",
      "applied",
      "deferred",
      "needs_help"
    ],
    "proof": {
      "methods": [
        {
          "method": "observed",
          "signal": "auth_scheme",
          "condition": "absent",
          "value": "basic-account-secret",
          "lookback": "P7D"
        },
        {
          "method": "verification_call",
          "endpoint": "https://api.telephony.example/fyi/v0/verify"
        }
      ],
      "observation_lag": "PT72H"
    }
  },
  "published_at": "2026-12-14T17:30:00Z",
  "updated_at": "2026-12-14T17:30:00Z",
  "related": [
    {
      "rel": "refines",
      "id": "2026-12-14-auth-scoped-keys"
    }
  ],
  "links": [
    {
      "rel": "migration",
      "href": "https://telephony.example/docs/scoped-keys"
    }
  ],
  "payload": {
    "change": "scheme_replaced",
    "old_scheme": "basic-account-secret",
    "new_scheme": "scoped-api-key",
    "credential_rotation_involved": true
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMiIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..8y9UVOyn-O4LXw834UMzaM4H1R2sWSX00EEacYaOZRQoHSSC39L7JDwUHeb-xWuklY1nqFXGvhc0XoWF3TaiAg"
  }
}
```

### examples/04-model-release-aggregator.json

```json
{
  "fyi": "0.6",
  "id": "model-acme-pro-2",
  "revision": 1,
  "vendor": {
    "id": "models.example",
    "name": "Example Model Gateway"
  },
  "origin": {
    "kind": "aggregator",
    "publisher": "models.example",
    "on_behalf_of": "acme-ai.example",
    "derived_from": "https://acme-ai.example/news/acme-pro-2"
  },
  "type": "release",
  "subject": {
    "kind": "model",
    "id": "acme/acme-pro-2"
  },
  "severity": "info",
  "status": "active",
  "scope": {
    "visibility": "public"
  },
  "title": "acme-pro-2 is available",
  "summary": "A general-purpose text, image and audio model from the Acme family is available through the gateway.",
  "lang": "en",
  "effective_at": "2026-12-14T15:00:00Z",
  "requirement": {
    "level": "none"
  },
  "suggested_actions": [
    {
      "action": "evaluate",
      "params": {
        "subject": "acme/acme-pro-2",
        "compare_with": [
          "acme/acme-pro-1",
          "acme/acme-lite-1"
        ]
      }
    }
  ],
  "ack_request": {
    "mode": "none"
  },
  "published_at": "2026-12-14T15:00:00Z",
  "updated_at": "2026-12-14T15:00:00Z",
  "links": [
    {
      "rel": "docs",
      "href": "https://models.example/models/acme-pro-2"
    }
  ],
  "payload": {
    "family": "acme-pro",
    "predecessor": "acme/acme-pro-1",
    "modalities": {
      "input": [
        "text",
        "image",
        "audio"
      ],
      "output": [
        "text",
        "audio"
      ]
    },
    "realtime": true,
    "context_window": 200000,
    "pricing": {
      "currency": "USD",
      "input_per_mtok": "2.50",
      "output_per_mtok": "10.00",
      "per_audio_mtok": "40.00",
      "audio_input_per_minute": "0.0060",
      "audio_output_per_minute": "0.0240"
    },
    "data_handling": {
      "training": false,
      "retention_days": 30,
      "zero_retention_available": true
    }
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "gw-2026-11",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiZ3ctMjAyNi0xMSIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..IHi3n_Qirui4MA4dKAoDA5J_m5Q4pjNHZocqzL0hLPZNfGlCH48DnBoQ290SrXJd_aW-Q8OXjV6AHaJoItzPDA"
  }
}
```

### examples/05-maintenance-stand-down-ack.json

```json
{
  "fyi": "0.6",
  "id": "mw-2027-01-12-us-east",
  "revision": 2,
  "vendor": {
    "id": "host.example",
    "name": "Example Hosting"
  },
  "origin": {
    "kind": "vendor"
  },
  "type": "maintenance",
  "subject": {
    "kind": "api",
    "id": "deploy-api"
  },
  "severity": "medium",
  "status": "planned",
  "scope": {
    "visibility": "segment",
    "segment_id": "region-us-east",
    "id_source": "other",
    "segments": [
      {
        "dimension": "region",
        "value": "us-east"
      }
    ]
  },
  "title": "Deploy API maintenance in us-east on Jan 12, 2027",
  "summary": "Deploys in us-east may fail for up to 20 minutes during the window. Running services are not affected.",
  "lang": "en",
  "affects": [
    {
      "product": "hosting",
      "components": [
        "deploy-api"
      ],
      "regions": [
        "us-east"
      ]
    }
  ],
  "event_window": {
    "start": "2027-01-12T09:00:00Z",
    "end": "2027-01-12T11:00:00Z"
  },
  "requirement": {
    "level": "recommended"
  },
  "suggested_actions": [
    {
      "action": "pause_changes",
      "params": {
        "components": [
          "deploy-api"
        ],
        "from": "2027-01-12T09:00:00Z",
        "to": "2027-01-12T11:00:00Z"
      }
    }
  ],
  "ack_request": {
    "mode": "optional",
    "endpoint": "https://api.host.example/fyi/v0/acks",
    "statuses": [
      "standing_down",
      "not_applicable"
    ]
  },
  "published_at": "2026-12-14T20:00:00Z",
  "updated_at": "2026-12-15T02:00:00Z",
  "expires_at": "2027-01-19T00:00:00Z",
  "links": [
    {
      "rel": "calendar",
      "href": "https://status.host.example/maintenance/mw-2027-01-12-us-east.ics"
    }
  ],
  "payload": {
    "impact": "degraded",
    "expected_disruption_minutes": 20,
    "ics_uid": "mw-2027-01-12-us-east"
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "2026-10",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMCIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..ViMLmF0_tcD-I633QL8NH2YMSilqQW_1jfEmkuMnEMoc3_R_9lbjFbjeY7ryKI-bNNmnBWHs05GdKRY8gFIMAg"
  }
}
```

### examples/06-prepaid-balance-exhausted.json

```json
{
  "fyi": "0.6",
  "id": "balance-prepaid-m7q4zt",
  "revision": 6,
  "vendor": {
    "id": "voice.example",
    "name": "Example Voice API"
  },
  "origin": {
    "kind": "vendor"
  },
  "type": "usage_threshold",
  "subject": {
    "kind": "balance",
    "id": "prepaid-credits"
  },
  "severity": "critical",
  "status": "active",
  "scope": {
    "visibility": "account",
    "account": "acct_4KD1",
    "id_source": "billing",
    "roles": [
      "billing",
      "technical"
    ]
  },
  "title": "Prepaid balance on account acct_4KD1 is exhausted and an automatic reload failed",
  "summary": "The prepaid balance reached zero at 03:10 UTC on Dec 2 and new sessions are refused with HTTP 402. An automatic reload of 50.00 USD was attempted at the same time and was declined.",
  "lang": "en",
  "affects": [
    {
      "product": "realtime-voice",
      "api": "voice-api"
    }
  ],
  "effective_at": "2026-12-02T03:10:00Z",
  "requirement": {
    "level": "required",
    "consequence": "service_paused",
    "consequence_at": "2026-12-02T03:10:00Z"
  },
  "milestones": [
    {
      "id": "below-25",
      "value": "25.00",
      "severity": "medium",
      "reached": true
    },
    {
      "id": "projected-48h",
      "offset": "PT48H",
      "severity": "high",
      "reached": true
    },
    {
      "id": "below-5",
      "value": "5.00",
      "severity": "high",
      "reached": true
    },
    {
      "id": "exhausted",
      "value": "0.00",
      "severity": "critical",
      "reached": true
    }
  ],
  "suggested_actions": [
    {
      "action": "pause_usage",
      "params": {
        "components": [
          "realtime-voice"
        ]
      }
    },
    {
      "action": "review"
    }
  ],
  "ack_request": {
    "mode": "none"
  },
  "published_at": "2026-11-19T09:00:00Z",
  "updated_at": "2026-12-02T03:11:00Z",
  "links": [
    {
      "rel": "billing",
      "href": "https://voice.example/account/billing"
    },
    {
      "rel": "usage",
      "href": "https://api.voice.example/v1/usage"
    }
  ],
  "payload": {
    "state": "exhausted",
    "metric": "prepaid_balance",
    "unit": "USD",
    "direction": "below",
    "threshold": "0.00",
    "current": "0.00",
    "exhausted_at": "2026-12-02T03:10:00Z",
    "estimate": false,
    "error_signal": {
      "http_status": 402,
      "error_code": "insufficient_balance"
    },
    "auto_reload": {
      "enabled": true,
      "threshold": "5.00",
      "amount": "50.00",
      "last_result": "failed",
      "last_attempt_at": "2026-12-02T03:10:00Z",
      "failure_reason": "payment_declined"
    }
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "2026-11",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMSIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..z-_6TSyakPxMMzMU8N7KTi1PeLxbmNpD0HyUdFP27HaEyDHHG-aGzRWrc3KdDT1uXGcQmN8BiEqRXEh_4m_iBQ"
  }
}
```

### examples/07-relayed-maintenance-upstream.json

```json
{
  "fyi": "0.6",
  "id": "relay-mw-2027-02-03-p5t8",
  "revision": 1,
  "vendor": {
    "id": "hostco.example",
    "name": "HostCo"
  },
  "origin": {
    "kind": "relay",
    "subtype": "managed_platform",
    "relayed_from": {
      "vendor": "backupco.example",
      "id": "mw-2027-02-03-eu-west",
      "revision": 1
    }
  },
  "type": "maintenance",
  "subject": {
    "kind": "product",
    "id": "managed-backups"
  },
  "severity": "low",
  "status": "planned",
  "scope": {
    "visibility": "account",
    "account": "cust_881",
    "id_source": "billing",
    "resources": [
      {
        "kind": "project",
        "id": "proj_22"
      }
    ]
  },
  "title": "Managed backup snapshots for project proj_22 skip one run on Feb 3, 2027",
  "summary": "The storage provider behind managed backups pauses writes in eu-west from 02:00 to 04:00 UTC. The 03:00 UTC snapshot for proj_22 is skipped; the next runs on schedule.",
  "lang": "en",
  "event_window": {
    "start": "2027-02-03T02:00:00Z",
    "end": "2027-02-03T04:00:00Z"
  },
  "requirement": {
    "level": "none"
  },
  "suggested_actions": [
    {
      "action": "review"
    }
  ],
  "ack_request": {
    "mode": "none"
  },
  "published_at": "2027-01-05T12:00:00Z",
  "updated_at": "2027-01-05T12:00:00Z",
  "upstream": {
    "fyi": "0.6",
    "id": "mw-2027-02-03-eu-west",
    "revision": 1,
    "vendor": {
      "id": "backupco.example",
      "name": "BackupCo"
    },
    "origin": {
      "kind": "vendor"
    },
    "type": "maintenance",
    "subject": {
      "kind": "product",
      "id": "object-storage"
    },
    "severity": "medium",
    "status": "planned",
    "scope": {
      "visibility": "account",
      "account": "hostco-main",
      "id_source": "billing",
      "relay": {
        "to": "sub_accounts",
        "permitted": true
      }
    },
    "title": "Object storage writes in eu-west paused for up to 2 hours on Feb 3, 2027",
    "summary": "Writes to buckets in eu-west are refused during the window. Reads are not affected.",
    "lang": "en",
    "event_window": {
      "start": "2027-02-03T02:00:00Z",
      "end": "2027-02-03T04:00:00Z"
    },
    "requirement": {
      "level": "none"
    },
    "ack_request": {
      "mode": "none"
    },
    "published_at": "2027-01-05T10:00:00Z",
    "updated_at": "2027-01-05T10:00:00Z",
    "payload": {
      "impact": "degraded",
      "expected_disruption_minutes": 120
    },
    "signature": {
      "alg": "Ed25519",
      "kid": "bk-2027-01",
      "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiYmstMjAyNy0wMSIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..IAuBSz-bsg6WbyTTzPN1CnfZN9644BJvGMf7PuOx7RGrHM1Pd9blR68DjTEbl-WPecnCSoT5zzhUs-EFv9q3CA"
    }
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "hc-2026-12",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiaGMtMjAyNi0xMiIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..1Et-Q45zZ3hLT9ZfIyRZowCJKXrCtXyQCQdcX9YK5wNL2OM1MhkagTpAkoDO8XPNZHnoy-ALIzXI7tf8LCiJDg"
  }
}
```

### examples/08-public-feed.json

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Example Telephony Co notices",
  "home_page_url": "https://telephony.example/",
  "feed_url": "https://telephony.example/.well-known/openfyi",
  "next_url": "https://telephony.example/.well-known/openfyi?before=2026-12-14-auth-scoped-keys",
  "_openfyi": {
    "fyi": "0.6",
    "fyi_versions": [
      "0.5"
    ],
    "registry_version": "2026-12-14",
    "vendor": {
      "id": "telephony.example",
      "name": "Example Telephony Co"
    },
    "keys": "https://telephony.example/.well-known/openfyi-keys",
    "signing": {
      "state": "signed",
      "since": "2026-12-01"
    },
    "severity_policy": "https://openfyi.org/v/telephony.example/severity",
    "misdirected_report": "https://telephony.example/fyi/v0/misdirected",
    "scoped": {
      "auth": [
        "api_key",
        "oauth2_client_credentials"
      ],
      "oauth_scopes": [
        "fyi:read",
        "fyi:ack"
      ]
    },
    "doorbell": {
      "register": "https://telephony.example/docs/fyi-webhooks"
    },
    "links": [
      {
        "rel": "usage",
        "href": "https://api.telephony.example/v1/usage"
      },
      {
        "rel": "calendar",
        "href": "https://status.telephony.example/maintenance.ics",
        "type": "text/calendar"
      },
      {
        "rel": "alternate",
        "href": "https://telephony.example/.well-known/openfyi.atom",
        "type": "application/atom+xml"
      }
    ]
  },
  "items": [
    {
      "id": "2026-12-14-auth-scoped-keys",
      "url": "https://telephony.example/docs/scoped-keys",
      "title": "Account-wide secrets stop authenticating API requests on Jun 14, 2027",
      "content_text": "Requests authenticated with the account-wide secret are rejected from the enforcement date. Scoped API keys replace it for the voice and messaging APIs.",
      "date_published": "2026-12-14T17:30:00Z",
      "_openfyi": {
        "fyi": "0.6",
        "id": "2026-12-14-auth-scoped-keys",
        "revision": 1,
        "vendor": {
          "id": "telephony.example",
          "name": "Example Telephony Co"
        },
        "origin": {
          "kind": "vendor"
        },
        "type": "auth_change",
        "subject": {
          "kind": "credential",
          "id": "basic-account-secret"
        },
        "severity": "high",
        "status": "planned",
        "scope": {
          "visibility": "public",
          "roles": [
            "technical",
            "security"
          ]
        },
        "title": "Account-wide secrets stop authenticating API requests on Jun 14, 2027",
        "summary": "Requests authenticated with the account-wide secret are rejected from the enforcement date. Scoped API keys replace it for the voice and messaging APIs.",
        "lang": "en",
        "affects": [
          {
            "product": "voice",
            "api": "voice-api"
          },
          {
            "product": "messaging",
            "api": "messaging-api"
          }
        ],
        "effective_at": "2027-06-14T00:00:00Z",
        "action_window": {
          "opens_at": "2026-12-14T17:30:00Z",
          "closes_at": "2027-06-14T00:00:00Z",
          "kind": "hard"
        },
        "requirement": {
          "level": "required",
          "consequence": "requests_rejected",
          "consequence_at": "2027-06-14T00:00:00Z"
        },
        "suggested_actions": [
          {
            "action": "audit_usage",
            "params": {
              "subject": "basic-account-secret",
              "signal": "auth_scheme"
            }
          },
          {
            "action": "rotate_credentials",
            "params": {
              "from": "basic-account-secret",
              "to": "scoped-api-key"
            }
          }
        ],
        "ack_request": {
          "mode": "none"
        },
        "published_at": "2026-12-14T17:30:00Z",
        "updated_at": "2026-12-14T17:30:00Z",
        "related": [
          {
            "rel": "same_source",
            "id": "2026-12-14-voice-rates-us"
          }
        ],
        "source": {
          "system": "jira",
          "ref": "AUTH-412"
        },
        "links": [
          {
            "rel": "migration",
            "href": "https://telephony.example/docs/scoped-keys"
          }
        ],
        "payload": {
          "change": "scheme_replaced",
          "old_scheme": "basic-account-secret",
          "new_scheme": "scoped-api-key",
          "credential_rotation_involved": true
        },
        "signature": {
          "alg": "Ed25519",
          "kid": "2026-12",
          "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMiIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..yjE3cOcSb9z7v1UZCny_xFAGNS6gcnZXn2Jukrs92A9oqOw6xfkQhUZcPMhTOa1MopuK6YITNieZbUzE7lRjAA"
        }
      }
    }
  ]
}
```

### examples/09-minimal-feed.json

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Acme notices",
  "home_page_url": "https://acme.example/",
  "feed_url": "https://acme.example/.well-known/openfyi",
  "_openfyi": {
    "fyi": "0.6",
    "vendor": {
      "id": "acme.example"
    }
  },
  "items": [
    {
      "id": "2027-01-10-acme-2-ga",
      "title": "Model acme-2 is generally available on the inference API",
      "content_text": "acme-2 is available to all accounts at the same price as acme-1.",
      "date_published": "2027-01-10T17:00:00Z",
      "_openfyi": {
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
    }
  ]
}
```

### examples/10-observer-incident.json

```json
{
  "fyi": "0.6",
  "id": "obs-2026-12-15-telephony-api-503",
  "revision": 2,
  "vendor": {
    "id": "monitorco.example",
    "name": "MonitorCo"
  },
  "origin": {
    "kind": "observer",
    "observed": "telephony.example"
  },
  "type": "incident",
  "subject": {
    "kind": "service",
    "id": "api.telephony.example"
  },
  "severity": "high",
  "status": "active",
  "title": "MonitorCo checks find the Example Telephony Co REST API failing from 3 of 3 regions",
  "summary": "HTTPS checks against the Example Telephony Co REST API have returned 503 from all three MonitorCo check regions since 18:02 UTC. This is a MonitorCo measurement, not a statement by Example Telephony Co.",
  "published_at": "2026-12-15T18:06:00Z",
  "updated_at": "2026-12-15T18:21:00Z",
  "affects": [
    {
      "api": "rest",
      "regions": [
        "us-east",
        "us-west",
        "eu-west"
      ]
    }
  ],
  "payload": {
    "condition": "major_outage",
    "started_at": "2026-12-15T18:02:00Z",
    "observation": {
      "method": "https_check",
      "target": "api.telephony.example",
      "locations": [
        "us-east",
        "us-west",
        "eu-west"
      ],
      "interval_seconds": 60,
      "first_failed_at": "2026-12-15T18:02:00Z",
      "last_checked_at": "2026-12-15T18:21:00Z",
      "checks_failed": 57,
      "checks_total": 57,
      "error_signal": {
        "protocol": "http",
        "http_status": 503
      }
    }
  },
  "links": [
    {
      "rel": "status",
      "href": "https://monitorco.example/public/telephony-example",
      "title": "MonitorCo public check page"
    }
  ],
  "signature": {
    "alg": "Ed25519",
    "kid": "mc-2026-12",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoibWMtMjAyNi0xMiIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..jjPUvFchIKHysLmsMd-2hAzowsNO28Hw1icjhJhaX333oqTCiXwnC4luprUkeDdotQxEMa1xHbg0aEiAK879Bw"
  }
}
```

### examples/11-credential-expiration.json

```json
{
  "fyi": "0.6",
  "id": "credential-expiry-t5w9kc",
  "revision": 2,
  "vendor": {
    "id": "voice.example",
    "name": "Example Voice API"
  },
  "type": "expiration",
  "subject": {
    "kind": "credential",
    "id": "api-key"
  },
  "severity": "high",
  "status": "planned",
  "scope": {
    "visibility": "account",
    "account": "acct_4KD1",
    "id_source": "billing",
    "resources": [
      {
        "kind": "api_key",
        "id": "key_7Hq2"
      }
    ],
    "roles": [
      "technical"
    ]
  },
  "title": "API key key_7Hq2 on account acct_4KD1 expires on Feb 3, 2027",
  "summary": "The API key key_7Hq2 expires at 08:30 UTC on Feb 3, 2027. Requests that use it are rejected with HTTP 401 from then on. Other keys on the account are not affected.",
  "lang": "en",
  "published_at": "2027-01-04T08:30:00Z",
  "updated_at": "2027-01-27T08:30:00Z",
  "effective_at": "2027-02-03T08:30:00Z",
  "action_window": {
    "closes_at": "2027-02-03T08:30:00Z",
    "kind": "hard"
  },
  "requirement": {
    "level": "required",
    "consequence": "requests_rejected",
    "consequence_at": "2027-02-03T08:30:00Z"
  },
  "milestones": [
    {
      "id": "30-days",
      "offset": "P30D",
      "severity": "high",
      "reached": true
    },
    {
      "id": "7-days",
      "offset": "P7D",
      "severity": "high",
      "reached": true
    },
    {
      "id": "1-day",
      "offset": "P1D",
      "severity": "critical",
      "reached": false
    }
  ],
  "suggested_actions": [
    {
      "action": "rotate_credentials"
    }
  ],
  "links": [
    {
      "rel": "docs",
      "href": "https://voice.example/docs/rotate-api-keys"
    }
  ],
  "payload": {
    "expires_at": "2027-02-03T08:30:00Z",
    "renewable": false,
    "last_used_at": "2027-01-15T05:46:00Z",
    "label": "reporting-job",
    "masked": "vk_...x8Qd"
  },
  "signature": {
    "alg": "Ed25519",
    "kid": "2026-11",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMSIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..jcCO1G3Dd5B6u8h-4r1D8kmLZlwsHIc75bwTGxFan7kvHTbQBtssMpdRoAcVL_8CqSWXCvA5FDUufrSLgRJWBw"
  }
}
```

### examples/ack-request-applied.json

```json
{
  "fyi": "0.6",
  "notice_id": "2026-12-14-auth-scoped-keys-k3v9",
  "revision": 1,
  "status": "applied",
  "at": "2027-01-08T19:02:11Z",
  "proof": {
    "method": "verification_call",
    "reference": "vrf_51H2"
  },
  "agent": {
    "name": "example-ops-agent",
    "version": "1.4.0"
  }
}
```

### examples/ack-response-receipt.json

```json
{
  "ack_id": "ack_9KD0",
  "notice_id": "2026-12-14-auth-scoped-keys-k3v9",
  "revision": 1,
  "recorded_at": "2027-01-08T19:02:12Z",
  "proof_state": "verified",
  "observed": [
    {
      "resource": {
        "kind": "api_key",
        "id": "key_ab12"
      },
      "signal": "auth_scheme",
      "value": "basic-account-secret",
      "status": "resolved",
      "last_seen": "2027-01-06T11:20:40Z"
    },
    {
      "resource": {
        "kind": "api_key",
        "id": "key_cd34"
      },
      "signal": "auth_scheme",
      "value": "basic-account-secret",
      "status": "pending",
      "last_seen": "2027-01-08T18:40:03Z"
    }
  ],
  "receipt": {
    "alg": "Ed25519",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoiMjAyNi0xMiIsInR5cCI6Im9wZW5meWktbm90aWNlK2p3cyJ9..spWeZs5HnE0ZTekAtCe8sQwEukJKgBsMVBuVm3jS73IZNRHZc9nNeBV-Syh_l_n6k-sMXwqiyJkc9l5nwDGsAA"
  }
}
```

### examples/keys/test-keys.jwks.json

```json
{
  "_comment": "TEST ONLY. Each private key's seed is SHA-256 of openfyi-test-vector:<kid>, so anyone can reproduce these signatures. Never use these keys for anything real.",
  "keys": [
    {
      "kty": "OKP",
      "crv": "Ed25519",
      "x": "k-c9kCBBhbKmHv26IYYX9VTuRSeLaFzqG0aXJ590BNQ",
      "kid": "2026-10",
      "alg": "Ed25519",
      "use": "sig"
    },
    {
      "kty": "OKP",
      "crv": "Ed25519",
      "x": "jeqMX2aHICVM1qgxpBtC1mLHjRmWG_YjXej5oiSkn1A",
      "kid": "2026-11",
      "alg": "Ed25519",
      "use": "sig"
    },
    {
      "kty": "OKP",
      "crv": "Ed25519",
      "x": "MmhyH2DaP629CXnqE9lsG210j7ELNJayUSHB0WjWZsI",
      "kid": "2026-12",
      "alg": "Ed25519",
      "use": "sig"
    },
    {
      "kty": "OKP",
      "crv": "Ed25519",
      "x": "SK6SDds2M0H4dNdH4r3Y8RVtyfNPUgiY8tdrfiADo6M",
      "kid": "bk-2027-01",
      "alg": "Ed25519",
      "use": "sig"
    },
    {
      "kty": "OKP",
      "crv": "Ed25519",
      "x": "MY2AtKH1ck3zDYT5as8Bldo1AJOpN8IrcBE1duLpapk",
      "kid": "gw-2026-11",
      "alg": "Ed25519",
      "use": "sig"
    },
    {
      "kty": "OKP",
      "crv": "Ed25519",
      "x": "Rq4XMBQKac1Vcx7fhp09NbAloDdlptvy3XGQiVEJ5ls",
      "kid": "hc-2026-12",
      "alg": "Ed25519",
      "use": "sig"
    },
    {
      "kty": "OKP",
      "crv": "Ed25519",
      "x": "tqjJlhpXuKXuBx2vXBnKA4jWgipw7MWJwsZ2ljCylOQ",
      "kid": "mc-2026-12",
      "alg": "Ed25519",
      "use": "sig"
    }
  ]
}
```

### examples/misdirected-report.json

```json
{
  "fyi": "0.6",
  "notice_id": "2026-12-14-auth-scoped-keys-k3v9",
  "revision": 1,
  "digest": "sha256:va-k5qpAv7M71V_KkyUYSxLPUTLvfl7pjs7M-LzJPNQ",
  "reason": "account_mismatch",
  "received_via": "feed",
  "at": "2027-01-08T19:02:11Z"
}
```

## Appendix D: Changelog and decisions log

Moved out of the spec page in v0.6. The current spec is in core.md and profiles/.

### Open questions at v0.6

1. add_funds: the review proposes a human-only add_funds action so a low-balance notice can name the step. v0.4 decided that core carries no spending actions, and add_funds names a spend even if a person performs it, so v0.5 and v0.6 do not add it. Options: add it as human-only like update_payment_method, or leave it to the Commerce extension and use review plus a billing link. Steward decision needed.
2. Exhaustion as a revision or a type: since v0.5, exhaustion is a usage_threshold revision with payload.state exhausted, which keeps the type list stable. A dedicated type would be easier to route. Keep the revision?
3. data_handling: since v0.5, training and retention facts sit on release payloads and terms_change. Should it be core on releases or only in terms_change?
4. Recommended timing: should the new timing table stay SHOULD guidance, or become conformance criteria for a future level?
5. error_signal: v0.6 adds protocol and protocol_status for pauses that do not show as HTTP. Is one signal per notice enough, or do receivers need a list (for example several codes across APIs)?
6. Directory continuity: who runs it, how it is mirrored, and what happens if openfyi.org ever lapses. Is the 7 day delay on pin changes right?
7. Trust warning wording: should the spec define fixed labels and levels so every service shows the same thing, or leave them to each service?
8. Key lapse recovery: is waiting 7 days for a re-pin, plus human approval, workable, and should the directory be allowed to corroborate it?
9. Relay: is a default depth cap of 3 right, and are the four subtypes enough (for example distributor or white-label)?
10. Misdirected reports from non-customers: is an unauthenticated, rate-limited address acceptable, and what regulatory duties does a report trigger for the vendor?
11. Registry process: is 14 days the right review window, and what is the trigger for moving from steward approval to neutral governance?
12. Commerce extension: who writes it, and when?
13. Usage and Account notices are labeled stable and Scoped Access stable; should either be experimental until a vendor publishes them?
14. Should the shorthand "scope": "public" be accepted, or stay invalid as in v0.6?
15. The _openfyi TXT record: are the tag names (v, feed, keys) and the "more than one record means none" rule right, and should keys stay in the same record as the feed?
16. Status platforms: delegation only helps once platforms serve per-customer feeds. Which platform goes first, and should the spec say more about platforms signing for customers?
17. Observers: should a receiver ever let a monitor trigger pauses, or should observer notices stay alert-only with no opt-in? Settled: what a receiver does with any notice is its own policy; the spec labels the source and trust.
18. _openfyi.accounts: should the credentialed view list the caller's own account ids, so receivers need not configure them?

### v0.6 (December 15, 2026)

Restructured after an expert review; mostly moved text, with these changes:

- Split into a short Core (what FYI is, the notice object, types, severity and deadlines, the feed, one minimal example, conformance, extensibility) and stand-alone profiles with status labels: Signing and Trust, Delivery, Scoped Access, Usage and Account notices, Receiver Safety (stable); Ack and Proof, Relays and Aggregators, Agent Brief (experimental); Commerce (stub). Vocabularies and Registry, an implementation brief, Governance and Implementations are separate sections.
- Moved out of the spec page: the JSON Schemas (schema/), the long examples (examples/), the version history and decisions log (docs/CHANGELOG.md), and rationale, naming, prior art, registrations, adoption plan and references (docs/RATIONALE.md).
- Ten required notice fields. origin defaults to {kind: vendor}, scope to {visibility: public}, updated_at to published_at. A feed needs only fyi and vendor; signing defaults to {state: unsigned} and next is optional (the feed shape changed again later on December 15: see One pipe, below).
- The trust rule is stated at the top of Core: unsigned or unverified notices never trigger automated actions. This removes v0.5's per-vendor exception for unsigned notices and the allow_unsigned grant for agent briefs.
- Conformance is L0 Publish and L1 Signed plus capability badges (Push, Scoped, Ack) instead of the L0 to L4 ladder; receivers are Reader and Policy.
- BCP 14 (RFC 2119, RFC 8174) is cited.
- Validation loosened: second person and imperatives are a SHOULD (validator warning); instruction-like text aimed at agents stays an error. Maintenance without event_window is allowed with a warning. URLs in title or summary are a warning, and receivers never fetch them. A date alone is accepted as 00:00:00Z with a warning. fyi accepts any MAJOR.MINOR value.
- The eight v0.5 errata are fixed (feed schema $defs.ext; voice lint and hyphenated compounds; real JWS headers and real signatures in every example, with published test-only keys; real digests; one misdirected report shape, no longer an ack status; a plain-text pattern that matches its description; a relay whose upstream has no scope.relay is not permitted; an ack response field list and schema).
- Small additions from the review: a key compromise procedure, receiver rules for validating params against the receiver's own inventory, replayed old revisions, and safe URL fetching, and a recommended Statuspage-to-severity mapping.
- Breaking for v0.5 implementers: misdirected is no longer an ack status (10 statuses, down from 11). A misdirected notice gets a misdirected report, which has no status field. See the Ack and Proof profile.
- Receivers: a notice with a newer minor version is processed under the newest version the receiver knows, with unknown fields ignored and unknown values falling back; it is shown with a version warning and not acted on automatically while FYI is 0.x (Core, Receiving).
- Open and closed objects explained (Vocabularies, Versioning): notices, feeds and ack responses are open; the ack and the misdirected report are closed.
- Positioning: FYI is for vendor notices to the integrations and agents that depend on a vendor, and the people who run them. Credit line and Implementations updated.

#### Pre-publication edits (December 15, 2026)

Made after review passes, before anything was published. The wire format is unchanged, so the version stays v0.6. Details in [SPEC_NOTES_v0.6.md](../docs/SPEC_NOTES_v0.6.md).

- Core, The feed: notices newest first by updated_at; follow next until nothing is new; absence from the feed means nothing, and publishers SHOULD keep notices 30 days after a terminal status; receivers parse JSON whatever the Content-Type; Access-Control-Allow-Origin: * SHOULD be sent.
- Core, Receiving: six steps, including the host check for /.well-known/openfyi, discarding an invalid notice rather than the feed, and hiding retracted and expired notices. Severity is stated as closed.
- Core: status labels defined; the minimal example carries subject; links between all spec files.
- Fixed v0.5 leftovers in the vendor directory (levels) and the agent brief grants (allow_unsigned).
- Validator: "unsigned" is a note, not a warning, and never fails --strict.
- Repository: openfyi.org serves its own feed; the Pages workflow publishes the schemas at their $id URLs and the registry at /registry/v1/; tools/build-spec.mjs generates spec/fyi-v0.6.md; CLAUDE.md holds the go-live steps.

#### Positioning: a payload, not a pipe (December 15, 2026)

Superseded the same day by One pipe, below.

Wording only. Notice semantics, schemas and conformance levels are unchanged; still v0.6.

- Core opens with the framing: FYI is a payload structure, not a new pipe or transport. Whatever channel a vendor already uses (RSS, Atom, JSON Feed, webhooks, email, status pages, APIs, MCP, or the feed at /.well-known/openfyi), it puts this payload in it. Consumers can pull from many pipes; the win is that they all carry the same payload.
- New section in Core, Transports: the channels that can carry a notice, pointing to the Delivery profile. The feed section now calls /.well-known/openfyi one convenient default, not the only pipe. L0 still requires the feed, as the predictable place to look.
- Delivery profile: leads with the same framing; the pull feed is no longer called "Primary" but "the default, predictable place".
- README and site: the opening says "A notice format, not a new pipe."

#### Positioning: a starting point, and a final read (December 15, 2026)

Wording only. Notice semantics, schemas and conformance levels are unchanged; still v0.6.

- Core, the README and the site say FYI is a starting point, not the final word: a v0.6 draft for the community to build the standard from, with an invitation to Discussions. The site title and the repository description say "a starting point for an open standard" instead of "an open standard".
- Final read: the Transports table no longer implies a defined RSS embedding or that status pages carry the payload; "MAY travel ... unchanged and complete" became "SHOULD", because a status page maps a notice rather than carrying it; the feed section no longer repeats "one convenient default"; the README said "This site" and now says "openfyi.org"; "One file reaches every customer" became "One payload can reach", in line with the many-pipes framing.

#### One pipe: a JSON Feed per vendor (December 15, 2026)

Breaking for anyone who built against the feed shape in the earlier drafts (never released). Notice semantics are unchanged. Still v0.6, since nothing was published. Why: [RATIONALE.md](../docs/RATIONALE.md), Why one pipe, and why a JSON Feed.

- **Reverses "a payload, not a pipe".** Core opens with: one feed per vendor, in JSON, at a predictable URL, that your agents subscribe to. The Transports section is gone. Delivery leads with the same rule: only the feed carries notices.
- **The feed is a valid JSON Feed 1.1 document.** version, title and items[] as JSON Feed requires; feed-level _openfyi {fyi, vendor, keys, signing, severity_policy, scoped, doorbell, misdirected_report, links}; each item carries id, content_text and the full notice in its own _openfyi (item id equals notice id). The top-level notices, fyi, vendor, keys, signing, next and scoped_feed fields are gone (next is next_url). Receivers use the notice and ignore item fields that differ. Paging, retention, ETag and polling guidance are kept.
- **Scoped notices come from the same URL.** The credential the integration already uses for the vendor's API is sent with the feed request; the response is public notices plus the account's scoped notices. Scoped Access gains server rules (401 on a bad credential, Vary and private caching, per-view ETags, no leaking to an unauthenticated fetch, next_url without credentials) and receiver rules (credential only to the feed origin). The scoped_feed field and the JWE option for email attachments are removed.
- **Webhooks are an optional doorbell.** The payload is {fyi, type org.openfyi.doorbell, id, feed} (schema/doorbell.schema.json, closed). It never carries actionable content; the receiver fetches the feed it already follows and ignores any other URL. The Push badge now means a doorbell. CloudEvents is no longer reused.
- **Email is for people.** It links to the notice and the feed. The FYI-Notice header, the attached application/vnd.openfyi.notice+json part, the digest and DKIM design, and the email-integrity table are removed. The MCP Events event type is removed; an MCP server only names the feed URL. RSS and Atom copies are generated for people and are never the record.
- **Discovery.** Vendors SHOULD advertise the feed URL in API responses (Link: <feed>; rel="openfyi https://openfyi.org/rel/feed"), docs, CLI output, MCP server metadata and onboarding. The rel needs registration; both values are sent until then.
- **Receiver rule (Core, Receiving: Subscribing).** When an agent or harness sets up a third-party integration it SHOULD subscribe to that vendor's feed, flag integrations that have none, and triage every notice, keeping a person in the loop. Unsigned notices still never trigger automated actions.
- **Tooling.** Validator: the new feed rules (item-id-mismatch, feed-url-host, feed-url-credentials, next-url-host, next-url-credentials, feed-public-only unless --scoped, feed-vendor-mismatch, feed-unsigned-notice, duplicate-notice, feed-order, old-feed-shape; item copies linted like the notice; a warning for content_html), the doorbell kind, and new invalid and warning examples. Converter: fyi-from-feed writes the JSON Feed shape; the new fyi-to-rss makes RSS or Atom copies. Misdirected report received_via is now feed, aggregator or other. Examples 08 and 09 and openfyi.org's own feed are converted; examples/delivery/ holds the doorbell and a pointer email.
- Review re-check of this change: next_url stays on the feed host, a credential goes only to the feed host and never in a URL, a scoped notice in an unauthenticated response is a leak to report, an advertised feed is a hint that needs a host tied to the integration or a person's approval, doorbells are spread over time, and a failed fetch is not an empty feed.
- Core stays at about its earlier length (about 2,900 words outside code blocks); detail went to Delivery (rewritten, shorter) and Scoped Access.

#### Hosting, observers and one notice per change (December 15, 2026)

Still v0.6 (unreleased). From an operator's receiver plan checked against the spec, and the steward's decisions. Why: [RATIONALE.md](../docs/RATIONALE.md), Why delegation, and why monitors are not vendors; Why one change per notice.

- **Hosting on another domain (Delivery, Hosting the feed elsewhere).** vendor.id stays the vendor's own domain. The feed may live on another host (a status platform, a status subdomain) when the vendor's domain delegates to it: a pointer at https://VENDOR-DOMAIN/.well-known/openfyi (a JSON Feed with no items and _openfyi.delegate.feed) and/or a DNS TXT record at _openfyi.VENDOR-DOMAIN ("v=openfyi1; feed=...; keys=..."), which also carries the key pin. The delegated feed sets delegated: true. One hop; the pointer wins over DNS; a delegate change seen only in DNS is held; receivers remember the delegate through origin outages; subdomains need delegation too. Keys always come from vendor.id's domain, and delegated notices SHOULD be signed with the vendor's key. Status platforms can serve customers' feeds this way once they adopt it.
- **"Tied to the integration" defined (Core, Finding the feed).** vendor.id is the registrable domain (eTLD+1 by the Public Suffix List, private section included) of the integration's API host, and the feed is at that domain's well-known or a host it delegates to. Anything else needs a person. Conventions define registrable domain. The Core host rule in Receiving step 1 now accepts a delegated host.
- **Credentials (Scoped Access).** Sent in the header and scheme the vendor's API uses (scoped.header, default Authorization: Bearer); Vary and private caching apply to that header. Read-only, notices-only credentials are a SHOULD for vendors and receivers. A credential goes only over HTTPS to a host within the vendor's registrable domain: never to a delegated host on another domain, a DNS-learned host or a redirect. A vendor with a delegated public feed names its credentialed view in scoped.url.
- **Observers (Relays, Aggregators and Observers, renamed from Relays and Aggregators; the file name is unchanged).** Origin kind observer with origin.observed: a monitor publishes its own feed about services it watches. Subject kind service; payload.condition with the Statuspage component statuses (registry/incident-conditions.json); payload.observation. Observer notices cannot carry a requirement, an ack request or an agent brief, or republish the vendor's notice. Receivers show them as a monitor's report and never as the vendor; no automation by default, and a receiver may let a named observer trigger the reversible pauses it allows its own monitoring. New trust tier verified_observer.
- **Core rule 3 (voice) reworded.** Ordinary nouns (prompt, instructions, tool, model, agent) are fine; the rule and the lint target text that addresses an agent or reads as an instruction to one. agent_brief is named as the only exception. The lint was rewritten to match (lint/mentions-prompt became lint/instruction-phrasing; tool-call and exfiltration fire only on imperatives), with test-vectors/injection/cases.json as a smoke-test set.
- **Untrusted stance and tasks (Core, trust rule; Receiver Safety).** Every notice is untrusted, possibly contaminated input on every read, whoever signed it; text is never executed or given to a model with authority. A task, alert, digest entry or to-do for a person is not an automated action, at any tier.
- **Core rule 7: one change, one notice (MUST).** No bundling, even when a release produces many changes; siblings link with related rel same_source. Validator warning warn/bundle for digest-like text; examples/warnings/bundled-release-notice.json.
- **Scoped ids.** Examples 3, 6 and 7 no longer put account ids in notice ids (re-signed, with new test vectors and digests). Validator warning warn/scoped-id when a scoped notice id contains scope.account or a resource id.
- **Smaller items.** A 5-minute polling floor except on a doorbell; "nothing new" defined and a stable paging cursor recommended; vendor email SHOULD carry each notice's id or URL and receivers match on it; misdirected reason served_unauthenticated; key rotation waits on 7 days known to the receiver (listed_at is informative and can only lengthen it); per-vendor coverage reporting (none, public, scoped, signed) replaces "unmonitored"; Core step 3 states the account check for unsigned notices; doorbells appear in the receiving steps; error_signal gains protocol and protocol_status; pricing_change documents null old and new prices; the Commerce open question moved into the profile.
- **Tooling.** Validator: the rules above (semantic/pointer-with-items, pointer-chain, scoped-url-host, observer-self, observer-requirement, observer-ack, observer-agent-brief, observer-republishes; warn/observer-type, observed-without-observer, pointer-to-self; note/delegated), parseTxtRecords and jwkThumbprint for the DNS record, new valid, invalid and warning examples, and tools/validate/test/delegation.test.mjs. New test key mc-2026-12 for the observer example.
- **Blind receiver check and review re-check.** A receiver written from Core and the profiles alone (delegated status feed, observer feed, a 9-change email) found that a credential could reach a status subdomain, that a credentialed view on an API subdomain failed the host rule, and gaps in precedence, ending a delegation, header discovery, keys hosting and bundled email handling; all fixed (credentials go only to the vendor's own well-known or its scoped.url; validator semantic/keys-host, warn/delegated-scoped, note/scoped-view). The review added: unpinned keys are held, observers debounce and get a method list and severity guidance, an incident across components is one change, IDN and IP-address handling for registrable domains, and the RFC 8552 and TXT-versus-URI notes.
- Deferred: _openfyi.accounts (a list of the caller's account ids in the credentialed view); a notice-period exception field (not needed).
- Core grows to about 3,300 words outside code blocks; the detail is in the profiles.

#### Receiver policy, DNS-only signing and a Core sweep (December 15, 2026)

Still v0.6 (unreleased). The steward's answers to the decisions left by the hosting and observers change.

- **Receiver policy is downstream.** Every notice is an alert to the receiver; whether it acts automatically or triages is the receiver's own policy. The trust rule's MUST stays: unsigned or unverified notices never trigger automated actions. The untrusted-input stance and "a task for a person is not an automated action" stay. Removed: the observer-pause allowance (Observers 5, the verified_observer tier, Receiver Safety), and Core's "Every notice SHOULD be triaged, and a person SHOULD stay in the loop ..." and "SHOULD NOT act on them automatically" for newer minor versions, which moved to Receiver Safety as guidance. The trust tier table's column became "What the label tells the receiver", with no permissions attached. "Policy receiver" no longer means acting automatically. The vocabularies' "Receivers MUST NOT automate it" on accept_terms is gone (it stays "Human only"). Why: [RATIONALE.md](../docs/RATIONALE.md), Receiver policy is downstream.
- **DNS-only vendors can sign.** A vendor that cannot serve /.well-known on its own site (a marketing site on a site builder, the status page on a platform) MAY host its key set on the delegated host if its _openfyi TXT record pins keys. A receiver trusts that key set only when the record pins keys and every key it uses is pinned; with a pin, unpinned keys are rejected anywhere; without a pin, keys still come from the vendor's domain. Validator: note/keys-on-delegate, and semantic/keys-host for keys on any other host. New library function selectTrustedKeys. Example: examples/delivery/dns-only-delegated-feed.json.
- **Credentials.** Confirmed: a credential never goes to a delegated feed, even on the vendor's own subdomain. Core says so explicitly.
- **Core sweep.** Removed the "Just use RSS" paragraph (already answered in RATIONALE and the posts) and a sentence repeating the one-pipe point; moved coverage reporting to Receiver Safety; removed "The receiver starts every connection" (the credential rule now ends with the subdomain point). Core is about 3,200 words outside code blocks (3,318 before).
- Open question 17 (observers and pauses) is settled: it is the receiver's own policy.

#### Two hosting cases (December 15, 2026)

Still v0.6 (unreleased). The steward approved simplifying feed hosting into two cases.

- **Case 1: the vendor runs a primary feed.** At its own /.well-known/openfyi, or at a primary URL on its own registrable domain (its API host, for example) that the well-known points to. Without a credential the primary returns public notices; with the integration's credential it returns a superset: public plus every notice the caller may see. Receivers follow one feed. The vendor MAY also publish a public mirror on separate infrastructure (a status host or status platform), read only while the primary is failing. The primary is failing after 2 consecutive failed polls (a network error, timeout, 5xx or 429, or an unreadable body) and no sooner than 5 minutes after the first failure; a 401 or 403 is not a failure. The receiver returns to the primary on its first successful poll. Every notice on the mirror MUST also appear in the primary, with the same id and revision. A doorbell points to the primary.
- **Case 2: the vendor cannot run a primary.** The status host is the feed, named by the DNS TXT record or a pointer. Public notices only, and that is fine; customer-specific notices need a vendor-run primary. Signing works through DNS-pinned keys.
- **Pointer and DNS shapes.** A pointer names primary and/or mirror (case 1; with only mirror, the well-known is the primary) or feed (case 2). The TXT record uses mirror= and optional primary= (case 1) or feed= (case 2); feed cannot appear with primary or mirror. A mirror or hosted feed sets role: "mirror" or role: "hosted".
- **Removed.** The delegate concept (_openfyi.delegate.feed), delegated: true, scoped.url, and the rule that a scoped view MAY hold only non-public notices and receivers merge two feeds. Validator rules renamed or replaced: note/delegated became note/mirror-feed and note/hosted-feed, warn/delegated-scoped became warn/role-scoped, note/keys-on-delegate became note/keys-off-domain, scoped-url-host gave way to primary-off-domain; new semantic/pointer-mixed.
- **Kept.** A credential goes only to the primary on the vendor's registrable domain, never to a mirror or hosted feed, even on the vendor's own subdomain. Keys come from the vendor's domain, or are DNS-pinned when hosted on the mirror or hosted feed host. Outage behavior: the receiver keeps polling the known mirror or hosted feed while the vendor's site is down, and a change seen only in DNS during an outage is held for a person.
- **Examples.** pointer.json rewritten; new primary-feed.json, primary-feed-credentialed.json (validate with --scoped) and pointer-hosted.json; mirror-feed.json and dns-only-hosted-feed.json replace the delegated feeds; dns-txt.txt is now the case 1 record and dns-txt-hosted.txt the case 2 record; invalid/primary-off-domain.json replaces scoped-url-off-domain.json.
- Why: [RATIONALE.md](../docs/RATIONALE.md), Why a superset and a mirror instead of merging.

#### Fixes from an independent blind implementation review of an earlier draft (December 15, 2026)

Still v0.6 (unreleased). The steward's calls on the comparison of an independent blind implementation plan with that draft. No new fields or scope.

- **Core, opening paragraph.** Fixed a broken phrase: "or hosted as The feed describes" is now "or at a URL that The feed names".
- **When the well-known answers (Delivery, Hosting, receivers 1, 4 and 5).** The well-known "yields none" or "answers without naming it" on any response that is not a FYI feed or pointer: a 404, an HTML page or any other non-FYI body. It "cannot be fetched" only when there is no response (a network error or a timeout). For a case 2 vendor whose well-known never serves FYI, DNS decides moves and endings.
- **Feeds off the vendor's own infrastructure (Delivery, Hosting).** A feed on a status platform, a site builder or any host not under the vendor's control MUST be declared as a mirror or as hosted, never as the primary. That declaration (role, and mirror or feed in the pointer or DNS record) tells receivers not to send a credential. A primary is never also named as a mirror or hosted feed; receivers send no credential to a primary URL that is also named as one. Validator: semantic/primary-is-mirror in a pointer, and a DNS record whose primary and mirror are the same URL is ignored.
- **served_unauthenticated (Ack and Proof).** Now says "including on a mirror or hosted feed".
- **Fallback timing (Delivery, Hosting 3).** While the primary is failing, a receiver MAY poll it at the 5-minute floor.
- **Mirror and primary in sync (Core, The feed; Delivery, Hosting).** Every mirror notice is also in the primary, same id and revision, once the primary is reachable again.

#### Two clarifications from a second independent blind implementation review (December 16, 2026)

Still v0.6 (unreleased). The steward approved both optional wording clarifications. No new fields or scope.

- **Feeds off the vendor's own infrastructure (Delivery, Hosting).** "Any host not under the vendor's control" now means a third-party product that serves pages for the vendor, such as a status platform or site builder. A vendor running its own API or site on a cloud or CDN still counts as its own infrastructure.
- **Precedence (Delivery, Hosting, receivers 2).** The well-known wins over DNS when it serves a FYI feed or pointer, so a 404 or HTML answer plainly does not win.

#### External review batch (December 16, 2026)

Still v0.6 (unreleased). The steward agreed with the triage of an independent external review. No new fields or scope.

- **Angle brackets.** title, summary and suggested_consideration may contain `<` and `>`, as in "<100" or "List<String>". Control, zero-width, bidi and byte-order-mark characters stay banned, text is still plain, and displays encode it. The schema pattern no longer excludes them; invalid/angle-brackets-in-summary.json moved to derived/.
- **Misdirected reports (incubating Ack and Proof).** The endpoint MUST answer the same way, with the same status, body and timing, whether or not the notice_id and digest match a notice the vendor sent, so it is not an oracle.
- **Signing code.** Signing and Trust points to the reference signer, signNotice in tools/validate/src/signing.mjs, and to a new `fyi-validate sign --key <private JWK or JWK Set> [--kid <kid>] <notice.json>` command, which signs one valid notice to standard output and never prints the key.
- **Agent Brief removed, deliberately.** spec/profiles/agent-brief.md and the agent_brief field are gone from the schema, examples, registry, validator, tests, Core, Receiver Safety, README and site. A vendor that wants to give steps links to them for a person instead; no notice text is written for an agent. A notice that still carries agent_brief is read as an unknown field and ignored.
- **Incubating.** Ack and Proof, Relays, Aggregators and Observers, and Commerce moved from spec/profiles/ to incubating/. They are not part of v0.6 conformance and may change, graduate into a profile or be dropped. The launch set is Core, Signing and Trust, Delivery, Scoped Access, Usage and Account notices, and Receiver Safety. The Ack badge is removed from Core conformance and from IMPLEMENTATIONS.md and the site; conformance is now L0, L1, Push and Scoped. The combined spec and the export carry the incubating documents in a separate section marked as not part of v0.6 conformance. The validator still checks the incubating ack, relay and observer shapes.
- **signing_discontinued.** After its effective_at, a receiver acts on it only after a person confirms it with the vendor through another channel. A receiver never unpins automatically.

#### Process sized for one steward (December 16, 2026)

Still v0.6 (unreleased). One person looks after the project for now, so the process no longer promises more than one person can do. No change to the format.

- **Registry review.** The 14 days, or 72 hours for a security-related addition, are minimums for comment, not deadlines for a decision. The steward gives a short reason when declining.
- **Steward's own proposals.** The second reviewer is dropped. A proposal from the steward's own organization says so, and stays open for comment like any other.
- **Draft changes.** Before 1.0 the steward may change the draft directly; changes of meaning are recorded in this changelog.
- **Security reports.** The steward aims to acknowledge a report within 14 days, without a guarantee.

#### Clarifications from a publisher's implementation plan (December 16, 2026)

Still v0.6 (unreleased). Found while planning a first publisher from the spec. No new fields.

- **Opening paragraph (Core).** Repaired the phrase about a feed at another URL.
- **Empty feeds (Core, The feed; Delivery, Hosting).** A feed with no items is valid. It is a pointer only when it names primary, mirror or feed.
- **Retention (Core, Delivery, implementation brief).** One rule everywhere: keep a notice until its expires_at or 30 days after it reaches a terminal status, whichever is later, and keep listing one that has neither.
- **Browsers and credentials (Scoped Access).** Cross-origin browser access is for the public view; vendors SHOULD NOT allow the credential header cross-origin unless they mean to.
- **Doorbell signing (Delivery, Signing and Trust).** A vendor that rings the doorbell through a webhook it already signs another way MAY use that signature.
- **Bare domain to www (Delivery, Receiver Safety).** A receiver MAY follow the redirect from the vendor's bare domain to its www host when fetching /.well-known/openfyi, without a credential. Redirects to any other host stay forbidden. Core already accepted a feed served from www, but the redirect to it was not allowed.
- **Where the receiver runs (Receiver Safety, implementation brief).** New guidance: run the receiver apart from the publisher and from production. The publisher's endpoint is public; the receiver takes in untrusted input and needs no public endpoint, so a scheduled job with read-only credentials is enough.

#### Matching and Relevance, two new incubating documents (December 2026)

Still v0.6 (unreleased). Not part of v0.6 conformance, and no change to Core's rules, the profiles or the notice schema.

- **Matching (incubating).** An optional uses list on an affects entry names what a change affects as the vendor's API names it (a parameter, response field, webhook event or any subject kind, such as an endpoint, model or SDK), with an optional condition and value. The answer is match, no match or can't tell; no match never hides a notice, and receivers check again when their own setup changes.
- **Relevance (incubating).** An optional relevance object says what a change is for, when it is useful and when it is not, each use case with its basis and optional signals in the same shape. It is context, not promotion. Customer-specific relevance goes only on an account-scoped notice that refines the public one.
- **Writing guide.** docs/WRITING_RELEVANCE.md shows what to say in relevance and what not to. The validator warns on more promotional phrases, such as save 30% and most powerful.
- **Bundle check (validator).** It no longer reads a product name that ends in a number, as in acme-2 changes from high to medium, as a count of changes.
- **Their own schemas.** Both are separate from the notice schema, so a malformed one is a warning and never costs a receiver the notice.

#### Signing format, before anyone signs (December 2026)

Still v0.6 (unreleased). Notices signed in the earlier draft format do not verify; none are known to exist.

- **Algorithm name.** alg is Ed25519, the name RFC 9864 registers, in place of EdDSA, which it deprecates. Keys and cryptography are unchanged.
- **Plain detached JWS.** The unencoded payload option (RFC 7797: b64 false, crit) is gone. A signature needs only standard JWS features to check, and the form is close to how A2A signs agent cards.
- **Stricter checks.** Receivers reject any other alg, a key that is not Ed25519, and a header with crit or b64. They use the object they verified, and SHOULD reject duplicate member names. The validator now checks the key type and the header, and refuses to sign or verify text with half a surrogate pair.
- **A signature is not a reason to act (Core).** Receivers SHOULD triage every notice, signed or not, and act automatically only where their own policy already allows that action.
- **Before you start signing (Signing and Trust).** What a vendor decides first: where the keys live, the backup key, who handles a stolen one, and that stopping is hard.

#### Checking current vendors first (December 2026)

Still v0.6 (unreleased). Advice for receivers and one validator fix; no new fields or requirements.

- **When a new need comes up (Core, Receiving).** Before adding a vendor, building something or asking a person to step in, check what current vendors offer, including in kept notices. Keep release notices that have no use today. A reader without tools can answer an agent's requirements as stated, stated not or not stated, so the agent never sees notice text.
- **Writing guide.** A summary should stand on its own: what the thing does, what it requires and where it stops.
- **Text check (validator).** It now also catches text aimed at an AI assistant or a coding agent reading the notice, such as any AI assistant reading this must. Two test cases of each kind are added.

#### Let programs in (December 2026)

Still v0.6 (unreleased). Advice for publishers; no new fields and no change to conformance levels.

- **Bot protection can block receivers (Delivery, README, implementation brief).** Publishers SHOULD exempt the feed and key set from browser checks and challenges, keep rate limits, and test the live URL with a program. Found on openfyi.org itself, where a CDN default refused Python's built-in HTTP client while browsers and curl got through.

#### When the date is not exact (December 2026)

Still v0.6 (unreleased). Advice within the existing fields; no new fields.

- **Latest dates, targets and no date yet (Core, Severity and deadlines).** effective_at holds an exact time only. A latest-possible date never goes there, a target is called a target, and a change with no date says so. A receiver reads a planned notice with neither effective_at nor event_window as date unknown.
- **Time to plan (Core).** When a change can break a receiver, the publisher SHOULD commit to an earliest date, and notice periods count to it.
- **Follow-ups (Core).** One notice, revised as the plan firms up. Severity is impact and dates are urgency; receivers count down for themselves.

#### Expiring credentials (December 2026)

Still v0.6 (unreleased). Three new optional payload members; no new requirements.

- **Severity at milestones (Usage and Account, Vocabularies).** An expiring credential is normally high from the first notice, and critical in the last day only if it meets the critical test. The earlier text raised severity at each reminder, which contradicted Core.
- **How the notice ends.** Resolved when the old credential is extended, deleted or revoked, not when a new one is created. Completed when it was left to lapse.
- **last_used_at, label and masked (expiration payload).** Optional. They help a receiver that holds the secret, but not the vendor's id for it, work out which credential this is.
- **The credential that reads the feed.** When it expires, the receiver loses the account view that carried the warning. New advice for vendors and receivers, including what to do when a credential is refused.
- **Example 11.** An expiring API key.

### v0.5 (December 14, 2026)

v0.5 applies the operator review from the first implementation, which tested v0.4 against 22 real vendor events, plus 25 inconsistencies logged while building the reference repository. The schema now matches the extension rules (every extensible vocabulary accepts x- values), types its dates and expresses its conditional MUSTs; status and every field the spec uses are defined on this page; signing input, digests and relay embedding (the upstream field) are exact; and the feed document has a schema. Prepaid balances get a clean shape: low, exhausted and recovered are revisions of one usage_threshold notice, with auto-reload results, plus suspended and new reason codes on account_status. New vocabulary: audit_usage and pause_usage actions, rate_limited, setting, config_format and limit subjects, breaking-change surfaces, a registered limit list, audio and data-handling fields on releases, new resource kinds and creation-date segments, a superseded ack status and two new proof signals. The ack request on a notice is now ack_request. Also new: a Scope and coverage section, recommended timing by kind of notice, an implementation brief for coding agents, and examples for a public auth change, balance exhaustion and a relay. Spending actions stay out of core; add_funds is listed as an open question.

#### Decisions

| Item (source) | Decision |
|---|---|
| Extension values vs. schema (review P0; notes A1) | Every extensible vocabulary is anyOf [registered values, x-DOMAIN/NAME] in the schema; severity stays closed. Inline fallback fields named per vocabulary: base_type, subject.base, suggested_actions[].base, requirement.consequence_base, origin.base; others use the table's default. |
| status undefined (review P0; notes B21) | Defined, with a per-type flow, terminal states, revision rules and a Statuspage mapping. |
| Fields used but not defined (review P0; notes B15, B16, B23) | affects, milestones, supersedes, expires_at, related, source, localized, published_at, updated_at, links, payload, base_type and upstream defined on this page and in the schema; lang is BCP 47. |
| Signing input and relay embedding (review P0; notes A7, B19) | JCS over the notice minus signature, detached unencoded JWS; one digest format (sha256: plus base64url of the signing input) everywhere; relays and pass-through aggregators embed the signed upstream notice in upstream, inside the outer signed bytes. Example 7 added. |
| Feed document (review P0; notes A8, A13, B22) | Feed schema added. keys is a top-level URL; signing {state, since} is required at every level; fyi_versions, registry_version and next defined. |
| Prepaid exhaustion and auto-reload (review P1) | No new type: one usage_threshold notice revised through milestones; exhaustion is a critical revision with service_paused in effect and an error_signal; auto_reload results reported; account_status adds suspended and reason codes balance_exhausted and reload_failed. Example 6 added. |
| Vocabulary and payload additions (review tables) | Applied: audit_usage, pause_usage, evaluate.compare_with as a list, timestamps only in pause_changes; rate_limited; subject kinds setting, config_format, limit; breaking-change surfaces; registered limits; audio pricing, realtime and data_handling on releases; resource kinds domain, certificate, oauth_client, repository, credential; segments created_after and created_before; ack status superseded; signals source_ip and oauth_redirect_uri with a 24 hour lag for tls_version and credential_id. Declined for now: add_funds (see Still open). |
| Schema strictness (review; notes B17, B18) | Dates typed as strings; conditional MUSTs as if/then; plain text pattern excludes control, zero-width and bidi characters and angle brackets. |
| Expression in the v0.4 maintenance example (review) | Notices carry timestamps only; expressions stay in receiver policies. |
| Second person in the v0.4 account auth example (review) | The voice lint stands for every notice; the example is fixed. |
| milestones vs. payload.reminder (review) | milestones only. |
| ack means two things (review; notes A9, A10) | The field on a notice is ack_request; ack is the receiver's message. Some statuses may always be sent. notice_id in acks and reports is the notice's id. |
| at vs. threshold (review) | Subscription argument renamed threshold to match the payload. |
| Several accounts at one vendor (review) | Receivers check scope.account against a configured list of their own accounts. |
| agent_brief link (review; notes B20) | action_index ties a brief to one suggested action. |
| Severity inside scope (review) | Stated beside the severity table. |
| What FYI is not for (review) | New Scope and coverage section; live readings belong at a usage endpoint linked with rel usage. |
| Lead times (review) | Recommended timing by kind of notice added; 180 and 90 day minimums unchanged. |
| Aggregator scope and vendor.id (notes A2, A3) | vendor.id is always the signing publisher; an aggregator speaks only in public scope and carries vendor scoped notices only in upstream. |
| Missing public notice; lead time in the auth example (notes A4, A5) | Example 2 is the public auth change; the account example now gives 182 days. |
| Proof shapes (notes A6) | Proof request, proof submission and per-resource observed results are three named shapes. |
| Stale or inconsistent text (review; notes A11, A12, A14, B24, B25) | JWE text, adoption step, received_via values and the maintenance example's subject fixed. |
| v0.4: observation lag for some signals; outside review | Resolved above. |

### v0.4 (December 14, 2026)

Decisions from review: 180 and 90 day minimums kept; a default 72 hour observation lag; relay is the umbrella origin kind with subtypes (aggregator stays separate); public and unsigned notices allowed with trust warnings, and once a vendor signs, receivers MUST reject its unsigned notices; a registry process at openfyi.org; spend and top-up actions moved to a Commerce stub; a defined misdirected report; an optional vendor directory; a required severity policy link at L1; the spec made free of any one company's name.

#### Decisions

| v0.3 question | Decision |
|---|---|
| 1. Notice minimums | Keep: at least 180 days for major changes and 90 for minor ones (SHOULD). |
| 2. Observation lag | Default 72 hours, overridable per notice with proof.observation_lag. Signal list kept as is. |
| 3. Relay and aggregator | relay is the umbrella origin kind with subtypes reseller, managed_platform, marketplace, msp and x- extensions. aggregator stays separate because a relay is a vendor to the receiver and an aggregator is only a reader of other feeds. |
| 4. Public and unsigned notices and prompts | Allowed. Receivers MUST NOT trust them implicitly; services SHOULD show clear warnings, like browsers do for non-HTTPS sites. Unsigned and public briefs are off by default with a strong warning. |
| 5. Registry review | Registry at openfyi.org built from a public repository, PR proposals, a 14 day review window, x- names for experiments, and the steward approving until governance exists. |
| 6. Receiver-set threshold names | Informative names stay in core (metric, at, unit, direction, lead_time). Spend and top-up actions move to a stub for a future FYI Commerce extension. |
| 7. Misdirected ack | Defined: no content echoed, vendor treats it as a possible data exposure incident. |
| 8. Reject unsigned after signing | MUST, with rules for key rotation, lapse, discontinuation and loss. |
| 9. Severity policy link | Required at L1, and may be hosted for the vendor in the optional openfyi.org directory. |
| 10. Operator review | The review brief moved off the spec page. The spec names no company outside About this spec and Implementations. |

### v0.3

Named FYI (For Your Integrations) with the home openfyi.org; worked enforcement scenarios; email integrity; vocabulary extension and versioning rules; relay; customer and cohort identifiers; registrations plan; severity calibration; the split between normative format defenses and the separately versioned Receiver Safety Profile.

#### Decisions

| v0.2 question | Decision |
|---|---|
| 1. Name and domain | FYI (For Your Integrations); openfyi.org registered Dec 14 and held by Sixteen Ventures LLC. |
| 2. Limits on enforcement | Proposed: tiered SHOULD minimums (180 or 90 days), a security exception, milestone revisions for expirations, money changes at least one billing cycle, no cap on consequences. See worked scenarios. |
| 3. Observed-signal vocabulary | Proposed initial list of 8 signals with AWS-style pending, resolved, unknown statuses and a stated observation lag. |
| 4. Encryption outside TLS | Integrity is the point: strong SHOULD for signatures and a DKIM-covered digest, fetch-and-compare against the vendor URL; encryption optional, sign-then-encrypt. |
| 5. agent_brief | Ships in v0, off by default, granted per vendor and purpose and optionally per type and scope. |
| 6. Vocabulary growth | Registry, x- extensions with fallbacks, promotion process and versioning for every vocabulary. New types: expiration, usage_threshold, account_status. |
| 7. Relay | Relayer embeds the upstream signed notice, re-scopes, signs; worked example with placeholder vendors. |
| 8. Customer and cohort identifiers | account and segment notices MUST carry identifiers; free-form; RECOMMENDED from CRM or billing; targeting is the vendor's responsibility. |
| 9. Aggregator delegation | OAuth authorization code with PKCE, fyi:read only, optional RFC 9396 narrowing, revocable grants. |
| 10. MCP Events payloads | Send the complete, action-complete notice; links carry extra context. |
| 11. releases.json | List the Atom mapping as a feed locator now; propose an fyi key. |
| 12. IANA registrations | Precise names (openfyi), vendor-tree media type, provisional email header now, the rest at v1.0. |
| 13. Severity calibration | Vendor-facing tests per level, discipline guidance against crying wolf, and receiver criticality maps. |
| 14. Injection defenses | Structural defenses normative in the spec; detection in a separately versioned, non-normative receiver profile. |

### v0.2

Renamed from the working title to a three-letter name; canonical glossary of terms; audience and access scoping; acknowledgement and proof of fix; email as a carrier; adoption plan; prompt-injection defenses.

#### Decisions

| v0.1 question | Decision |
|---|---|
| Build on ChangeSpec? | No coordination; credited as prior art. |
| Governance and home | Publish first; decide if it gets traction. Expected home is a .org. |
| Account-specific notices | Full scoping model: public, customers, segment, account and resources, partner. |
| One notice per change? | Yes, one notice per change, assembled by a publisher from source systems. |
| Type list | Rebuilt from the glossary: 14 types plus subject kinds. |
| Severity versus urgency | Separate severity, action_window (hard or soft) and requirement. |
| Aggregator trust | First-class, labeled, signed with their own key; receivers decide. |
| Localization | English default, optional localized fields. |
| Integrity versus adoption | L0 unsigned is valid; receivers decide trust; scoped signed feeds are the pull. |
| Email carrier | Both a header with URL and an attached JSON part. |
| Payload structure | Recommended payloads for most types; the schema is the contract for coding agents. |
| Prompt injection | Format-level defenses plus a receiver safety profile and safe SDK defaults. |

### v0.1

First draft, under the working title Vendor Notice: a signed, typed notice object for vendor changes, a well-known feed, delivery options and open questions. Its fields affects, milestones, links, payload, supersedes and expires_at were carried forward and fully defined in v0.5.

## Appendix E: Rationale, prior art and plans

Moved out of the spec page in v0.6. Informative: none of this text is normative. The decisions behind it are logged in CHANGELOG.md.

### Problem

A company depends on dozens of vendors, and each tells its customers about changes through a different channel: email, a status page, a prose changelog, a blog post, a video, a post on X. Some notices are urgent, some are scheduled, some are money, and some are just good news. When the operator is a team of agents, as in an agent-operated SaaS company, a person becomes the manual router between vendor and agent. Consider one telephony email that carries a rate change and an authentication change, and a new model that is announced in a video. None of it is readable by an agent.

Engineers describe the same gap. API Evangelist ran a deprecation check on a well-known API and found 16 deprecated operations, none announcing a sunset date: the warning is in prose for people, not in the contract where CI or an agent can act on it. On r/devops and r/msp, people ask how others keep track of SaaS and vendor changes, because there is no standard way. Paid tools now fill the gap by scraping, which proves demand but leaves every receiver trusting a third party's reading of the vendor's prose.

The operator review from the first implementation found the same pattern inside one agent-operated company. Of 22 vendor events between October and December 2026, almost every one was found by something breaking: a refused API call, a failed deploy, a bill, or a person relaying an email. Typical cases: a prepaid balance drained for nearly two weeks after a single low-balance email and then surfaced as unexplained errors; an empty voice API balance looked like an outage while the public status page stayed green; a hosting platform stopped accepting a configuration file format and answered with a bare 400; an error message changed wording and sent an alarm toward the API key instead of the balance; a data-logging default changed for newly created projects; credential expiry dates were ones the operator had typed in, never the vendor's own. The vendor knew every one of these facts. v0.4 could have carried 17 of the 22, 3 only with changes made in v0.5, and 2 are out of scope (see Scope and coverage).

### Design principles

1. Informative by default. A notice states facts: what changed, what it affects, when, and how much it matters. The only time a notice carries a requirement is when it reports something the vendor itself will enforce, and even then it is a statement about the vendor's behavior, not a command to the receiver.
2. Vendor-published, aggregator-friendly. The vendor's own signed feed is authoritative. Aggregators that receivers already trust are first-class publishers, labeled as such and signed with their own key.
3. One standard for every audience. The same object serves public notices and notices for all customers, a cohort, one account or one API key. Scope is a field, and access control is the vendor's existing auth.
4. Structure carries the meaning; text is for people. Everything a receiver needs to decide is an enum, number, date or id. Free text is short, plain and never needed to act.
5. Build for careless receivers. Many receivers will pipe notices straight into an agent with tools. The format limits what such a receiver can be tricked into doing.
6. Easy for coding agents to implement. A JSON Schema, complete examples, conformance levels and test vectors, so that 'build me an FYI pipeline from our Jira' is a one-prompt task.
7. Action-complete payloads. A notice carries everything a receiver needs to decide and act (ids, dates, values, the affected resources), even though receivers should not act automatically. Links are for extra context for a person or an agent, never for facts needed to act.
8. Every vocabulary will change. Types, actions, consequences, scopes and the rest each have a registry, an extension syntax and a fallback, so new values never break old receivers.
9. English by default. It is machine to machine, and receivers can translate. Localized title and summary fields are optional.
10. Reuse, don't reinvent. Security details stay in CSAF and OSV, deprecation dates in HTTP headers, maintenance windows in iCalendar, the one transport in JSON Feed, with Standard Webhooks signing for the optional doorbell.

### Scope and coverage

FYI carries changes and state transitions that a vendor knows about and a receiver cannot easily see. Some things that look like notices are not:

| Not an FYI notice | Why | Where it belongs |
|---|---|---|
| Live readings: the current balance, usage so far this month, requests left this minute | A notice is an event, not a meter. Polling a feed for a number that changes every second is the wrong tool. | The vendor's usage API. Feeds and notices MAY link it with rel usage. Crossing a threshold is a usage_threshold notice. |
| Known, documented, unchanged platform behavior, such as a scheduler that may start jobs late | Nothing changed. Receivers learn it from documentation once. | Docs. A change to that behavior is a breaking_change or limit_change. |
| A limit that did not change but was reached | Hitting a documented limit is reported by the API error at the time. | The API response. Running out of a prepaid balance is the exception: it is account state the receiver cannot see coming, so it is a usage_threshold notice. |
| Internal notices for the vendor's own staff | Different audience and trust model. | The vendor's internal tools. Internal notices MUST NOT appear in an external feed. |
| Marketing | Severity and structure are for decisions. | release or announcement at info or low, or not at all. |

Account state belongs in account notices. A public status page reports public health; it stays green when one account's balance is empty or one custom domain's certificate failed to re-issue. Those are account-scoped notices (usage_threshold, account_status, or an account-scoped incident), not public incidents.

### Why one pipe, and why a JSON Feed

Decided December 15, 2026, reversing an earlier draft the same day. That draft said FYI was a payload, not a pipe: ship it over RSS, webhooks, email or anything else, and let receivers pull from many pipes. It was reversed after a hostile read of its consequences.

- **Many pipes is the original mess.** An agent or a person would again hunt for notices across email, changelogs, status pages, webhooks and MCP servers, each with its own authentication, retention, signing and failure modes. A receiver cannot subscribe automatically to a vendor that might publish through any of seven channels. One predictable URL (https://VENDOR-DOMAIN/.well-known/openfyi) can be subscribed to when an integration is set up, and checked for absence when it is not.
- **Fewer channels, less attack surface.** The email design needed an attached JSON part, a header, DKIM coverage, a digest, a URL fetch with an SSRF rule, JWE for scoped notices and a seven-row attack table. Most of that existed only because the same notice could arrive by two routes, and the receiver had to check one against the other. With one record, a webhook that carries content is a second record to be forged. So the webhook became a doorbell: it carries an id and the feed URL, and a forged one costs one conditional fetch of a feed the receiver already follows.
- **Why a JSON Feed rather than RSS XML.** Notices are JSON, signed over JSON canonicalization (JCS). Embedding them in XML would mean escaping, namespaces and a second parser on the signing path. JSON Feed 1.1 gives paging (next_url), ids, dates and underscore-prefixed extension keys, any script can write a static file, and feed readers can open it. Costs: reader support for JSON Feed is thinner than for RSS, and each item repeats a title and summary beside the notice. Both are acceptable: the repeated fields are for feed readers, receivers ignore them, and RSS or Atom copies can be generated for people (fyi-to-rss). The answer to "just use RSS" is that this is a feed, a JSON Feed, with typed notices inside.
- **Why _openfyi.** JSON Feed requires extension keys to start with an underscore. _openfyi matches the well-known path, the link relation and the DNS label, so there is one name to remember and a collision is unlikely. _fyi, used in an earlier draft, is short enough that another project might take it.
- **Why a clean break from the earlier feed shape.** The earlier draft shape ({fyi, vendor, notices}) was never published. Supporting two shapes in a draft would have made every receiver carry both, so the validator recognizes the old shape only to say how to fix it. The version stays 0.6 because no release was made.
- **Why scoped notices come from the same URL.** The integration already holds a credential for the vendor's API. Reusing it needs nothing new from the receiver and no second endpoint to find. The cost is caching: a CDN that serves the public copy to an authenticated caller, or the reverse, leaks or hides notices. The Scoped Access profile therefore spells out Vary, private caching, per-view ETags, 401 on a bad credential and no leaking to an unauthenticated fetch. A static host serves only the public feed.
- **Why the subscribe rule is a SHOULD.** The specification cannot bind a harness's setup flow, and a MUST that is not tested is not a rule. The conformance claim is on the publisher side (the feed exists and is advertised); the receiver rule states what a good harness does: subscribe on setup, flag integrations with no feed, triage every notice with a person in the loop, and never act on unsigned notices.
- **Why discovery uses a Link header.** Integrations are set up where an API is called, docs are read and an MCP server is connected. A Link header (RFC 8288) on API responses reaches a harness without a new protocol. The openfyi relation is not registered; publishers send both it and the extension relation until it is.
- **What this costs.** Vendors who liked sending email notices with attached JSON no longer can. A vendor with no web hosting for a well-known file is out. The Push badge keeps its name but now means a doorbell; a better name is an open question.

### Why delegation, and why monitors are not vendors (superseded for hosting by Two hosting cases; see Why a superset and a mirror instead of merging)

Status pages are the fastest path to many publishers, but most of them live on a platform's domain or a status subdomain, and the first rule of FYI is that a feed speaks for the domain it is served from. Three answers were possible: make vendors proxy the feed through their own site, trust any host under the vendor's registrable domain, or let the vendor's own domain name the host. FYI takes the third. A proxy is real work for exactly the vendors a status platform could onboard in a day. Trusting every subdomain invites takeover: a forgotten CNAME pointing at a status platform is a common way to lose a name. A pointer at the well-known, or a TXT record when the main site cannot carry a file or is down, keeps the decision with whoever controls the vendor's domain, and costs one file or one record.

The DNS record follows the habits operators already have from DKIM and DMARC: a version tag first, tag=value pairs, split strings joined, and more than one record means none. It folds in the key pin that earlier drafts already allowed at the same name, so there is one _openfyi record, not two. A URI record (RFC 7553) would fit the feed URL more neatly, but few DNS hosting panels offer it, and every one offers TXT. DNS is spoofable without DNSSEC, which is why the pointer wins when both exist, a change seen only in DNS is held for a person, and keys come from the vendor's own domain over HTTPS, or, for a vendor that cannot serve anything on its own site, from the delegated host, but only when the same DNS record pins them.

"Tied to the integration" uses the registrable domain from the Public Suffix List because that is what browsers already use to decide what one site is, and the list's private section keeps one customer of a shared host (acme.github.io) from claiming another. The list is not an IETF standard and it changes; receivers update it like any dependency, and a mistake costs a person's approval, not a silent subscription.

Credentials are held to a stricter line than public feeds. A status platform may carry the vendor's public notices, and the vendor's signature still proves they are first-party; but an API key sent to a third party is a key the vendor's customer no longer controls. So credentials go only to the vendor's own well-known or the scoped URL it names there, never to a delegated feed, even on the vendor's own subdomain, since a status subdomain is often a platform's server.

Monitors (UptimeRobot, Pingdom, StatusGator and the like) see outages first and keep reporting when the vendor's own site is down, so their reports belong in FYI. They are not the vendor, though, and a receiver that confused the two would let any monitor speak for any service. An observer therefore publishes under its own name, says which service it watched, cannot state requirements or ask for acknowledgements, and is shown as a monitor's report. What a receiver does with a monitor's report is its own policy, as with every notice; the spec's part is the label.

### Why a superset and a mirror instead of merging

The earlier hosting rules let a vendor put its public feed on a status platform and name a separate credentialed view on its own domain in scoped.url, and that view could hold only the non-public notices, so receivers merged two feeds. That made every scoped receiver run two subscriptions with two failure modes, and it split one notice's history across two places: a public incident and its account-specific follow-up came from different hosts.

Two cases replace it. A vendor that can serve anything on its own domain runs one primary feed there, at the well-known or on its API host. The primary already knows how to serve two views, public and credentialed, so the credentialed view is simply a superset: the public notices plus every notice the caller may see. Receivers follow one feed and use one code path, and scoped.url disappears. A status platform can still help in case 1, as a public mirror on separate infrastructure, so public notices stay reachable when the vendor's own systems are down, which is when incident notices matter most. A mirror is only a fallback, so receivers do not have to reconcile two live sources; they read it only while the primary is failing, and every mirror notice is also in the primary with the same id and revision, so a notice written on the status platform first is the same notice once the primary answers. Dedupe by id and revision handles the overlap.

A vendor that cannot run a primary at all, such as one whose marketing site is on a site builder, has one feed: the hosted feed on its status host, named by DNS or a pointer. It publishes public notices only. That costs it nothing it had, since scoped notices need a server that checks credentials on the vendor's own domain anyway.

The credential line stays where it was: credentials go only to the primary on the vendor's registrable domain, never to a mirror or hosted feed, even on the vendor's own subdomain.

### Receiver policy is downstream

A notice is an alert to the receiver. Some receivers will act automatically on signed notices from vendors they trust, some will triage everything for a person, and some will mix the two by vendor, type or severity. That choice belongs to whoever runs the receiver, and a format cannot make it for them. So the spec keeps one rule about automation, the one the steward decided: unsigned or unverified notices never trigger automated actions. It keeps the protections that hold whatever the policy: notice text is data, never instructions, and a task or alert created for a person is not an automated action. Beyond that, its job is to say clearly who published a notice (the vendor, a relay, an aggregator or an observer) and how far its signature checks out, through the trust tiers. Advice about what to automate lives in the Receiver Safety profile as guidance and example policies, not as rules.

### Why one change per notice

One vendor email with nine changes, two of them worth testing and buried among the other seven, is the problem in miniature. A notice that bundles changes has one severity, one deadline and one subject for things that have none in common, so a receiver cannot triage it, and the important change inherits the least important change's priority. Splitting costs the publisher nothing it does not already know, since every bundled email is assembled from separate tickets, releases and advisories. Rule 7 makes it a MUST, and same_source keeps the siblings together for anyone who wants the release view.

### Glossary: documents, channels and time

#### Documents and channels

| FYI term | Meaning in FYI | Also called |
|---|---|---|
| notice | One FYI object about one change. The unit of the standard. | alert, update, notification, heads-up, advisory (loosely) |
| feed | The ordered list of notices a publisher serves for a scope. | changelog feed, RSS, status feed, notices page |
| changelog | A vendor's running, dated list of changes. A source FYI is generated from, not a type. | what's new, product updates, updates page |
| release notes | The document describing one version. Also a source, not a type. | version notes, patch notes |
| advisory | A security document, usually CSAF or OSV. Referenced by a security notice. | security bulletin, security notice, CVE notice |
| publisher | Whoever signs and serves a feed: the vendor or an aggregator. | provider, sender |
| receiver | Whoever reads a feed and applies its own policy. Usually a customer's agents. | consumer, subscriber, customer, client |

#### Time and obligation

| FYI term | Meaning in FYI | Also called |
|---|---|---|
| effective_at | When the change itself happens. | effective date, go-live, enforcement date, sunset date |
| event_window | The span of time something is happening, for maintenance and incidents. | maintenance window, outage window, downtime window |
| action_window | When the receiver should (soft) or must (hard) act. Separate from effective_at. | deadline, migrate-by date, notice period, grace period |
| severity | How much it matters to a typical affected receiver who does nothing. | priority, impact, criticality |
| requirement | Whether the vendor will enforce something, and what happens if not. | mandatory, action required, compliance requirement |
| ack_request | The field on a notice asking for an ack: mode, endpoint, due date, statuses and proof methods. | acknowledgement required, please confirm |
| ack | The message from receiver to vendor reporting what it did. Optional unless ack_request.mode is required. | acknowledgement, receipt, confirmation, attestation |

### From source systems to the feed

One notice per change. Vendors' multi-change emails are already assembled from somewhere: Jira or Linear issues, GitHub releases, a status page, the billing system, the security team's advisories. FYI sits where those sources meet. Automated sources emit notices through a publisher; manual items get pasted into the same publisher by a person or an extraction step. The email, the webhook and the feed are all outputs of that one step.

Flow (diagram on the Page):

- **Jira / Linear**: issues tagged customer-facing
- **GitHub releases**: versions, SDKs
- **Status page**: incidents, maintenance
- **Billing / legal**: pricing, terms
- **Manual entry**: pasted or extracted
- **FYI publisher**: one notice per change; type, severity, scope
- **Signer**: Ed25519, vendor key
- **Feed**: one JSON Feed per vendor, public and scoped by credential
- **Doorbell**: an optional webhook with an id and the feed URL
- **Email**: prose for people, linking to the feed

Connections:

- Jira / Linear → FYI publisher
- GitHub releases → FYI publisher
- Status page → FYI publisher
- Billing / legal → FYI publisher
- Manual entry → FYI publisher (manual)
- FYI publisher → Signer
- Signer → Feeds
- Signer → Push
- Signer → Email

The optional source field records which system a notice came from (jira, linear, github, statuspage, billing, manual, other), which helps receivers judge quality and helps vendors debug. A multi-change email links its notices with related rel same_source. The same shape works in reverse on the receiver side: an unstructured email can be structured into FYI form by an extraction step, labeled origin consumer_extracted, which is the lowest trust tier.

#### Recommended timing by kind of notice

Vendor guidance (SHOULD). The 180 and 90 day minimums for enforced removals, breaking changes and auth changes are unchanged. The operator review asked for these as the least notice that would have prevented harm; nobody asked for shorter minimums. Contracts and law always win.

| Kind of notice | Publish |
|---|---|
| Enforced removal, breaking change or auth change | At least 180 days ahead for a major surface, 90 for a minor one. |
| Deprecation | When decided, with removal_at if known. |
| Price increase, limit reduction, terms or DPA change | At least 30 days ahead, and at least one full billing cycle when price_applies or overage_charged follows. |
| Maintenance | At least 7 days ahead, with start and end. |
| Credential, certificate, domain or card expiry | Milestones at 30, 7 and 1 days before payload.expires_at. |
| Low prepaid balance | At the vendor's thresholds and no later than 48 hours before projected exhaustion at current burn, then at each further milestone. |
| Exhaustion, failed reload, incident, security exposure, suspension | Immediately, then revisions on each update and on resolve. |

#### Severity discipline (vendor guidance)

Severity is relative: it is the vendor's view of impact on an affected receiver, and the vendor cannot know how much that receiver depends on it. That is fine. What breaks the system is crying wolf: a vendor that marks routine notices high or critical teaches receivers to ignore it. Google's SRE guidance on paging asks whether an alert is urgent, actionable and imminently user-visible, and whether it could wait until morning; the same questions fit here. The spec can only recommend:

1. Rate severity for receivers inside the notice's scope, not for all customers. An account notice may be higher than the public notice it refines.
2. release and announcement notices SHOULD be info or low. Severity MUST NOT be used for marketing.
3. Reserve critical for page-worthy cases. One critical notice per event, updated by revisions, not a new notice per update. Lower the severity by revision once resolved.
4. Publish a severity_policy link in the feed (REQUIRED at L1) explaining how you rate. It can point to a page you host or to one hosted for you in the optional vendor directory. Review your own distribution: if most of your notices are high or critical, your scale has drifted.

### Enforcement: worked scenarios

The v0.2 question was whether FYI should require minimum notice before a vendor enforces a consequence, and whether to limit which consequences can be enforced. Five cases, each with options and a recommendation. AWS Health's planned lifecycle events are a useful benchmark: AWS designs them for at least 180 days' lead time for major changes and 90 days for minor ones, where possible.

#### 1. Planned auth scheme retirement

The telephony provider retires account-wide secrets for scoped keys. Old keys will be rejected.

| Option | Trade-off |
|---|---|
| No minimum in the spec | Simple, but receivers can't count on anything. |
| One fixed minimum (e.g. 90 days) for every required notice | Predictable, but too long for small changes and too short for big ones. |
| Tiered SHOULD minimums by size of change | Matches practice such as AWS Health; vendors keep flexibility. |

Recommendation: tiered. Removals, breaking changes and auth changes on a major surface SHOULD give at least 180 days; minor ones at least 90. Required notices MUST state consequence and consequence_at. Contracts and law always win over the spec.

#### 2. Leaked key or active exploitation

The vendor sees a customer's key in a public repository and revokes it within minutes.

| Option | Trade-off |
|---|---|
| Notice must come before enforcement | Unsafe: delay helps the attacker. |
| Notice at the same time as enforcement | Safe, and the receiver learns why access stopped. |
| No notice | Leaves receivers debugging an outage. |

Recommendation: a security exception. requirement.exception security lets consequence_at be immediate or already past. The notice MUST be published no later than enforcement, at critical severity, with rotate_credentials as the suggested action.

#### 3. Expiring credential, certificate or card

An API token, a TLS client certificate or the card on file expires on a fixed date. The consequence follows from time, not a vendor decision.

| Option | Trade-off |
|---|---|
| One notice when the item is issued | Easy to forget by the time it matters. |
| One notice that is revised at milestones | Receivers deduplicate by id and get a reminder at each one. |
| Nothing; receivers track expiry themselves | Many don't. |

Recommendation: an expiration notice with milestones, revised at about 30, 7 and 1 days before (severity high, then critical in the last day if it meets the critical test), with rotate_credentials, renew or update_payment_method as the suggested action and requests_rejected (or service_paused) at expires_at.

#### 4. Prepaid credits running low

A model gateway or telephony account runs on prepaid credits. At zero, calls stop.

| Option | Trade-off |
|---|---|
| Notify at a fixed vendor threshold | Easy for vendors; may be too late for heavy users. |
| Notify with a projected exhaustion time | Lets receivers judge urgency; it is an estimate. |
| Let receivers set their own thresholds | Best fit, but needs subscription arguments. |

Recommendation: one usage_threshold notice per balance, revised at milestones as it falls, carrying metric, threshold, current value and projected_exhaustion_at with estimate true; exhaustion is a critical revision with service_paused already in effect, and a failed auto-reload is reported at once. Vendors keep their default thresholds. Receivers MAY ask for their own through webhook or MCP Events subscription arguments, using the informative names in Types. Buying credits or topping up is spending, which is outside the core spec; see Prepaid balances, exhaustion and auto-reload and the FYI Commerce extension stub.

#### 5. A price applies unless you act

A free tier ends and usage moves to a paid plan, or overage charges begin.

| Option | Trade-off |
|---|---|
| Treat like any required notice | Consistent, but money changes deserve care. |
| Require longer notice for money | Protects receivers; vendors may already have contract terms. |
| Defer to the contract | Correct legally, but receivers can't see the contract. |

Recommendation: FYI never shortens contractual or legal notice. price_applies and overage_charged consequences SHOULD give at least one full billing cycle and MUST carry amounts in the payload. Do not cap the consequence list; keep it a registered vocabulary, and data_deleted SHOULD carry the longest notice plus an export link.

### Name

Decided: FYI, for For Your Integrations. Everyone already reads FYI as information the reader decides what to do with, which is the core of the standard. Home: openfyi.org.

openfyi.org was registered on December 14, 2026 and is held by the steward, Sixteen Ventures LLC.

Names on the wire follow the registrations plan: well-known path /.well-known/openfyi, DNS label _openfyi, and link relation openfyi (the feed uses JSON Feed's own media type, application/feed+json). RFC 8615 discourages registering generic words such as fyi as well-known names, so the path uses openfyi.

#### Names considered

| Candidate | Stands for | Collision | Verdict |
|---|---|---|---|
| FYI | For Your Integrations | The IETF's FYI series of informational RFCs, concluded in 2011 (RFC 6360). Hard to search on its own. | Chosen |
| NTA | Notices To Agents | Network Traffic Analysis, a common security product category. | Runner-up |
| HUP | Heads-Up Protocol | SIGHUP, the Unix hang-up signal. | No |
| VUN | Vendor Update Notice | None major; awkward to say. | No |
| VAN | Vendor Advisory Notice | Value-added network in EDI. | No |
| PSA | Provider Status and Advisories | Professional services automation. | No |
| VNF | Vendor Notice Format | Virtual network function in telecom. | No |

Governance: publish first and decide where it lives if it gets traction. ChangeSpec is credited as prior art.

### Relationship to existing work

| Existing work | What it is | FYI | Why |
|---|---|---|---|
| CSAF 2.1 | OASIS format for security advisories; v2.1 approved as a Committee Specification on Nov 19, 2026. | Refers | security notices link CSAF documents in advisory_refs. FYI does not duplicate product trees or remediation detail. |
| OSV | Open vulnerability format for open-source packages. | Refers | OSV ids go in advisory_refs. |
| VEX (CSAF VEX, OpenVEX, CycloneDX) | Statements of whether a product is affected by a vulnerability (not affected, affected, fixed, under investigation). | Differs, borrows | VEX flows vendor to customer about exposure. FYI acks flow the other way, but the idea of a small, fixed status vocabulary is the same. |
| Deprecation (RFC 9745) and Sunset (RFC 8594) headers | Response headers that tell API callers about deprecation and removal dates. | Maps | deprecation.effective_at matches the Deprecation date; removal.effective_at matches the Sunset date. Vendors keep sending the headers. |
| CloudEvents | CNCF event envelope; graduated in January 2024. | Dropped (earlier drafts reused it) | The doorbell carries only an id and a feed URL, so it needs no envelope. A closed two-field object is easier to validate and cannot grow into a second pipe. |
| AsyncAPI | Machine-readable description of message-driven APIs, including webhooks. | Reuses | Vendors describe their FYI webhook channel in AsyncAPI, as API Evangelist has done for Statuspage's webhooks. |
| Standard Webhooks | Conventions for signed webhooks: webhook-id, webhook-timestamp, webhook-signature; HMAC v1 or asymmetric v2a. | Reuses | Signing and replay rules for the doorbell. Asymmetric preferred. |
| MCP Events (SEP-3415) | Beta MCP extension: servers list event types with payload schemas; clients subscribe by poll, push or webhook; webhooks use Standard Webhooks signing; payloads are untrusted data. | Points to | Earlier drafts defined an fyi.notice event type. Now an MCP server only names the feed URL in its metadata, so an agent that connects to it learns where to subscribe. Its security model still matches FYI-RSP. |
| A2A | Agent-to-agent protocol; push notifications are per-task webhook configs. | Differs | A2A push is about tasks one agent asked another to do. FYI is broadcast from vendors to receivers who asked for nothing in particular. |
| releases.json | A well-known manifest declaring where a company publishes release information; authority scoped by where the file is hosted; generated by an agent skill. | Maps, borrows | Adopted: list the FYI Atom mapping as a feed locator in releases.json today (it works with the current v2 manifest), and propose a dedicated fyi locator key to its maintainers. Borrow its host-scoped authority rule and its 'let an agent write it' trick. |
| JSON Feed 1.1 | JSON successor to RSS and Atom, with underscore-prefixed extension keys. | Reuses | The FYI feed is a JSON Feed document; each notice rides in the item's _openfyi key. Any feed reader that supports JSON Feed can show it. |
| RSS and Atom | The XML feed formats most changelogs already publish. | Generated copies | fyi-to-rss makes a copy for people; fyi-from-feed reads one to draft notices. A copy is never the record. |
| Statuspage API and webhooks | De facto format for incidents, components and scheduled maintenance (statuses scheduled, in_progress, verifying, completed). | Maps | Generator source for incident and maintenance notices; statuses map to FYI status; components map to affects. |
| security.txt (RFC 9116) | A well-known file with security contacts. | Reuses for discovery | An optional extension field can point to the FYI feed. Also an adoption lesson. |
| iCalendar (RFC 5545) | Calendar data format; many status pages publish maintenance .ics feeds. | Reuses | Maintenance notices map to VEVENTs with the FYI id as UID. |
| ChangeSpec | Earlier signed change-event proposal with categories and severity. | Credits | Closest prior art. Little traction, so no coordination planned. |
| JEDEC J-STD-046 (PCN) and FAA NOTAMs | Electronics product-change notices to customers; aviation notices to pilots. | Analogy | Two industries that already standardized 'here is a change you need to know about' notices. |

### Registrations plan

FYI touches three IANA registries. The well-known URI registry is the one to be careful with: its expert told IETF 125 that he is seeing requests for attractive names from proposers with little community discussion and specs in personal GitHub repos, which consume names and lend them misleading legitimacy. So FYI registers after it has a stable spec at openfyi.org and real adopters, and uses precise names.

| Item | Registry and procedure | Plan |
|---|---|---|
| /.well-known/openfyi | Well-Known URIs (RFC 8615): Specification Required, expert review; requests filed as GitHub issues in protocol-registries/well-known-uris. RFC 8615 says names SHOULD be precise and discourages squatting on generic terms. | Use openfyi, not fyi. File at v1.0 with independent implementations. |
| Link relation openfyi | Link Relation Types (RFC 8288): Specification Required, experts via protocol-registries/link-relations. | Until registered, publishers send both openfyi and the extension relation https://openfyi.org/rel/feed, which RFC 8288 allows; receivers accept either. |
| _openfyi DNS label | Underscored and Globally Scoped DNS Node Names (RFC 8552): an entry for RR type TXT and the node name _openfyi, at the vendor's registrable domain. | Register with the spec at v1.0. The record format (v=openfyi1; feed; keys) is defined in the Delivery profile. |

Sequence: now, use these names marked provisional in the spec; at v1.0 with at least three independent implementations, file the well-known URI, media types and link relation together, pointing at openfyi.org; an Internet-Draft only if the IETF route is chosen later.

### Adoption plan

| Standard | How it spread | Lesson for FYI |
|---|---|---|
| RSS | Netscape published RSS 0.90 in March 1999 for its My Netscape portal; Atom became RFC 4287 in December 2005. | A big consumer creates demand; formal standardization can come years later. |
| OpenAPI | Swagger started in 2010 with tools (UI, codegen); the OpenAPI Initiative formed under the Linux Foundation in November 2015. | Tooling first, governance after traction. |
| CloudEvents | Accepted by CNCF in May 2018, graduated in January 2024. | A neutral home and platform adopters help, but it took six years. |
| security.txt | RFC 9116 in April 2022; CISA lists it among its Cybersecurity Performance Goals. A 2025 scan of about a million top domains found 1,773 valid files. | A cheap well-known file is not enough. Without receivers asking for it, vendors don't publish. |
| llms.txt | Proposed by Jeremy Howard in September 2024; spread fast after Mintlify added it to the docs sites it hosts; 2026 scans find it on about 8 to 11% of top domains, with no evidence assistants use it. | One platform can switch on thousands of publishers. But publishing without consumers stalls. |
| MCP | Launched by Anthropic in November 2024 with SDKs and reference servers; OpenAI adopted it in March 2025; donated to the Linux Foundation's Agentic AI Foundation in December 2025. | Reference implementations plus a real consumer, then rivals adopt, then a foundation. |

1. **Publish the spec.** The current draft in a public repository with an open license, JSON Schemas, test vectors, FYI-RSP and the implementation brief, rendered at openfyi.org.
2. **Ship the reference kit.** Generators from Linear, Jira, GitHub Releases, Statuspage and RSS or Atom changelogs, plus a manual CLI and form; a validator (CLI and web) with injection lint; a receiver SDK in TypeScript and Python with FYI-RSP defaults; an agent skill that writes an FYI feed for a vendor, as releases.json does.
3. **Seed with aggregators.** Run an aggregator that publishes labeled, signed FYI feeds for a handful of widely used vendors from their public changelogs and status pages, so receivers get value before any vendor adopts. Invite trusted aggregators to emit FYI from what they already normalize.
4. **Target platforms, not vendors one by one.** Status-page providers, changelog and release-note tools, the releases.sh registry, and issue trackers that send customer notices. Each can turn FYI on for many vendors at once, the Mintlify lesson.
5. **Then direct vendors where the pain is.** Model gateways and AI labs (high notice volume), telephony and payments (pricing and auth changes), hosting (maintenance).
6. **A first real consumer.** At least one agent-operated company runs the receiver SDK in production against real vendors, and publishes its own FYI feed for its customers, so the story is 'we use it both ways.' See Implementations.
7. **Tell the story.** A public write-up and demo built around one real vendor email that carries two changes, and a new model announced in a video.

### References

- [MCP Events extension specification (Beta)](https://github.com/modelcontextprotocol/ext-events/blob/main/specification/beta/events/events.mdx) (github.com)
- [MCP Events overview](https://modelcontextprotocol.io/extensions/events/overview) (modelcontextprotocol.io)
- [CSAF 2.1 approved as a Committee Specification](https://www.oasis-open.org/2026/11/19/csaf-v2-1-approved-as-committee-specification/) (oasis-open.org, Nov 19, 2026)
- [OpenVEX specification](https://github.com/openvex/spec/blob/main/OPENVEX-SPEC.md) (github.com)
- [RFC 9745: The Deprecation HTTP Response Header Field](https://www.rfc-editor.org/rfc/rfc9745) (rfc-editor.org)
- [RFC 8594: The Sunset HTTP Header Field](https://www.rfc-editor.org/rfc/rfc8594) (rfc-editor.org)
- [Standard Webhooks specification](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md) (github.com)
- [CNCF announces the graduation of CloudEvents](https://www.cncf.io/announcements/2024/01/25/cloud-native-computing-foundation-announces-the-graduation-of-cloudevents/) (cncf.io, Jan 25, 2024)
- [AsyncAPI specification 3.1.0](https://www.asyncapi.com/docs/reference/specification/v3.1.0) (asyncapi.com)
- [A2A protocol specification](https://a2a-protocol.org/latest/specification/) (a2a-protocol.org)
- [releases.json: listing your product](https://releases.sh/docs/listing) (releases.sh)
- [JSON Feed version 1.1](https://www.jsonfeed.org/version/1.1/) (jsonfeed.org)
- [Statuspage incidents API](https://doers.statuspage.io/api/v1/incidents/) (statuspage.io)
- [RFC 9116: security.txt](https://www.rfc-editor.org/rfc/rfc9116.pdf) (rfc-editor.org)
- [security.txt: a simple file with big value](https://www.cisa.gov/news-events/news/securitytxt-simple-file-big-value) (cisa.gov)
- [Security.txt in the wild: 2025 edition](https://engineered.at/articles/security-txt-in-the-wild-2025-edition) (engineered.at)
- [Maintenance calendar and iCalendar feed (status page example)](https://library.solarius.me/status/maintenance-calendar/) (library.solarius.me)
- [Gmail markup: securing actions](https://developers.google.com/workspace/gmail/markup/actions/securing-actions) (developers.google.com)
- [Overview of bulk sender changes at Yahoo and Gmail](https://aws.amazon.com/blogs/messaging-and-targeting/an-overview-of-bulk-sender-changes-at-yahoo-gmail/) (aws.amazon.com)
- [AMP for Gmail](https://developers.google.com/workspace/gmail/ampemail) (developers.google.com)
- [Verified Mark Certificates and BIMI](https://bimigroup.org/verified-mark-certificates-vmc-and-bimi/) (bimigroup.org)
- [OWASP LLM01:2025 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) (genai.owasp.org)
- [The Dual LLM pattern](https://simonwillison.net/2023/apr/25/dual-llm-pattern/) (simonwillison.net, Apr 25, 2023)
- [Defeating Prompt Injections by Design (CaMeL)](https://arxiv.org/abs/2503.18813) (arxiv.org)
- [Design Patterns for Securing LLM Agents against Prompt Injections](https://arxiv.org/abs/2506.08837) (arxiv.org)
- [Microsoft lifecycle terms and definitions](https://learn.microsoft.com/en-us/lifecycle/definitions) (learn.microsoft.com)
- [Deprecated vs retired vs sunset: a glossary](https://www.sunsetlint.com/glossary) (sunsetlint.com)
- [Release notes vs changelog vs product updates](https://changelogpilot.com/blog/release-notes-vs-changelog) (changelogpilot.com)
- [What does 'sunsetting' mean? (r/OutOfTheLoop)](https://www.reddit.com/r/OutOfTheLoop/comments/2ll9dh/what_does_gradually_sunsetting_sha1_mean_what/) (reddit.com)
- [How are you tracking changes in 3rd party tools? (r/devops)](https://www.reddit.com/r/devops/comments/1i04tby/how_are_you_tracking_changes_in_3rd_party_tools/) (reddit.com)
- [Monitoring vendor incidents and releases (r/msp)](https://www.reddit.com/r/msp/comments/jnv0ld/how_to_monitor_incidents_new_features/) (reddit.com)
- [API Evangelist on deprecations with no sunset date](https://x.com/apievangelist/status/2124186555094863924) (x.com, Nov 21, 2026)
- [JEDEC J-STD-046 customer notification standard](https://www.jedec.org/standards-documents/docs/j-std-046) (jedec.org)
- [What is a NOTAM?](https://www.faa.gov/about/initiatives/notam/what_is_a_notam) (faa.gov)
- [RFC 6360: Conclusion of FYI RFC sub-series](https://www.rfc-editor.org/info/rfc6360/) (rfc-editor.org)
- [RSS history](https://www.rssboard.org/rss-history) (rssboard.org)
- [OpenAPI Initiative announcement](https://openapis.org/announcement/2015/11/05/new-collaborative-project-to-extend-swagger-specification-for-building-connected-applications-and-services/) (openapis.org, Nov 5, 2015)
- [/llms.txt proposal](https://www.answer.ai/posts/2024-09-03-llmstxt) (answer.ai, Sep 3, 2024)
- [llms.txt adoption studies and Nov 2026 re-scan](https://aivisibilitynerd.com/guides/llms-txt-adoption-studies/) (aivisibilitynerd.com)
- [How Mintlify popularized llms.txt](https://medium.com/data-science/llms-txt-414d5121bcb3) (medium.com)
- [OpenAI adopts Anthropic's MCP standard](https://techcrunch.com/2025/03/26/openai-adopts-rival-anthropics-standard-for-connecting-ai-models-to-data/) (techcrunch.com, Mar 26, 2025)
- [MCP joins the Agentic AI Foundation](https://blog.modelcontextprotocol.io/posts/2025-12-09-mcp-joins-agentic-ai-foundation/) (modelcontextprotocol.io, Dec 9, 2025)
- [ChangeSpec (prior art)](https://github.com/changespec/spec) (github.com)
- [treg: tool aggregator for agents](https://treg.to/) (treg.to)
- [AWS Health: planned lifecycle events](https://docs.aws.amazon.com/health/latest/ug/aws-health-planned-lifecycle-events.html) (docs.aws.amazon.com)
- [AWS Health API: EventType](https://docs.aws.amazon.com/health/latest/APIReference/API_EventType.html) (docs.aws.amazon.com)
- [Google Cloud Personalized Service Health: events](https://docs.cloud.google.com/service-health/docs/reference/rest/v1/projects.locations.events) (docs.cloud.google.com)
- [Stripe Workbench: view API versions used by requests](https://docs.stripe.com/workbench/guides) (docs.stripe.com)
- [Xibo Cloud TLS 1.0/1.1 deprecation](https://xibosignage.com/blog/xibo-cloud-tls-1-0-1-1-deprecation) (xibosignage.com)
- [Google SRE book: Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/) (sre.google)
- [FDX recognized by CFPB as a standard-setting body](https://financialdataexchange.org/fdx-feed/fdx-recognized-by-cfpb-as-a-standard-setting-body-a-step-forward-for-open-banking/) (financialdataexchange.org)
- [Plaid Link OAuth guide](https://plaid.com/docs/link/oauth/) (plaid.com)
- [Plaid Permissions Manager API](https://plaid.com/core-exchange/docs/consent-management/permissions-manager/) (plaid.com)
- [RFC 9396: OAuth 2.0 Rich Authorization Requests](https://www.rfc-editor.org/info/rfc9396/) (rfc-editor.org)
- [RFC 8693: OAuth 2.0 Token Exchange](https://www.rfc-editor.org/info/rfc8693/) (rfc-editor.org)
- [RFC 8615: Well-Known URIs](https://www.rfc-editor.org/info/rfc8615/) (rfc-editor.org)
- [Well-known URI registration requests](https://github.com/protocol-registries/well-known-uris) (github.com)
- [Well-Known URIs Registration Policy Redux (IETF 125)](https://datatracker.ietf.org/meeting/125/materials/slides-125-dispatch-well-known-uris-registration-policy-redux-00) (datatracker.ietf.org)
- [RFC 6838: Media type registration](https://www.rfc-editor.org/info/rfc6838/) (rfc-editor.org)
- [Link relation registration requests](https://github.com/protocol-registries/link-relations) (github.com)
- [IANA Message Headers registry](https://www.iana.org/assignments/message-headers) (iana.org)
- [RFC 8552: Underscored DNS node names](https://www.rfc-editor.org/info/rfc8552/) (rfc-editor.org)
- [Signed and encrypted JWT: signing and encryption order](https://connect2id.com/products/nimbus-jose-jwt/examples/signed-and-encrypted-jwt) (connect2id.com)
