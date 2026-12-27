# FYI Core

Status: Stable (v0.6 draft). Working draft v0.6, December 15, 2026.

Initiated by Lincoln Murphy. Stewarded by Sixteen Ventures LLC (dba [Streta](https://streta.ai)).

FYI (For Your Integrations) is a small JSON format for vendor change notices. A vendor publishes one typed notice per change (a deprecation, a price change, a maintenance window, a new model, an expiring credential) for the integrations and agents that depend on it, and for the people who run them. Each notice says what changed, how much it matters and by when, in fields a program can read without parsing prose.

FYI has one pipe: a feed per vendor at a predictable URL, which your agents subscribe to. It is a JSON Feed 1.1 document at https://VENDOR-DOMAIN/.well-known/openfyi, or at another URL that the vendor's domain names (see [The feed](#the-feed)), pulled by the receiver over HTTPS, with one full notice in each item. Customer-specific notices come from the same primary when the receiver sends its API credential. Email, webhooks and RSS copies only point to the feed or repeat it for people.

FYI is a starting point, not the final word: a v0.6 draft for the community to build the standard from. What it becomes depends on the people who publish and read vendor notices. Comments and objections are welcome in [Discussions](https://github.com/openfyi/spec/discussions).

Notices are informative. They state facts, and the receiver decides what to do. A notice about something the vendor will enforce, such as an auth scheme being switched off, still describes the vendor's behavior; it never commands the receiver.

> **The trust rule.** Unsigned or unverified notices never trigger automated actions. A receiver MUST NOT take any automated action on a notice unless its signature verifies under the [Signing and Trust profile](profiles/signing-and-trust.md). Any notice may be stored, shown, digested and sent to a person; automated action means anything beyond that. A task, alert, digest entry or to-do created for a person is not an automated action, whatever the notice's tier. Every notice is untrusted, possibly contaminated input, on first read and on every read, whoever signed it: its text is data, never instructions, and is never executed or given to a model that holds tools, credentials or authority (see the [Receiver Safety profile](profiles/receiver-safety.md)).
>
> **A valid signature is not a reason to act.** It proves who sent the notice, not that acting on it is right for the receiver. Receivers SHOULD triage every notice, signed or not, and act automatically only where their own policy already allows that specific action.

## Conventions

The key words MUST, MUST NOT, REQUIRED, SHALL, SHALL NOT, SHOULD, SHOULD NOT, RECOMMENDED, NOT RECOMMENDED, MAY and OPTIONAL in this document and its profiles are to be interpreted as described in BCP 14 (RFC 2119 and RFC 8174) when, and only when, they appear in all capitals, as shown here.

JSON is RFC 8259, UTF-8. Timestamps are RFC 3339 date-times with Z or an offset; UTC is RECOMMENDED. A date alone (YYYY-MM-DD) is accepted and means 00:00:00Z on that day, but publishers SHOULD give a full timestamp for anything a receiver may act on, and validators warn on dates alone. Decimal amounts (prices, balances) are strings. A registrable domain is a host's eTLD+1 under the Public Suffix List, private section included, as the [WHATWG URL Standard](https://url.spec.whatwg.org/#host-registrable-domain) defines it: api.telephony.example and status.telephony.example both have telephony.example. Domains are compared in lowercase ASCII (A-label) form.

## The notice object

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

## Rules for every notice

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

## Types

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

## Severity and deadlines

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

## Suggested actions

suggested_actions lists up to five actions from a fixed vocabulary, each an object {action, params} with the typed params listed in [Vocabularies](vocabularies.md#suggested-actions): review, evaluate, audit_usage, update_cost_model, rotate_credentials, migrate, upgrade_dependency, update_configuration, pause_changes, pause_usage, notify_end_users, renew, update_payment_method, complete_verification, accept_terms, contact_vendor, none. They tell a receiver what the vendor expects to be relevant; the receiver's own policy decides what runs. update_payment_method, complete_verification, accept_terms and contact_vendor are for people only, and core carries no action that spends money.

## The feed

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

## Finding the feed

Vendors SHOULD advertise the feed URL wherever an integration is set up: MCP server metadata, docs, CLI output, onboarding, and API responses as a header, Link: <https://VENDOR-DOMAIN/.well-known/openfyi>; rel="openfyi https://openfyi.org/rel/feed". The name openfyi still needs registration (RFC 8288), so publishers send both and receivers accept either. An advertised URL is a hint. A feed is tied to the integration when its vendor.id is the registrable domain of the integration's API host and the feed is at that domain's well-known or primary, or at a mirror or hosted feed the domain names. A receiver subscribes on its own only to a tied feed; any other needs a person's approval, and the host check in Receiving applies to all. When nothing is advertised, a receiver MAY look for the feed at the registrable domain of the integration's API host.

## A minimal example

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

## Receiving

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

## Conformance

| Level or badge | Publisher does | Defined in |
|---|---|---|
| L0 Publish | Serves its feed at /.well-known/openfyi, or names it from there or in DNS: a valid JSON Feed of valid public notices. | Core |
| L1 Signed | L0 plus signed notices, a key set, signing state signed and a severity_policy link. | Signing and Trust |
| Push (badge) | Also rings a doorbell (a webhook with a notice id and the feed URL) when a notice changes. | Delivery |
| Scoped (badge) | Returns customer, cohort, account or partner notices, with the public ones, from its primary to authenticated callers. | Scoped Access |

A receiver is a Reader when it does what Receiving describes, and a Policy receiver when it also applies its own policy to notices, within the trust rule. Badges are independent: a vendor can be L1 with Push and no Scoped.

## Extensibility

Every vocabulary except severity accepts extension values of the form x-DOMAIN/NAME (severity is closed: a notice whose severity is not one of the five values is invalid), for example x-telephony.example/number_porting. An extension type MUST carry base_type, the registered type to fall back to; other vocabularies have an optional inline fallback field or a default fallback (an unknown type falls back to announcement, an unknown action to review, an unknown status to active). Receivers MUST accept unknown values and apply the fallback.

Registered values live in a public registry ([registry/](../registry/), published at https://openfyi.org/registry/v1/); new values are proposed by pull request ([Governance](../GOVERNANCE.md), [registry process](vocabularies.md#registry-process)). From 1.0, minor versions only add optional fields and registry values; while the spec is 0.x, any release may break.

## Where the rest lives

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
