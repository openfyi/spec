# FYI (For Your Integrations): open standard for vendor notices, v0.5 draft

*Working draft v0.5, December 14, 2026*

Working draft v0.5, December 14, 2026. Vendors publish structured, signed notices (security, maintenance, pricing, auth, releases and more) at every access level from public to one customer; receivers' agents decide what to do. Informative by default, with an optional acknowledgement loop for the rare change a vendor will enforce.

**What changed from v0.4.** v0.5 applies the operator review from the first implementation, which tested v0.4 against 22 real vendor events, plus 25 inconsistencies logged while building the reference repository. The schema now matches the extension rules (every extensible vocabulary accepts x- values), types its dates and expresses its conditional MUSTs; status and every field the spec uses are defined on this page; signing input, digests and relay embedding (the upstream field) are exact; and the feed document has a schema. Prepaid balances get a clean shape: low, exhausted and recovered are revisions of one usage_threshold notice, with auto-reload results, plus suspended and new reason codes on account_status. New vocabulary: audit_usage and pause_usage actions, rate_limited, setting, config_format and limit subjects, breaking-change surfaces, a registered limit list, audio and data-handling fields on releases, new resource kinds and creation-date segments, a superseded ack status and two new proof signals. The ack request on a notice is now ack_request. Also new: a Scope and coverage section, recommended timing by kind of notice, an implementation brief for coding agents, and examples for a public auth change, balance exhaustion and a relay. Spending actions stay out of core; add_funds is listed as an open question.

## About this spec

Initiated by Lincoln Murphy. Stewarded by Sixteen Ventures LLC (dba [Streta](https://streta.ai)). The steward holds openfyi.org. The intent is to move to neutral governance if adoption grows. Until then the steward approves registry changes under the process below. Contributions and independent implementations are welcome; the spec stands on its own, and no implementation, including the steward's, is privileged.

## Contents

- [About this spec](#about-this-spec)
- [Name](#name)
  - [Names considered](#names-considered)
- [Problem](#problem)
- [Design principles](#design-principles)
- [Scope and coverage](#scope-and-coverage)
- [Glossary of canonical terms](#glossary-of-canonical-terms)
  - [Documents and channels](#documents-and-channels)
  - [Kinds of change (the type field)](#kinds-of-change-the-type-field)
  - [Time and obligation](#time-and-obligation)
- [From source systems to the feed](#from-source-systems-to-the-feed)
- [The notice object](#the-notice-object)
  - [Status and lifecycle](#status-and-lifecycle)
  - [Suggested action vocabulary](#suggested-action-vocabulary)
- [Types](#types)
  - [Prepaid balances, exhaustion and auto-reload](#prepaid-balances-exhaustion-and-auto-reload)
- [Vocabularies, extensions and versioning](#vocabularies-extensions-and-versioning)
- [Registry and review process](#registry-and-review-process)
- [Severity, deadlines and requirements](#severity-deadlines-and-requirements)
  - [Recommended timing by kind of notice](#recommended-timing-by-kind-of-notice)
  - [Severity discipline (vendor guidance)](#severity-discipline-vendor-guidance)
  - [Receiver weighting (non-normative)](#receiver-weighting-non-normative)
- [Enforcement: worked scenarios](#enforcement-worked-scenarios)
  - [1. Planned auth scheme retirement](#1-planned-auth-scheme-retirement)
  - [2. Leaked key or active exploitation](#2-leaked-key-or-active-exploitation)
  - [3. Expiring credential, certificate or card](#3-expiring-credential-certificate-or-card)
  - [4. Prepaid credits running low](#4-prepaid-credits-running-low)
  - [5. A price applies unless you act](#5-a-price-applies-unless-you-act)
- [Audience and access scoping](#audience-and-access-scoping)
  - [Scope levels](#scope-levels)
  - [Other dimensions](#other-dimensions)
  - [Endpoints and authentication](#endpoints-and-authentication)
  - [Privacy, binding and encryption](#privacy-binding-and-encryption)
  - [Customer and cohort identifiers](#customer-and-cohort-identifiers)
  - [How scoped and public notices relate](#how-scoped-and-public-notices-relate)
  - [Origin kinds and relay](#origin-kinds-and-relay)
  - [Delegated access for aggregators](#delegated-access-for-aggregators)
  - [Burden on vendors](#burden-on-vendors)
- [Acknowledgement and proof of fix](#acknowledgement-and-proof-of-fix)
  - [Statuses](#statuses)
  - [Proof methods](#proof-methods)
  - [Misdirected notices](#misdirected-notices)
  - [Observed signals: what vendors already watch](#observed-signals-what-vendors-already-watch)
  - [Ack message](#ack-message)
- [Discovery and delivery](#discovery-and-delivery)
- [Email](#email)
  - [Integrity over email: attack model and design](#integrity-over-email-attack-model-and-design)
- [Integrity](#integrity)
- [Trust model and warnings](#trust-model-and-warnings)
  - [Signed-once, always-signed](#signed-once-always-signed)
- [Vendor directory (optional)](#vendor-directory-optional)
- [Prompt injection: spec defenses and receiver profile](#prompt-injection-spec-defenses-and-receiver-profile)
  - [Format-level defenses (publishers MUST)](#format-level-defenses-publishers-must)
  - [Receiver Safety Profile (FYI-RSP): non-normative, versioned separately](#receiver-safety-profile-fyi-rsp-non-normative-versioned-separately)
  - [How agent_brief opt-in works](#how-agent_brief-opt-in-works)
  - [Reference SDK: making the safe path the easy path](#reference-sdk-making-the-safe-path-the-easy-path)
- [Receiver side: example policies](#receiver-side-example-policies)
- [Full examples](#full-examples)
  - [Example 1: pricing change for a cohort](#example-1-pricing-change-for-a-cohort)
  - [Example 2: public auth change](#example-2-public-auth-change)
  - [Example 3: account-scoped auth change with required ack](#example-3-account-scoped-auth-change-with-required-ack)
  - [Example 4: model release from an aggregator](#example-4-model-release-from-an-aggregator)
  - [Example 5: maintenance with optional stand-down ack](#example-5-maintenance-with-optional-stand-down-ack)
  - [Example 6: prepaid balance exhausted, auto-reload failed](#example-6-prepaid-balance-exhausted-auto-reload-failed)
  - [Example 7: relayed maintenance with the upstream notice embedded](#example-7-relayed-maintenance-with-the-upstream-notice-embedded)
- [Conformance and JSON Schema](#conformance-and-json-schema)
- [Implementation brief for coding agents](#implementation-brief-for-coding-agents)
- [Relationship to existing work](#relationship-to-existing-work)
- [FYI Commerce extension (future, out of core)](#fyi-commerce-extension-future-out-of-core)
- [Registrations plan](#registrations-plan)
- [Adoption plan](#adoption-plan)
- [Implementations](#implementations)
- [Open questions](#open-questions)
  - [Resolved in v0.5](#resolved-in-v05)
  - [Resolved in v0.4](#resolved-in-v04)
  - [Still open](#still-open)
  - [Resolved in v0.3](#resolved-in-v03)
  - [Resolved in v0.2](#resolved-in-v02)
- [References](#references)

## Name

Decided: FYI, for For Your Integrations. Everyone already reads FYI as information the reader decides what to do with, which is the core of the standard. Home: openfyi.org.

openfyi.org was registered on December 14, 2026 and is held by the steward, Sixteen Ventures LLC.

Names on the wire follow the registrations plan: well-known path /.well-known/openfyi, media type application/vnd.openfyi.notice+json, DNS label _openfyi, email header FYI-Notice, and link relation openfyi. RFC 8615 discourages registering generic words such as fyi as well-known names, so the path uses openfyi.

### Names considered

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

## Problem

A company depends on dozens of vendors, and each tells its customers about changes through a different channel: email, a status page, a prose changelog, a blog post, a video, a post on X. Some notices are urgent, some are scheduled, some are money, and some are just good news. When the operator is a team of agents, as in an agent-operated SaaS company, a person becomes the manual router between vendor and agent. Consider one telephony email that carries a rate change and an authentication change, and a new model that is announced in a video. None of it is readable by an agent.

Engineers describe the same gap. API Evangelist ran a deprecation check on a well-known API and found 16 deprecated operations, none announcing a sunset date: the warning is in prose for people, not in the contract where CI or an agent can act on it. On r/devops and r/msp, people ask how others keep track of SaaS and vendor changes, because there is no standard way. Paid tools now fill the gap by scraping, which proves demand but leaves every receiver trusting a third party's reading of the vendor's prose.

The operator review from the first implementation found the same pattern inside one agent-operated company. Of 22 vendor events between October and December 2026, almost every one was found by something breaking: a refused API call, a failed deploy, a bill, or a person relaying an email. Typical cases: a prepaid balance drained for nearly two weeks after a single low-balance email and then surfaced as unexplained errors; an empty voice API balance looked like an outage while the public status page stayed green; a hosting platform stopped accepting a configuration file format and answered with a bare 400; an error message changed wording and sent an alarm toward the API key instead of the balance; a data-logging default changed for newly created projects; credential expiry dates were ones the operator had typed in, never the vendor's own. The vendor knew every one of these facts. v0.4 could have carried 17 of the 22, 3 only with changes made in v0.5, and 2 are out of scope (see Scope and coverage).

## Design principles

1. Informative by default. A notice states facts: what changed, what it affects, when, and how much it matters. The only time a notice carries a requirement is when it reports something the vendor itself will enforce, and even then it is a statement about the vendor's behavior, not a command to the receiver.
2. Vendor-published, aggregator-friendly. The vendor's own signed feed is authoritative. Aggregators that receivers already trust are first-class publishers, labeled as such and signed with their own key.
3. One standard for every audience. The same object serves public notices and notices for all customers, a cohort, one account or one API key. Scope is a field, and access control is the vendor's existing auth.
4. Structure carries the meaning; text is for people. Everything a receiver needs to decide is an enum, number, date or id. Free text is short, plain and never needed to act.
5. Build for careless receivers. Many receivers will pipe notices straight into an agent with tools. The format limits what such a receiver can be tricked into doing.
6. Easy for coding agents to implement. A JSON Schema, complete examples, conformance levels and test vectors, so that 'build me an FYI pipeline from our Jira' is a one-prompt task.
7. Action-complete payloads. A notice carries everything a receiver needs to decide and act (ids, dates, values, the affected resources), even though receivers should not act automatically. Links are for extra context for a person or an agent, never for facts needed to act.
8. Every vocabulary will change. Types, actions, consequences, scopes and the rest each have a registry, an extension syntax and a fallback, so new values never break old receivers.
9. English by default. It is machine to machine, and receivers can translate. Localized title and summary fields are optional.
10. Reuse, don't reinvent. Security details stay in CSAF and OSV, deprecation dates in HTTP headers, maintenance windows in iCalendar, transport in CloudEvents, Standard Webhooks, MCP Events and email.

## Scope and coverage

FYI carries changes and state transitions that a vendor knows about and a receiver cannot easily see. Some things that look like notices are not:

| Not an FYI notice | Why | Where it belongs |
|---|---|---|
| Live readings: the current balance, usage so far this month, requests left this minute | A notice is an event, not a meter. Polling a feed for a number that changes every second is the wrong tool. | The vendor's usage API. Feeds and notices MAY link it with rel usage. Crossing a threshold is a usage_threshold notice. |
| Known, documented, unchanged platform behavior, such as a scheduler that may start jobs late | Nothing changed. Receivers learn it from documentation once. | Docs. A change to that behavior is a breaking_change or limit_change. |
| A limit that did not change but was reached | Hitting a documented limit is reported by the API error at the time. | The API response. Running out of a prepaid balance is the exception: it is account state the receiver cannot see coming, so it is a usage_threshold notice. |
| Internal notices for the vendor's own staff | Different audience and trust model. | The vendor's internal tools. Internal notices MUST NOT appear in an external feed. |
| Marketing | Severity and structure are for decisions. | release or announcement at info or low, or not at all. |

Account state belongs in account notices. A public status page reports public health; it stays green when one account's balance is empty or one custom domain's certificate failed to re-issue. Those are account-scoped notices (usage_threshold, account_status, or an account-scoped incident), not public incidents.

## Glossary of canonical terms

Vendors use these words loosely and interchangeably. Microsoft's lifecycle glossary, SunsetLint's glossary of provider wording, changelog-tool guides and threads on Reddit and X all show the same terms meaning different things at different companies, and 'sunsetting' itself started out meaning a gradual phase-out. FYI fixes one meaning per term. A vendor keeps its own words in title and summary; the type field carries the canonical meaning.

### Documents and channels

| FYI term | Meaning in FYI | Also called |
|---|---|---|
| notice | One FYI object about one change. The unit of the standard. | alert, update, notification, heads-up, advisory (loosely) |
| feed | The ordered list of notices a publisher serves for a scope. | changelog feed, RSS, status feed, notices page |
| changelog | A vendor's running, dated list of changes. A source FYI is generated from, not a type. | what's new, product updates, updates page |
| release notes | The document describing one version. Also a source, not a type. | version notes, patch notes |
| advisory | A security document, usually CSAF or OSV. Referenced by a security notice. | security bulletin, security notice, CVE notice |
| publisher | Whoever signs and serves a feed: the vendor or an aggregator. | provider, sender |
| receiver | Whoever reads a feed and applies its own policy. Usually a customer's agents. | consumer, subscriber, customer, client |

### Kinds of change (the type field)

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

Subject kinds: model, api, api_version, endpoint, sdk, feature, setting (a default or configuration value, new in v0.5), config_format (a configuration file or manifest format, new in v0.5), product, plan, region, credential, certificate, token, payment_method, balance, quota (an included allowance, such as minutes per month), limit (a rate, concurrency or size cap, new in v0.5), trial, subscription, contract, phone_number, domain, document, other. Type says what kind of change; subject.kind says what thing changed. Extension types use x-DOMAIN/NAME with a base_type; other extension values follow Vocabularies, extensions and versioning.

### Time and obligation

| FYI term | Meaning in FYI | Also called |
|---|---|---|
| effective_at | When the change itself happens. | effective date, go-live, enforcement date, sunset date |
| event_window | The span of time something is happening, for maintenance and incidents. | maintenance window, outage window, downtime window |
| action_window | When the receiver should (soft) or must (hard) act. Separate from effective_at. | deadline, migrate-by date, notice period, grace period |
| severity | How much it matters to a typical affected receiver who does nothing. | priority, impact, criticality |
| requirement | Whether the vendor will enforce something, and what happens if not. | mandatory, action required, compliance requirement |
| ack_request | The field on a notice asking for an ack: mode, endpoint, due date, statuses and proof methods. | acknowledgement required, please confirm |
| ack | The message from receiver to vendor reporting what it did. Optional unless ack_request.mode is required. | acknowledgement, receipt, confirmation, attestation |

## From source systems to the feed

One notice per change. Vendors' multi-change emails are already assembled from somewhere: Jira or Linear issues, GitHub releases, a status page, the billing system, the security team's advisories. FYI sits where those sources meet. Automated sources emit notices through a publisher; manual items get pasted into the same publisher by a person or an extraction step. The email, the webhook and the feed are all outputs of that one step.

Flow (diagram on the Page):

- **Jira / Linear**: issues tagged customer-facing
- **GitHub releases**: versions, SDKs
- **Status page**: incidents, maintenance
- **Billing / legal**: pricing, terms
- **Manual entry**: pasted or extracted
- **FYI publisher**: one notice per change; type, severity, scope
- **Signer**: Ed25519, vendor key
- **Feeds**: public and scoped
- **Push**: webhooks, MCP Events
- **Email**: header and attached JSON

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

## The notice object

Every field a notice can carry is listed here and in the JSON Schema in the conformance section. Unknown top-level fields are allowed (they are inside the signature) and receivers ignore them.

| Field | Req | Meaning |
|---|---|---|
| fyi | MUST | Spec version, "0.5". |
| id, revision | MUST | id is stable within vendor.id and never reused. revision is an integer that starts at 1 and increases with every change. Ack messages and misdirected reports refer to the same value as notice_id, because there it names another object. |
| vendor | MUST | The publisher: id is the domain whose keys signed this notice and whose feed served it. For a vendor's own notice it is the vendor. For an aggregator it is the aggregator, with the original vendor in origin.on_behalf_of; for a relay it is the relayer, with the upstream vendor in origin.relayed_from.vendor. Receivers fetch keys from vendor.id and route by on_behalf_of or relayed_from.vendor when present. |
| origin | MUST | kind: vendor, aggregator, relay or consumer_extracted. Aggregators MUST add publisher and on_behalf_of and MAY add derived_from. Relays MUST add subtype and relayed_from. See Origin kinds. |
| type, base_type | MUST, MUST for x- types | Canonical type from the glossary. An extension type carries base_type. |
| subject | SHOULD | subject.kind and subject.id name the thing that changed. |
| severity | MUST | info, low, medium, high, critical. Impact on a receiver inside scope. |
| status | MUST | planned, active, resolved, completed or cancelled. See Status and lifecycle. |
| scope | MUST | Who the notice is for and who may read it. See audience and access scoping. |
| title, summary | MUST | Plain text, 120 and 1000 characters at most. Third person, declarative, no markup, no URLs, no angle brackets. |
| lang | SHOULD | BCP 47 language tag of title and summary. Default en. |
| localized | MAY | Map from BCP 47 tag to {title, summary}, with the same text rules. Receivers decide on structured fields, never on translations. |
| affects | SHOULD where relevant | What is affected, independent of who: a list of {product, api, components, regions, plans, versions}. Scope says who; affects says what. |
| effective_at, event_window, action_window | SHOULD where relevant | When it happens, how long it lasts ({start, end}), and when to act ({opens_at, closes_at, kind hard or soft}). event_window is MUST for maintenance. All times are RFC 3339 in UTC. |
| requirement | SHOULD | level none, recommended or required; for required, consequence and consequence_at are MUST. An x- consequence carries consequence_base. |
| milestones | MAY | Planned points at which the vendor revises the notice: a list of {id, at or offset or value, severity, reached}. Declared on the first revision; later revisions set reached and raise severity. Used for expiration reminders and usage thresholds. |
| suggested_actions | MAY | Up to 5 actions from a fixed vocabulary with typed params. The safe thing for a naive receiver to act on. |
| suggested_consideration | MAY | Plain text, 280 characters at most. A hint for people. |
| ack_request | MAY | mode none (default), optional or required, with endpoint (MUST unless mode is none), due_by, statuses and proof. Renamed from ack in v0.5 so ack means only the receiver's message. |
| agent_brief | MAY | Signed, opt-in text written for a receiver's agent, tied to one suggested action by action_index. Off unless the receiver allows that vendor. See prompt injection. |
| related | MAY | List of {rel, id, vendor}. rel same_source (from the same email or change), refines (a scoped notice for a public one), follows (the next step in a sequence), caused_by, see_also. vendor defaults to vendor.id. |
| supersedes | MAY | Ids of earlier notices from the same vendor that this one replaces. Receivers close work opened for them and may ack them superseded. |
| source | MAY | {system, ref}: which internal system produced it (jira, linear, github, statuspage, billing, manual, other) and its own reference. |
| links | MAY | List of {rel, href, title}, https only. Registered rels: docs, migration, pricing, billing, usage, status, calendar, changelog, advisory, terms, export, see_also. Links add context; facts needed to act are in fields. |
| published_at, updated_at | MUST | published_at is when revision 1 was first published and never changes; updated_at is when this revision was published. |
| expires_at | SHOULD for terminal statuses | After this time the notice is history: receivers stop surfacing it and may drop it. Not the same as payload.expires_at on an expiration notice, which is when the held item expires. |
| payload | SHOULD | Type-specific facts. Recommended members per type are in Types. |
| upstream | MUST for relays | The complete upstream notice, including its signature, embedded unchanged. See Integrity. |
| signature | MUST at L1+ | {alg EdDSA, kid, jws}: a detached JWS over the signing input defined in Integrity. |

### Status and lifecycle

status says where the change is in its life. It changes only by a new revision of the same notice; a receiver that already holds a higher revision ignores lower ones. resolved, completed and cancelled are terminal: a terminal notice SHOULD set expires_at, and a later change needs a new notice. A notice that was wrong is withdrawn with a retraction, not cancelled.

| Status | Meaning |
|---|---|
| planned | Announced; the change or event has not started (before effective_at or event_window.start). |
| active | In effect or happening now: an ongoing incident or maintenance, a deprecation past its date, a threshold currently crossed, an account state that holds, a release that is available. |
| resolved | An unplanned condition ended: an incident fixed, a balance back above its threshold, an account restored, an exposure closed. |
| completed | A planned change finished: maintenance over, a removal carried out, a migration window closed. |
| cancelled | A planned change will not happen. |

| Types | Usual flow |
|---|---|
| maintenance | planned, active during event_window, then completed or cancelled. |
| incident, security | active, then resolved. |
| deprecation, end_of_support, removal, breaking_change, auth_change, pricing_change, limit_change, terms_change | planned until effective_at, then active, then completed when nothing further will happen; cancelled if withdrawn. |
| expiration | planned until payload.expires_at, active once expired, resolved when renewed. |
| usage_threshold, account_status | active while the condition holds, resolved when it clears. |
| release, announcement, retraction | active, or planned for an announced future release. |

Statuspage mapping: scheduled to planned; in_progress and verifying to active; completed to completed; incident investigating, identified and monitoring to active; resolved to resolved. An extension status (x-DOMAIN/NAME) falls back to active.

### Suggested action vocabulary

| Action | Typical params | Notes |
|---|---|---|
| review | none | Have a person or agent read it. The default for anything unmatched. |
| evaluate | subject, compare_with (a list) | Test a new model, version or feature against one or more things in use. |
| audit_usage | subject, signal | Read only. Find where the receiver uses the subject (code, configuration, logs, calls), for example every call that sends a deprecated field. New in v0.5. Safe to automate. |
| update_cost_model | from_payload | Apply new prices from a pricing_change payload. |
| rotate_credentials | from, to | Create new credentials and move to them. |
| migrate | from, to | Move off something deprecated or removed to its replacement. |
| upgrade_dependency | package, min_version | Upgrade an SDK or library. |
| update_configuration | setting, value | Change a setting the vendor names. Values are typed, never free text. |
| pause_changes | components, from, to | Freeze deploys or changes during a window. from and to are RFC 3339 timestamps; expressions such as event_window.start are not allowed in a notice. |
| pause_usage | components, until | Stop starting new metered work on the named components, for example while a balance is exhausted. until is an optional timestamp. Separate from pause_changes, which is about deploys. New in v0.5. |
| notify_end_users | audience | Pass something on to the receiver's own customers. |
| renew | subject | Renew an expiring credential, certificate or contract. |
| update_payment_method | none | Human only. |
| complete_verification | requirement | Human only. Identity, business or registration checks. |
| accept_terms | document | Human only. Receivers MUST NOT automate it. |
| contact_vendor | channel | Human only. |
| none | none | Explicitly nothing to do. |

## Types

The type list is the glossary's kinds of change: security, incident, maintenance, deprecation, end_of_support, removal, breaking_change, auth_change, pricing_change, limit_change, terms_change, expiration, usage_threshold, account_status, release, announcement, retraction. Rules: one notice, one type. When a change is two things (a removal that is also a breaking change), publish the type that matters most to receivers and link a second notice. Receivers that do not recognize an extension type MUST route it as its base_type. Decimal amounts (prices, balances, thresholds) are strings, so signatures and comparisons never depend on floating point.

| Type | Payload members (recommended) |
|---|---|
| security | advisory_refs (CSAF document URLs, OSV ids, CVE ids), cvss, fixed_in, exploited |
| incident | impact, started_at, resolved_at, components, statuspage_status |
| maintenance | impact (none, degraded, downtime), expected_disruption_minutes, ics_uid |
| deprecation, end_of_support, removal | replacement, removal_at, behavior_after |
| breaking_change | surface, before, after, opt_in_until. surface is a registered vocabulary: request_parameter, response_field, error_response, status_code, default_value, webhook_payload, config_format, or x-. For default_value, before and after are the old and new default; for error_response and status_code, the old and new code or message, so receivers can update matchers that would otherwise misread the new error. |
| auth_change | change, old_scheme, new_scheme, credential_rotation_involved |
| pricing_change | direction, items [sku, unit, currency, old, new] |
| limit_change | items [limit, unit, window, old, new]. limit is registered: rpm, tpm, concurrency, minutes, storage, size, or x-. |
| terms_change | document, version, acceptance_required, data_handling when it changes |
| expiration | expires_at (the vendor's own authoritative date, so receivers stop typing their own), renewable, renew_link_rel. Reminders are milestones (for example offsets P30D, P7D, P1D), not a payload field. |
| usage_threshold | state (warning, exhausted, recovered), metric, unit, direction (below or above), threshold, current, projected_exhaustion_at, estimate (true or false), exhausted_at, error_signal {http_status, error_code}, auto_reload {enabled, threshold, amount, last_result (succeeded, failed, none), last_attempt_at, failure_reason}. Informative subscription arguments a receiver may set: metric, threshold, unit, direction and lead_time (an ISO 8601 duration before projected exhaustion), named to match the payload. They only change when a notice is sent; they never trigger an action. |
| account_status | status (payment_failed, verification_required, on_hold, suspension_pending, suspended, restored), reason_code (balance_exhausted, reload_failed, payment_declined, verification_overdue, policy_violation, other, or x-) |
| release | version, predecessor, modalities {input, output} with text, image, audio or video, realtime (true or false), context_window, pricing (input_per_mtok, output_per_mtok, per_audio_mtok, audio_input_per_minute, audio_output_per_minute), data_handling {training, retention_days, zero_retention_available}, availability |
| retraction | retracts, reason |

### Prepaid balances, exhaustion and auto-reload

The costliest failure in the operator review: balances that drained after a single warning, then looked like outages. One shape covers it, with no new type.

1. One notice per balance per account, with a stable id, revised as the balance falls. Declare milestones on the first revision (the vendor's thresholds, plus projected exhaustion within 48 hours at current burn) and publish a revision at each one, raising severity.
2. Exhaustion is a revision with payload.state exhausted, current at or below zero (or the vendor's hard floor), severity critical, status active, and requirement level required with consequence service_paused (or requests_rejected) and consequence_at equal to exhausted_at. Severity is critical for that account whatever any public notice said.
3. payload.error_signal states how the pause shows on the wire (for example HTTP 402 with an error code), so a receiver does not mistake an empty balance for an outage or a bad key.
4. Auto-reload: payload.auto_reload reports whether reload is on and the last result. A failed reload is published at once as a new revision with last_result failed and severity at least high (critical if the balance is exhausted). Reporting a reload is informative; starting or changing one is spending, which is out of core.
5. Recovery is a revision with state recovered, status resolved and severity info or low.
6. If the vendor suspends the account rather than pausing metered use, it also publishes account_status with status suspended and reason_code balance_exhausted or reload_failed, related rel caused_by the usage_threshold notice. Pausing usage alone is not a suspension.
7. Postpaid allowances use the same notice with direction above: milestones at 75, 90 and 100 percent of the included quota, and when overage starts, consequence overage_charged with amounts in the payload.
8. The live balance is not a notice. Vendors SHOULD offer a usage endpoint and link it with rel usage. Example 6 shows an exhausted balance with a failed reload.

## Vocabularies, extensions and versioning

Every list in FYI will grow: new kinds of change, new actions, new consequences, new scope dimensions. The rule for all of them is the same, so receivers never break when a vendor uses a value they have not seen.

| Vocabulary | Field | Values at v0.5 | Inline fallback field | Fallback when none is given |
|---|---|---|---|---|
| Types | type | The 17 types in the glossary | base_type (MUST for x- types) | announcement |
| Status | status | planned, active, resolved, completed, cancelled | none | active |
| Subject kinds | subject.kind | 25 kinds, listed in the glossary | subject.base | other |
| Suggested actions | suggested_actions[].action | 17 actions, listed in the action vocabulary | suggested_actions[].base | review |
| Consequences | requirement.consequence | none, requests_rejected, access_suspended, feature_unavailable, degraded_service, rate_limited, price_applies, data_deleted, service_paused, overage_charged, resource_released, other | requirement.consequence_base | other, which receivers treat as high risk |
| Origin kinds and relay subtypes | origin.kind, origin.subtype | vendor, aggregator, relay, consumer_extracted; reseller, managed_platform, marketplace, msp | origin.base | unverified for kinds; the relay rules for subtypes |
| Scope visibility | scope.visibility | public, customers, segment, account, partner | none | Treat as account: private to the receiver, never re-shared |
| Segment dimensions | scope.segments[].dimension | plan, region, data_residency, product, api_version, sdk_version, usage_tier, contract, feature_flag, created_after, created_before | none | Keep segment_id; ignore the criterion |
| Resource kinds | scope.resources[].kind | api_key, credential, project, environment, phone_number, deployment, model_endpoint, domain, certificate, oauth_client, repository | none | Keep the id; match nothing |
| Roles, id sources, relay targets | scope.roles, scope.id_source, scope.relay.to | technical, billing, security, legal, admin; crm, billing, identity, other; sub_accounts, end_users | none | Ignore the value; for relay.to, treat relay as not permitted |
| Ack statuses | ack status | 11 statuses, listed in Statuses | none | Vendor records it as acknowledged |
| Proof methods, observed signals | ack_request.proof.methods[] | observed, verification_call, config_attestation, signed_receipt; 10 signals | none | Unsupported; use another listed method |
| Breaking-change surfaces, limits, account reason codes | payload.surface, payload.items[].limit, payload.reason_code | Listed in Types | none | Read before and after, or the number, without the label |
| Link relations | links[].rel | 12 rels, listed in the notice object | none | see_also |
| Severity | severity | info, low, medium, high, critical | none | Closed list. No extensions, so it stays comparable. |

1. Registry. Each vocabulary is a file in the spec repository (registry/types.json, registry/actions.json and so on). Each entry has value, definition, status (provisional, active or deprecated), added_in, and fallback.
2. Extensions. Anyone can use a value of the form x-DOMAIN/NAME at once, in every vocabulary except severity. Where the table names an inline fallback field, the publisher SHOULD set it (base_type is MUST); elsewhere the table's fallback applies. The JSON Schema accepts any x- value wherever it accepts a registered one. Example: type x-telephony.example/number_porting with base_type account_status.
3. Receivers MUST accept unknown values and apply the fallback. They MUST NOT reject a notice because of an unknown value.
4. Promotion. Proposal (issue with a real example) to provisional (listed, usable without the x- prefix) to active (after two independent implementations and a spec release). Deprecated values stay in the registry so old notices still parse.
5. Versioning. The fyi field is MAJOR.MINOR. While the spec is 0.x, any release may break. From 1.0, minor releases only add optional fields and registry values; anything else needs a major release. Feeds advertise fyi_versions and registry_version (a date).
6. Until there is governance, the steward reviews proposals in public under the process in the next section, much like an expert-review IANA registry.

## Registry and review process

Decision: yes, the registry lives at openfyi.org, and it is built from a public GitHub repository, so the site is just a rendering of reviewed files. The point is to be light enough that nobody needs permission to experiment.

1. **Experiment freely.** Use x-DOMAIN/NAME values with a fallback at once. No review, no registration.
2. **Propose by pull request.** A PR to the repository adds an entry to registry/{vocabulary}.json (value, definition, fallback, status provisional, added_in) plus one realistic example notice and a short rationale. A PR template lists these.
3. **Short review window.** 14 days of public comment. A security-related addition can use a 72 hour fast path. Anyone can comment; the steward decides.
4. **Steward approves.** Until there is governance, the steward (see About this spec) merges or declines, and writes the reason on the PR. Declined proposals stay public so people can use an x- name instead.
5. **Published.** Merged entries appear at openfyi.org/registry as versioned JSON (for example /registry/v1/types.json, with a registry_version date and ETag), and in the spec repository.
6. **Promote or retire.** A provisional value becomes active after two independent implementations use it; a value that is replaced becomes deprecated and stays listed so old notices still parse.

1. The registry is documentation plus convenience, never a dependency: receivers MUST work offline, apply inline fallbacks, and MUST NOT fail a notice because the registry is unreachable.
2. Conflict of interest: the steward SHOULD state any interest in a proposal and SHOULD have a second reviewer when the proposal is from the steward's own organization.
3. When neutral governance exists, the same repository and process move with it.

## Severity, deadlines and requirements

Three separate questions, three separate fields. Severity is how much it matters if ignored. The action window is when to act, and it applies to minor items too: a low-severity SDK end_of_support can still have a date. Requirement is whether the vendor will enforce something. A critical security notice may have no requirement (the vendor cannot force a fix), and a medium auth_change may be required (old keys stop working).

| Severity | Vendor test | Examples |
|---|---|---|
| info | Nothing breaks, costs more, or needs doing if the receiver never reads it. | A release, a new region, company news. |
| low | A minor effect: cosmetic, rare code paths, or an optional improvement, with no date pressure. | A deprecated option few use; a small plan change. |
| medium | Some affected receivers will see degraded behavior, cost or work, with time to handle it in normal planning. | A maintenance window with brief degradation; an end_of_support months away. |
| high | Affected receivers who do nothing will lose function, access or money on a known date, or see significant impact now. | An auth scheme retired; a price increase; a removal; low prepaid balance. |
| critical | Serious harm now or within about a day: active exploitation, exposed credentials, data loss, a full outage, or a hard cutoff imminent. The test: would you wake the customer's on-call engineer? | A key leak; a major outage in progress; a cutoff tomorrow. |

Severity is impact on a receiver inside the notice's scope. An account notice can be higher than the public notice it refines: a balance that has run out is critical for that account even if a related public notice was medium.

| Field | Values | Rule |
|---|---|---|
| action_window.kind | hard, soft | hard means the vendor's stated consequence follows if the receiver has not acted by closes_at. soft means it is advice. |
| requirement.level | none, recommended, required | required MUST name a consequence and consequence_at. Vendors MUST NOT apply a consequence earlier than consequence_at, except for critical security notices that say so. |
| requirement.consequence | requests_rejected, access_suspended, service_paused, feature_unavailable, degraded_service, rate_limited (throttled rather than degraded), price_applies, overage_charged, resource_released, data_deleted, other, none | A registered vocabulary so receivers can rank risk without reading prose. |

Everything outside required notices stays a recommendation. Required notices are still information: they tell the receiver what the vendor will do. Whether to comply, and how, is the receiver's decision.

### Recommended timing by kind of notice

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

### Severity discipline (vendor guidance)

Severity is relative: it is the vendor's view of impact on an affected receiver, and the vendor cannot know how much that receiver depends on it. That is fine. What breaks the system is crying wolf: a vendor that marks routine notices high or critical teaches receivers to ignore it. Google's SRE guidance on paging asks whether an alert is urgent, actionable and imminently user-visible, and whether it could wait until morning; the same questions fit here. The spec can only recommend:

1. Rate severity for receivers inside the notice's scope, not for all customers. An account notice may be higher than the public notice it refines.
2. release and announcement notices SHOULD be info or low. Severity MUST NOT be used for marketing.
3. Reserve critical for page-worthy cases. One critical notice per event, updated by revisions, not a new notice per update. Lower the severity by revision once resolved.
4. Publish a severity_policy link in the feed (REQUIRED at L1) explaining how you rate. It can point to a page you host or to one hosted for you in the optional vendor directory. Review your own distribution: if most of your notices are high or critical, your scale has drifted.

### Receiver weighting (non-normative)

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

Receivers can also track each vendor's precision over time (how often its critical notices really mattered) and weight it accordingly.

## Enforcement: worked scenarios

The v0.2 question was whether FYI should require minimum notice before a vendor enforces a consequence, and whether to limit which consequences can be enforced. Five cases, each with options and a recommendation. AWS Health's planned lifecycle events are a useful benchmark: AWS designs them for at least 180 days' lead time for major changes and 90 days for minor ones, where possible.

### 1. Planned auth scheme retirement

The telephony provider retires account-wide secrets for scoped keys. Old keys will be rejected.

| Option | Trade-off |
|---|---|
| No minimum in the spec | Simple, but receivers can't count on anything. |
| One fixed minimum (e.g. 90 days) for every required notice | Predictable, but too long for small changes and too short for big ones. |
| Tiered SHOULD minimums by size of change | Matches practice such as AWS Health; vendors keep flexibility. |

Recommendation: tiered. Removals, breaking changes and auth changes on a major surface SHOULD give at least 180 days; minor ones at least 90. Required notices MUST state consequence and consequence_at. Contracts and law always win over the spec.

### 2. Leaked key or active exploitation

The vendor sees a customer's key in a public repository and revokes it within minutes.

| Option | Trade-off |
|---|---|
| Notice must come before enforcement | Unsafe: delay helps the attacker. |
| Notice at the same time as enforcement | Safe, and the receiver learns why access stopped. |
| No notice | Leaves receivers debugging an outage. |

Recommendation: a security exception. requirement.exception security lets consequence_at be immediate or already past. The notice MUST be published no later than enforcement, at critical severity, with rotate_credentials as the suggested action.

### 3. Expiring credential, certificate or card

An API token, a TLS client certificate or the card on file expires on a fixed date. The consequence follows from time, not a vendor decision.

| Option | Trade-off |
|---|---|
| One notice when the item is issued | Easy to forget by the time it matters. |
| One notice that is revised at milestones | Receivers deduplicate by id and see rising severity. |
| Nothing; receivers track expiry themselves | Many don't. |

Recommendation: an expiration notice with milestones, revised at about 30, 7 and 1 days before (severity medium, then high), with renew or update_payment_method as the suggested action and requests_rejected (or service_paused) at expires_at.

### 4. Prepaid credits running low

A model gateway or telephony account runs on prepaid credits. At zero, calls stop.

| Option | Trade-off |
|---|---|
| Notify at a fixed vendor threshold | Easy for vendors; may be too late for heavy users. |
| Notify with a projected exhaustion time | Lets receivers judge urgency; it is an estimate. |
| Let receivers set their own thresholds | Best fit, but needs subscription arguments. |

Recommendation: one usage_threshold notice per balance, revised at milestones as it falls, carrying metric, threshold, current value and projected_exhaustion_at with estimate true; exhaustion is a critical revision with service_paused already in effect, and a failed auto-reload is reported at once. Vendors keep their default thresholds. Receivers MAY ask for their own through webhook or MCP Events subscription arguments, using the informative names in Types. Buying credits or topping up is spending, which is outside the core spec; see Prepaid balances, exhaustion and auto-reload and the FYI Commerce extension stub.

### 5. A price applies unless you act

A free tier ends and usage moves to a paid plan, or overage charges begin.

| Option | Trade-off |
|---|---|
| Treat like any required notice | Consistent, but money changes deserve care. |
| Require longer notice for money | Protects receivers; vendors may already have contract terms. |
| Defer to the contract | Correct legally, but receivers can't see the contract. |

Recommendation: FYI never shortens contractual or legal notice. price_applies and overage_charged consequences SHOULD give at least one full billing cycle and MUST carry amounts in the payload. Do not cap the consequence list; keep it a registered vocabulary, and data_deleted SHOULD carry the longest notice plus an export link.

## Audience and access scoping

Introduced in v0.2. Real notices range from 'a model was launched' (anyone may read) to 'two keys on account acct_7Q2X9 still use the old secret' (one account, one set of keys). One standard covers them all with two ideas: a scope field on every notice, and one authenticated feed per vendor that returns exactly the notices the caller may see.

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

Out of scope: internal notices for the vendor's own staff. Nothing stops a vendor from using the format internally, but internal notices MUST NOT appear in any external feed.

### Endpoints and authentication

1. Public feed at /.well-known/openfyi, no authentication. It contains only public notices.
2. One scoped feed per vendor, named in the public feed's scoped_feed field. It returns every notice the caller may see: public, customers, matching segments, its account and resources, or its partner scope. One endpoint filtered by identity means receivers never need to know which cohorts exist, and cohort membership is never enumerated anywhere.
3. Authentication SHOULD reuse the vendor's existing API credentials, so adoption costs nothing new. Vendors SHOULD also offer OAuth 2.0 client credentials with a read-only fyi:read scope, plus fyi:ack for acknowledgements, so the agent that reads notices does not hold a credential that can do anything else. Vendors MAY require mutual TLS or certificate-bound tokens (RFC 8705) for high-assurance customers.
4. Pushed scoped notices go only to endpoints registered by that account (webhooks), to that account's contacts for the stated roles (email), or to an authenticated MCP Events subscription.
5. Aggregators may republish public notices freely. They may carry a scoped notice only when the receiver has delegated read access to them (for example through OAuth), and then only as a pass-through: the vendor's signed notice in upstream, unchanged, delivered to that receiver alone (see Origin kinds and relay).

### Privacy, binding and encryption

1. Account and resource ids in scope are opaque ids the vendor already uses with that customer, never names or emails.
2. Segment descriptions MUST NOT reveal sensitive facts about members. 'Accounts on API v1' is fine; 'accounts affected by the breach' belongs in account-level notices.
3. Audience binding: scope is inside the signed bytes. A receiver MUST check that an account-scoped notice names one of its own accounts, so a notice cannot be replayed to another customer or presented as public. A receiver with several accounts at one vendor (for example separate test and production accounts) keeps a configured list of its account ids per vendor, checks scope.account against that list, and routes the notice to that account's owner without applying it to the others.
4. Scoped notices travel over authenticated TLS. When one is carried somewhere less private (an email attachment, an aggregator's store), vendors MAY encrypt it as JWE to a key the receiver registered, signing first (decided in v0.3; see Email).
5. Notices MUST NOT contain secrets: no credentials, tokens, one-time links or personal data beyond opaque ids.

### Customer and cohort identifiers

Yes, the v0.2 question was about customer segments (cohorts). The rule is now simple and checkable:

1. A notice with visibility account MUST carry scope.account, the customer identifier. One with resources MUST give each resource's kind and id.
2. A notice with visibility segment MUST carry scope.segment_id, an identifier for the cohort (for example enterprise-2027 for Enterprise customers). It SHOULD also carry the criteria in scope.segments.
3. Identifiers are free-form strings. The spec RECOMMENDS that they come from the vendor's system of record (CRM, billing, identity) and says which in id_source. Beyond that, how vendors build them is out of scope.
4. Targeting is the vendor's responsibility. The spec cannot check that a notice went to the right customer, any more than an email provider is blamed for a message sent to the wrong client. What the spec adds: the identifier is inside the signature, receivers check that scope.account is their own, and a receiver that gets someone else's notice SHOULD discard it and report it as misdirected, without echoing its content (see Misdirected notices).
5. Segment descriptions SHOULD NOT reveal sensitive facts about members.

### How scoped and public notices relate

A scoped notice can refine a public one. The public notice says 'the account secret stops working on Jun 14'; the account notice says 'keys key_ab12 and key_cd34 on this account still use it' and links to the public one with related rel refines. Receivers merge them: the public notice gives context, the scoped one says it applies here. A vendor that never builds scoping still publishes the public notice, and receivers match it against their own inventory.

### Origin kinds and relay

Four origin kinds say who is publishing a notice and what relationship they have to the receiver. vendor: the party that owns the thing that changed. relay: a party in the customer's chain that holds the upstream vendor relationship on the receiver's behalf and passes the notice on. aggregator: a third party that republishes vendors' notices without any relationship to the receiver's account. consumer_extracted: structured by the receiver itself from unstructured input.

Decision: relay is the umbrella with an extensible subtype, and aggregator stays separate. The deciding difference is accountability. A relay is a vendor to its customer (the receiver trusts it for its own service and its account-scoped facts, and the notice is re-scoped to that customer's account), while an aggregator is only a reader of other people's feeds, so what it says in its own name stays public-scope, carries on_behalf_of, and never speaks for the receiver's account. With delegated access an aggregator may also carry the vendor's own scoped notice to that receiver, but only embedded unchanged in upstream; the account facts are the vendor's, verified by the vendor's signature, never the aggregator's. Folding aggregators into relay would blur which of the two can say 'this affects your account'.

| relay subtype | Meaning | Example |
|---|---|---|
| reseller | Sells the upstream vendor's service under its own account and billing. | A telephony reseller passing on a carrier's rate change. |
| managed_platform | Runs a managed service for the receiver on top of another vendor. | A hosting platform whose managed backups are stored at a storage vendor. |
| marketplace | Lists and bills third-party products. | A cloud marketplace passing on a listed product's deprecation. |
| msp | A managed service provider operating the receiver's systems. | An MSP forwarding a firewall vendor's end-of-support notice for the customer's devices. |
| x-DOMAIN/NAME | An extension subtype, with base set to the nearest listed subtype. | x-example.org/distributor |

Worked example (all names are placeholders). A hosting platform (HostCo) offers managed backups for its customers and stores them at a storage vendor (BackupCo) under HostCo's own BackupCo account. A customer, an agent-operated SaaS company, has no BackupCo account, so BackupCo notifies only HostCo. If the customer had its own BackupCo account, BackupCo would notify the customer directly and nothing would be relayed. The other direction is end-user relay: the customer passing its telephony provider's notice on to its own customers.

Sequence:

- BackupCo (upstream vendor) → HostCo (relay, managed_platform): maintenance, scope account = HostCo, relay permitted
- Note (HostCo (relay, managed_platform)): HostCo matches it to customers whose managed backups use BackupCo
- HostCo (relay, managed_platform) → Customer's agents: relayed notice: origin relay, scope account = the customer, original embedded
- Note (Customer's agents): Verify HostCo's signature, and BackupCo's on the embedded original
- Customer's agents ⇢ HostCo (relay, managed_platform): ack: acknowledged (optional)

1. The upstream notice says whether relay is allowed: scope.relay with to (sub_accounts or end_users) and permitted.
2. The relayer publishes its own notice with origin kind relay, a subtype, and relayed_from (vendor, id, revision), embeds the upstream signed notice unchanged in the upstream field, scopes its own notice to its affected customer, and signs the whole thing, upstream included, with its own key. Example 7 shows the shape.
3. The relayer may set its own severity and add its own facts (which projects are affected); it MUST NOT alter the embedded original.
4. If relay is not permitted, the relayer writes its own notice about the impact on its service, without embedding.
5. Receivers trust the relayer as their vendor, and can verify the original against the upstream vendor's published keys. A relay of a relay is allowed; each hop embeds and signs, and receivers MAY cap the depth they accept.

### Delegated access for aggregators

Open banking is the precedent. Finance apps used to scrape bank sites with the customer's password; they moved to OAuth, where the customer signs in at the bank and the app gets a limited, revocable token. Plaid requires OAuth support for institutions that use it, and offers a Permissions Manager API that shows which apps a customer has connected. In the US, the CFPB recognized the Financial Data Exchange (FDX) as a standard-setting body in January 2025; FDX standards define how data providers, recipients and aggregators handle authorization. FYI follows the same path.

1. Vendors that offer scoped feeds SHOULD support the OAuth 2.0 authorization code flow with PKCE, so a customer can grant an aggregator the fyi:read scope at the vendor's own sign-in page. The aggregator never holds the customer's API keys.
2. Vendors MAY support Rich Authorization Requests (RFC 9396) to narrow a grant, for example to certain products or types: authorization_details type openfyi_notices with types and products.
3. Aggregators SHOULD NOT receive fyi:ack. Acknowledging a required notice is the customer's act.
4. Tokens are revocable by the customer at the vendor, and vendors SHOULD list active grants to the customer.
5. Aggregators MUST keep vendor signatures and scope intact (scoped notices travel only in upstream) and MUST NOT expose one customer's scoped notices to another. A chain of services can use OAuth Token Exchange (RFC 8693) instead of passing tokens along.

### Burden on vendors

Scoping is the most expensive part for a vendor, so it is optional. A vendor can publish public notices only, and receivers trust and match them as far as they choose. Scoped notices are where demand will come from: receivers already distrust scraped and unsigned sources, and a signed first-party feed that knows which of your keys are affected is worth more than any aggregator's guess. That is the pull that should move vendors from L0 to L3. Trust warnings add push from the other side: an unsigned feed shows up labeled as such in directories, aggregators and receiver dashboards, and vendors who care about being believed will sign.

## Acknowledgement and proof of fix

Most notices need no reply. A notice asks for one with ack_request.mode optional or required. Optional is useful for maintenance, where receivers can say they will stand down so the vendor can plan. Required is for the rare change a vendor will enforce: it wants to know who is ready before it cuts anything off, and receivers want a record that they acted.

Sequence:

- Vendor → Receiver agent: auth_change, required, ack required, proof: observed + verification_call
- Receiver agent ⇢ Vendor: ack: received
- Note (Receiver agent): Receiver policy opens a task; a person approves the rotation
- Receiver agent → Receiver's person: task: rotate credentials by May 31
- Receiver's person ⇢ Receiver agent: approved
- Receiver agent → Vendor: test call to verification endpoint with new key
- Receiver agent → Vendor: ack: applied, proof reference
- Vendor ⇢ Receiver agent: receipt: proof verified (signed)
- Note (Vendor): Vendor keeps observing traffic until consequence_at

### Statuses

| Status | Meaning |
|---|---|
| received | The notice arrived and verified. Can be sent automatically. |
| acknowledged | Someone or some policy has looked at it. |
| standing_down | For maintenance: the receiver will avoid the affected components during the event_window. |
| in_progress | Work has started. |
| superseded | The receiver acted on a later revision or on a notice that supersedes this one. New in v0.5. |
| applied | The receiver says the change is done. With proof when the notice asks for it. |
| deferred | Will act later; carries until. |
| misdirected | The notice names another customer or cohort. The receiver discards it and reports it, with no content echoed. See Misdirected notices. |
| not_applicable | Does not apply to this receiver. |
| declined | The receiver chooses not to act. Allowed: it is the receiver's decision. |
| needs_help | Blocked; wants the vendor to get in touch. |

ack_request.statuses lists the statuses the vendor asks for. Receivers MAY always send received, acknowledged, superseded, misdirected, not_applicable and declined, and vendors MUST accept them on any notice with an ack endpoint, listed or not.

### Proof methods

| Method | How it works | Strength |
|---|---|---|
| observed | The vendor watches its own traffic for a stated signal: auth scheme, SDK or API version header, TLS version, model id, endpoint. The notice states the condition, such as auth_scheme basic-account-secret absent for 7 days. | Strongest. The receiver cannot fake it and does nothing extra. Recommended default. |
| verification_call | The receiver calls a vendor verification endpoint using the new configuration, such as the new scoped key. The vendor records success and returns a reference. | Strong. Proves the new path works. |
| config_attestation | The receiver sends a SHA-256 hash of a canonical statement of the relevant setting, signed with a key it registered. | Weak alone, since it is self-reported. Useful as an audit record. |
| signed_receipt | The vendor returns a signed receipt for each ack. Not a proof of fix, but proof the ack was recorded. | Protects the receiver if access is cut off anyway. |

### Misdirected notices

Targeting is the vendor's job, but mistakes happen, and the receiver is the only one who can see them. A misdirected report lets the receiver say so without making the problem worse: it must never repeat the other customer's data back.

```json
{
  "fyi": "0.5",
  "notice_id": "2026-12-14-auth-scoped-keys-acct-7Q2",
  "revision": 1,
  "digest": "sha256:Xq3fN0lq2b8m1sY5x0vO8xg7cXvS2u0H9nq4rQ1yW7c",
  "status": "misdirected",
  "reason": "account_mismatch",
  "received_via": "email",
  "at": "2027-01-08T19:02:11Z"
}
```

1. What the receiver sends: the notice id (as notice_id), revision, the notice digest (as defined in Integrity), a reason (account_mismatch, segment_mismatch, unknown_recipient or other) and how it arrived (received_via: feed, webhook, mcp_events, email, aggregator or other). The report is a closed object: no other fields are accepted. It MUST NOT include the notice's title, summary, payload, the other customer's identifier, or any quote. The id and digest are enough for the vendor to find exactly what was sent.
2. What the receiver does: stops processing, does not act, relay or forward the notice, and SHOULD delete its copy, keeping only the id and digest as a record. It reports through the ack endpoint with its own credential.
3. Receivers with no account at the vendor (a notice emailed to the wrong company) use the vendor's report address, given as misdirected_report in the feed or the directory. It accepts only the fields above, needs no credential, and is rate limited. Because it accepts nothing else, it cannot be used to read anything.
4. What the vendor SHOULD do: treat each report as a possible data exposure incident. Confirm what was sent and to whom; stop further delivery; publish a signed retraction or a corrected revision that removes the wrongly scoped content; fix the targeting; check for other recipients of the same notice; and follow its own breach and legal processes, which FYI does not replace. It SHOULD answer the reporter with a receipt that contains no notice content, and SHOULD NOT penalize reporters.
5. Anyone can send a false report. It leaks nothing, so the cost is the vendor's triage time, which is why the endpoint is rate limited. A signed receipt tells the reporter the report was recorded.

### Observed signals: what vendors already watch

Observed proof is the strongest method because vendors already do it. Precedents:

| Precedent | What it shows |
|---|---|
| AWS Health planned lifecycle events | Affected resources are listed with status PENDING; once the customer acts or deletes the resource, AWS updates them to RESOLVED. Updates are asynchronous and can lag up to 72 hours in rare cases. |
| Stripe Workbench | Shows which API versions the account's requests used in the last week, from the Stripe-Version header or the account default. |
| TLS 1.0 and 1.1 retirements | Xibo emailed customers every two weeks while their connections in the previous week still used TLS 1.0 or 1.1. |
| Google Cloud Personalized Service Health | Marks each incident's relevance to a project, from not impacted to related. |
| Model retirements | SunsetLint notes that Anthropic offers a usage export to find calls to deprecated models, and that it shows calls that happened, not rarely run code. |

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

### Ack message

POST to ack_request.endpoint with the same credential (fyi:ack scope) and an Idempotency-Key header. The account comes from the credential; notice_id is the notice's id within the vendor that owns the endpoint. The ack message is a closed object (fyi, notice_id, revision, status, at, until for deferred, proof, note, agent). note is optional plain text, at most 280 characters, and the vendor MUST treat it as untrusted too. Vendors MAY offer GET on the endpoint with a notice id to show their current view, including what they observe.

```json
{
  "fyi": "0.5",
  "notice_id": "2026-12-14-auth-scoped-keys-acct-7Q2",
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

```json
{
  "ack_id": "ack_9KD0",
  "notice_id": "2026-12-14-auth-scoped-keys-acct-7Q2",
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
    "alg": "EdDSA",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<vendor-signed-receipt>"
  }
}
```

Rules: acks are optional unless mode is required; a receiver MAY ignore an optional ack request. Ack data is about the receiver's behavior, so vendors MUST NOT share it with third parties or use it for anything beyond the notice. A receiver's agent SHOULD send received and acknowledged automatically, but applied with proof SHOULD follow the receiver's own approval rules.

## Discovery and delivery

The public feed at /.well-known/openfyi is a feed document: it names the key set (keys, a top-level URL), the signing state, the severity policy, the scoped feed, push options and the misdirected report address, and lists public notices newest first. signing is required at every level, including state unsigned at L0, because the trust model keys off it. fyi_versions lists the spec versions the feed can serve, and registry_version is the registry date the publisher used. next is the URL of the next, older page, or null on the last page; the scoped feed pages the same way. A public feed MUST contain only public notices. The feed schema is in the conformance section. API responses carry a Link header with rel openfyi. Vendors that publish releases.json list the feed there, and a DNS TXT record at _openfyi can point to a feed hosted elsewhere and pin a key fingerprint.

```json
{
  "fyi": "0.5",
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
  "scoped_feed": {
    "href": "https://api.telephony.example/fyi/v0/notices",
    "auth": [
      "api_key",
      "oauth2_client_credentials"
    ],
    "oauth_scopes": [
      "fyi:read",
      "fyi:ack"
    ]
  },
  "push": {
    "webhooks": "https://telephony.example/docs/fyi-webhooks",
    "mcp_events": "fyi.notice",
    "ics": "https://status.telephony.example/maintenance.ics"
  },
  "links": [
    {
      "rel": "usage",
      "href": "https://api.telephony.example/v1/usage"
    }
  ],
  "notices": [
    {
      "fyi": "0.5",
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
        "alg": "EdDSA",
        "kid": "2026-12",
        "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<detached-signature>"
      }
    }
  ],
  "next": "https://telephony.example/.well-known/openfyi?before=2026-12-14-auth-scoped-keys"
}
```

```text
GET /.well-known/openfyi HTTP/1.1          (public feed, no auth; body is the feed document below)
Link: <https://telephony.example/.well-known/openfyi>; rel="openfyi"        (on API responses)
_openfyi.telephony.example. TXT "v=FYI0; feed=https://...; kid=2026-12; fp=sha256:..."   (optional)
```

| Channel | How FYI uses it |
|---|---|
| Pull feed | Primary. ETag and If-None-Match; poll no more often than Cache-Control allows (default 15 minutes). Atom and JSON Feed mappings embed the full signed notice (JSON Feed custom fields must start with an underscore, so the field is _fyi). |
| Webhooks | CloudEvents structured mode with the notice as data, signed per Standard Webhooks. Vendors SHOULD use the asymmetric scheme (v2a in the current Standard Webhooks spec) so one public key serves every receiver. |
| MCP Events | A vendor MCP server lists an event type fyi.notice whose payloadSchema is the FYI notice schema, with subscription arguments such as types, min_severity, products and receiver thresholds. Any of the three MCP Events delivery modes works. Decision: events carry the complete notice, not just triage fields. The extension recommends minimal payloads; FYI notices are already small, bounded and free of secrets, and they must be action-complete. Extra context stays behind links. |
| Email | A header and an attached JSON part on the vendor's normal notice email. See Email. |
| iCalendar | Maintenance notices SHOULD also be published as VEVENTs in an .ics feed, with the FYI id as UID, so people get calendar entries. |

## Email

Email is not going away, and every vendor already sends notice emails. The goal is that the same email carries the structured notice, so a receiver can get notices just by polling an inbox. Existing practice shows what works and what does not.

| Mechanism | What it shows | Use in FYI |
|---|---|---|
| List-Unsubscribe and RFC 8058 one-click | A header holding a URL, plus a defined POST, became near-universal once Gmail and Yahoo required it of bulk senders in February 2024. | The model for the FYI-Notice header: a URL in a header that any program can read. |
| iCalendar attachments (RFC 5545) | A structured attachment every mail client understands without registration. | The model for the attached application/vnd.openfyi.notice+json part, and reused directly for maintenance. |
| schema.org markup and Gmail actions | JSON-LD inside email works, but Gmail shows it only for senders registered with Google, from SPF- or DKIM-authenticated domains. | Shows the value of structured email; FYI avoids a gatekeeper by using headers and attachments. |
| AMP for Email | Interactive email needs sender registration and has narrow client support. | Not used. |
| DKIM | Signs chosen headers and the body for the sender's domain. | The FYI-Notice header MUST be in the DKIM h= list, giving domain authenticity at no cost. |
| BIMI | Shows a verified logo, but needs DMARC at quarantine or reject and a mark certificate. | Not needed; a vendor with BIMI already has strong DMARC, which helps receivers. |

Proposal: both. One FYI-Notice header per notice, with the canonical URL, id and revision (marked auth when fetching it needs credentials), and one attached application/vnd.openfyi.notice+json part holding the signed notices. The header survives attachment stripping and forwarding to a ticket system; the attachment works offline. Maintenance emails MAY add a text/calendar part.

```text
From: Example Telephony Co <notices@telephony.example>
Subject: Changes to voice rates and API authentication
DKIM-Signature: v=1; d=telephony.example; h=from:subject:date:fyi-notice; ...
FYI-Notice: <https://telephony.example/fyi/n/2026-12-14-voice-rates-us>; id="2026-12-14-voice-rates-us"; rev=1; digest="sha256:<base64url>"
FYI-Notice: <https://api.telephony.example/fyi/v0/notices/2026-12-14-auth-scoped-keys-acct-7Q2>; id="2026-12-14-auth-scoped-keys-acct-7Q2"; rev=1; auth; digest="sha256:<base64url>"
Content-Type: multipart/mixed; boundary="b1"

--b1
Content-Type: multipart/alternative; boundary="b2"
  (the normal text/plain and text/html email, unchanged)
--b2--
--b1
Content-Type: application/vnd.openfyi.notice+json; charset=utf-8
Content-Disposition: attachment; filename="notices.fyi.json"

[ { ...signed FYI notice... }, { ...signed FYI notice... } ]
--b1
Content-Type: text/calendar; method=PUBLISH   (optional, maintenance notices only)
--b1--
```

1. **Poll the inbox.** IMAP or a mail API, filtered on the FYI-Notice header.
2. **Check the sender.** DKIM pass and DMARC alignment with vendor.id; otherwise the message is unverified.
3. **Verify the notice.** Check the JWS on the attachment, or fetch the header URL and verify that.
4. **Ignore the prose.** When an FYI part is present, the HTML and text bodies are for people; receivers do not parse them.
5. **No FYI part?** Extract a notice from the prose if you want, label it consumer_extracted, and never let it trigger actions on its own.

Any system that sends notice emails can add this now: changelog and release-note tools, status-page providers, ESP templates, and the Jira or Linear workflows that assemble customer notices today.

### Integrity over email: attack model and design

Email bodies are plain text, attachments get rewritten by forwarders and ticket systems, and anyone can send mail that claims to be from a vendor. The aim is not secrecy but integrity: the receiver must know the notice it acts on is exactly what the vendor published. Matching on payload length, file name or an unsigned checksum does not do that.

| Attack | What the attacker does | What stops it |
|---|---|---|
| Forged sender | Sends a lookalike vendor email with a malicious notice. | DKIM and DMARC alignment with vendor.id, and the notice signature checked against keys fetched from the vendor's own domain, never from the email. |
| Payload swap | Replaces the attachment in transit or in a compromised mailbox with one of the same name and size. | The detached signature fails. Size and name checks prove nothing. |
| Hash swap | Replaces the attachment and an unsigned hash next to it. | A hash alone is not enough: whoever can change the payload can recompute the hash. A hash only helps when the hash itself is protected: signed, inside a DKIM-signed header, or fetched from the vendor. |
| Replay | Re-sends an old, validly signed notice (say, a cancelled maintenance). | Monotonic revision per id, updated_at and expires_at. |
| Cross-account replay | Forwards customer A's notice to customer B. | scope.account is inside the signature; B's receiver rejects it. |
| Downgrade | Strips the signature and hopes the receiver accepts unsigned. | Signed-once, always-signed: once a vendor has signed, receivers MUST reject unsigned notices claiming to be from it (see Trust model and warnings). |
| Lookalike domain | Uses telephony-example.com instead of telephony.example. | vendor.id must match the receiver's configured vendor list; new vendor domains need a person's approval. |

1. Emailed notices SHOULD (strongly) carry the detached JWS over the canonical (JCS) notice. Unsigned emailed notices are in the unverified tier and, like any unverified notice, cannot trigger automated actions unless the receiver has explicitly allowed that sender.
2. Each FYI-Notice header carries digest, the notice digest defined in Integrity (sha256: followed by base64url), and the header MUST be covered by DKIM. That ties the attachment to the sending domain, while the JWS ties it to the vendor's notice key and survives forwarding, which often breaks DKIM.
3. The header URL is the authoritative copy. For scoped notices receivers SHOULD fetch it over HTTPS (with their credential) and compare digests; on a mismatch, use the fetched copy and flag the email.
4. Encryption is optional (MAY), as JWE to a key the receiver registered. If used, the vendor MUST sign first, then encrypt: encrypting to a receiver's public key proves nothing about the sender, since anyone with that public key can encrypt.

```text
FYI-Notice: <https://api.telephony.example/fyi/v0/notices/2026-12-14-auth-scoped-keys-acct-7Q2>;
  id="2026-12-14-auth-scoped-keys-acct-7Q2"; rev=1; auth; digest="sha256:Xq3fN0lq2b8m1sY5x0vO8xg7cXvS2u0H9nq4rQ1yW7c"
```

## Integrity

Per-notice detached JWS with EdDSA (Ed25519), a JWK Set on the vendor's domain, monotonic revisions, signed retractions, and scope inside the signed bytes. v0.5 states the bytes exactly, so independent implementations produce identical signatures.

1. **Signing input.** Take the notice object with the top-level signature member removed and nothing else changed: unknown fields and an embedded upstream (with its own signature) stay in. Serialize it with the JSON Canonicalization Scheme (RFC 8785) and encode as UTF-8. Those bytes are the signing input.
2. **Sign.** Protected header {alg EdDSA, kid, typ openfyi-notice+jws, b64 false, crit [b64]}: an unencoded, detached payload (RFC 7797). signature.jws is the compact serialization with an empty payload part (header..signature). signature.alg and kid repeat the header; receivers use the protected header and reject a mismatch.
3. **Verify.** Fetch the key set named by keys in the feed of vendor.id (normally /.well-known/openfyi-keys on that domain), never from the notice or an email. Remove signature, rebuild the signing input, verify. Then check scope against the receiver's own accounts.
4. **Digest.** The notice digest is sha256: followed by the unpadded base64url SHA-256 of the signing input. The same value is used in the FYI-Notice email header, misdirected reports and test vectors, so a digest identifies a notice's content independent of its signature.
5. **Relay and aggregator embedding.** A relay puts the upstream notice, exactly as received and still signed, in the top-level upstream field; an aggregator carrying a vendor's scoped notice does the same. upstream is inside the outer signed bytes. The receiver verifies the outer signature against vendor.id's keys, then verifies upstream on its own (remove upstream.signature, canonicalize, verify against upstream.vendor.id's keys), and checks that origin.relayed_from matches upstream's vendor.id, id and revision and that upstream.scope.relay.permitted is true for a relay. upstream's scope names the relayer's account, not the receiver's; the receiver applies its own account check to the outer notice. A relay of a relay nests; receivers MAY cap depth (3 is a sensible default).
6. **Other signed objects.** Ack receipts, rotation statements and directory entries are signed the same way. Webhook deliveries are additionally signed per Standard Webhooks; that signature covers the delivery, not the notice.

Revisions are monotonic per id; webhook timestamps must be within 5 minutes; retractions are signed notices. Trust tiers are defined in the next section, and email integrity in Email.

## Trust model and warnings

Adoption has to be easy, so FYI allows public-scope and unsigned notices. What it does not allow is trusting them for free. The model mirrors how browsers treat plain HTTP: it works, but the user is told. That pressure is deliberate: it pushes vendors toward authenticated, signed feeds.

| Trust tier | What it is | Default receiver handling |
|---|---|---|
| verified_vendor | Signature verifies against the vendor's own-domain key set (and any pin). | May drive automated actions allowed by the receiver's policy. |
| verified_relay, verified_aggregator | Signed by the republisher's own key; any embedded vendor signature also verifies. | As verified_vendor for facts about the relay's own service; for an aggregator, public facts only. |
| unsigned_vendor | Fetched over HTTPS from the vendor's own domain with no signature, or a public-scope notice with no way to verify the sender. | Digest and human review. Automated actions only if the receiver explicitly allows this vendor, and SHOULD be limited to review and evaluate. |
| unverified | Signature fails, key unknown, email from an unauthenticated sender, or an unsigned notice from a vendor that has signed before. | Hold and alert a person. No automated actions. |
| consumer_extracted | Structured by the receiver from prose. | Digest only. |

1. Receivers MUST NOT trust unsigned or public-scope notices implicitly. Enabling automated action on them is a per-vendor decision recorded in the receiver's own configuration.
2. Aggregators, relays, registry and directory services, and receiver SDK dashboards SHOULD show every notice with its trust tier, and SHOULD show a clear warning on unsigned_vendor and unverified notices, such as 'Unsigned notice: the sender could not be verified'. A directory SHOULD show the same warning next to a vendor that publishes only unsigned feeds.
3. The same ladder applies to agent_brief. A public or unsigned brief is allowed but is off by default and, when granted, carries a strong warning wherever it is shown or passed on.
4. Warning wording is a recommendation, not a requirement, since each service has its own interface. The SDK ships suggested labels.

### Signed-once, always-signed

1. A feed advertises signing: {state, since}, with its key set URL in the top-level keys field. A receiver that has ever verified a signature from vendor.id, or sees state signed, MUST pin that vendor as signing, and MUST reject unsigned notices that claim that vendor.id. Rejected means: not accepted as a notice, kept only as an unverified security event for a person.
2. Key rotation. A vendor SHOULD publish the new key in its key set at least 30 days before using it and keep the old key listed until its notices have expired. A key set SHOULD include a rotation statement, signed by the old key, naming the new kid. A notice signed by a new kid that is in the vendor's key set and covered by a rotation statement is accepted. If there is no rotation statement, the receiver holds the notice and alerts a person unless the key has been listed for at least 7 days.
3. Lapse. If the pinned keys expire or disappear without a replacement, notices are unverified, never accepted as unsigned. Recovery needs both the vendor re-publishing a key set on its own domain and a person at the receiver approving a re-pin; a DNS TXT pin or the optional directory entry can corroborate it. Receivers SHOULD wait 7 days before accepting a re-pin unless a person approves sooner.
4. Deliberate discontinuation. A vendor that stops signing publishes a last notice, signed with its current key, of type announcement with payload change signing_discontinued and an effective_at. After that date receivers unpin it, and the vendor drops to unsigned_vendor, with the warning.
5. Lost or compromised key. The vendor cannot sign, so it follows the lapse path and also alerts customers by other channels. A compromised key is a security notice signed by a different, uncompromised key if one exists.

## Vendor directory (optional)

Decision: yes, openfyi.org can host an optional vendor directory. The vendor's own well-known feed stays authoritative. The directory exists to make good practice easy and visible: a vendor that registers does not have to host its own severity policy page, contact details or pinned key fingerprints, and receivers get one place to check them.

| Directory entry | Detail |
|---|---|
| Registration | The vendor proves control of its domain (a DNS TXT token at _openfyi, or a file under /.well-known/) and submits an entry by pull request or form. |
| Discovery | Feed URL, scoped feed and ack endpoint, supported levels (L0 to L4), delivery channels. |
| Key pinning | SHA-256 fingerprints of current signing keys, with a signing state (signed, unsigned). Advisory: receivers compare it with the key set served by the vendor and flag differences. |
| Severity policy | Hosted at openfyi.org/v/DOMAIN/severity from text the vendor provides at registration, so the vendor does not need to host it. The feed's severity_policy field can point there. |
| Contact | Where to report misdirected notices and notice problems. |
| Published as | Static signed JSON (for example /directory/v1/DOMAIN.json), mirrored in the public repository, so anyone can copy or self-host it. |

1. Optional for everyone. Vendors need not register; receivers MUST NOT require a directory entry to accept a notice.
2. The vendor's feed wins on facts about the feed itself. The directory wins only as a pin check: a key that differs from the directory's fingerprint is flagged for a person, not rejected or accepted automatically.
3. Directory changes to keys or the feed URL take effect after a 7 day delay and are announced in the vendor's feed, so a hijacked directory account cannot swap a pin silently.
4. Unsigned vendors are listed with the warning from the trust model. That is the forcing factor, intentionally visible.
5. The directory holds only public vendor data. It never holds customer data, notices for individual customers, or credentials.

## Prompt injection: spec defenses and receiver profile

Decision for v0.3: split by how fast things change. Structural defenses are normative and live in the spec: structured fields, bounded text, the action vocabulary, signatures and trust tiers, and the opt-in agent_brief. Detection and guarding (classifiers, heuristics, sandboxing, approval rules) live in the Receiver Safety Profile, a separate, non-normative document versioned on its own (for example RSP 2026.12), because attacks and defenses change monthly. Implementers on both ends build the spec plus whatever guards they choose.

**Assume receivers will be careless.** A standard that feeds agents is an attack surface. Saying 'don't act on what you receive' will be ignored much of the time; plenty of receivers will pipe whole notices into an agent with tools. FYI is designed so that even a careless receiver is hard to steer, and so that the safe path is the easiest path in the reference SDK.

Current guidance agrees on the basics. OWASP's LLM01:2025 (prompt injection, first in its Top 10 for LLM applications) says there may be no foolproof prevention and recommends constraining behavior, validating output formats, least privilege, human approval for high-risk actions, and separating and marking external content. The MCP Events extension already says event payloads are untrusted data, should be sanitized or sandboxed, should be minimal, and that receiving an event grants no authority. Willison's dual-LLM pattern, DeepMind's CaMeL and the 2025 design-patterns paper (action-selector, plan-then-execute, map-reduce, dual-LLM, code-then-execute, context-minimization) all keep untrusted text away from the part of the system that can act.

### Format-level defenses (publishers MUST)

1. Structure first. Every fact needed to decide (type, severity, scope, dates, consequence, suggested actions, payload numbers) is an enum, number, date or id. A receiver never needs free text to act. This is the action-selector pattern built into the format.
2. Bounded free text. title at most 120 characters, summary 1000, suggested_consideration and ack notes 280. NFC Unicode with no control, zero-width or bidi-override characters, no markup, and no URLs; links live only in links, as https.
3. Declarative voice. Free text is third person and describes; it MUST NOT address the reader (no 'you' or 'your', in account notices too: name the account or resource instead), address an agent or model, use imperatives aimed at the reader, or mention prompts, instructions or tools. The validator lints for this, and every example on this page passes it.
4. Actions as enums. suggested_actions comes from a fixed vocabulary with typed params, no prose. A naive receiver that maps enums to handlers can be made to do only things on that list, with parameters it can validate. accept_terms and contact_vendor are marked human only.
5. Signature-gated trust. By default only verified notices may trigger automated actions in a conforming receiver. Unsigned and public-only notices are allowed on the wire, but receivers MUST NOT trust them implicitly: they go to a digest unless the receiver has explicitly allowed that vendor (see Trust model and warnings).
6. agent_brief is the only place for instructions. A vendor that legitimately wants to give a receiver's agent a prompt (migration steps, an evaluation setup, a config example) puts it in agent_brief: signed by default (unsigned or public-scope briefs are allowed, but are off unless the receiver grants them explicitly and they always show a strong warning), at most 4000 characters, with a purpose from a fixed list, and tied to one suggested action by action_index (the 0-based index into suggested_actions). A receiver ignores a brief whose action it did not choose to run. Instruction-like text anywhere else is a conformance failure.

### Receiver Safety Profile (FYI-RSP): non-normative, versioned separately

1. Treat every string in a notice as untrusted data. Decide on structured fields; read text for context only.
2. Never place notice text in the context of a model that holds credentials, can spend money, change access, deploy or send messages, unless it is quarantined: delimited, marked as data, and processed by a tool-less model whose output is constrained to a schema (dual-LLM, context minimization).
3. agent_brief is off by default and enabled per vendor by an explicit allowlist. When enabled, it goes to a planning step with read-only tools; the plan is checked against the receiver's policy and, for consequence-bearing actions, a person, before anything runs (plan-then-execute).
4. Do not follow links automatically with an agent that holds credentials or write tools.
5. Actions come from the receiver's own policy matching structured fields, never from a notice asking. Required notices are no exception: requirement says what the vendor will do, and the receiver decides what it does.
6. Require human approval by default for credential changes, spending, deploys, accepting terms and anything that notifies end users.
7. Run injection detection on all free text and on agent_brief, through a pluggable hook. A positive result quarantines the notice for a person; it does not silently drop it, since a vendor may be compromised.
8. Watch for anomalies: a new signing key, a first-ever agent_brief, a sudden critical notice from a quiet vendor, or a notice whose scope does not match the receiver's account. Hold these for a person.

### How agent_brief opt-in works

agent_brief ships in v0. It is the only field written for a receiver's agent, so it is off until the receiver grants it, in its own configuration. A notice can never grant itself.

| Grant key | Required | Meaning |
|---|---|---|
| vendor | Yes | Which vendor domain may send briefs. Aggregators and relayers are separate grants and never implied. |
| purpose | Yes | Which purposes: migration_steps, evaluation_setup, configuration_example. |
| types | No | Limit to certain types, such as auth_change or release. |
| visibility | No | Limit to scopes, such as account only, where the vendor knows the receiver's setup. |
| allow_unsigned | No, default false | Accept briefs from notices that are unsigned. Allowed because adoption has to start somewhere, but every brief then carries a strong warning, and receivers SHOULD leave this off. |
| allow_public | No, default false | Accept briefs on public-scope notices, which anyone could have read and so an attacker could imitate. Same warning rules as allow_unsigned. |
| expires | No, recommended | Grants lapse and get reviewed. |

```yaml
agent_brief_grants:
  - vendor: telephony.example
    purpose: [migration_steps]
    types: [auth_change]
    visibility: [account]
    allow_unsigned: false
    allow_public: false
    expires: 2027-06-30
  - vendor: models.example
    purpose: [evaluation_setup]
    types: [release]
```

Decided: public and unsigned briefs are allowed but are off by default, need an explicit grant, and carry a strong warning, the same trust ladder as notices. Discussion items: whether briefs should be signed with a separate brief-only key, so a stolen feed key cannot send instructions; and whether a brief may name tools or must stay prose plus typed parameters.

### Reference SDK: making the safe path the easy path

| Default | What the SDK does |
|---|---|
| Typed notices | Parsing returns typed objects. Free text is wrapped in an Untrusted string type that cannot be concatenated into a prompt without calling an explicitly named unwrap method. |
| Quarantine helper | toQuarantinedSummary() runs a tool-less model that returns only schema-constrained output, and toPromptBlock() produces a clearly delimited data block when a developer insists on passing text. |
| Policy engine | Rules match on enums, dates, numbers and ids only. Matching on free text is not supported. |
| Action dispatcher | Maps suggested_actions to the receiver's handlers, validates params, and requires approval for consequence-bearing actions unless the developer turns that off per action. |
| Trust tiers | Unverified and consumer_extracted notices are routed to a digest and cannot reach the dispatcher. |
| Detection hooks | An interface for injection classifiers and heuristics, with a basic heuristic detector and a test set of malicious notices included. |
| agent_brief | Disabled until a vendor is allowlisted; then delivered only to a planner with no credentials. |

## Receiver side: example policies

Non-normative. An example for an agent-operated SaaS company: agents act on structured fields only, at the verified trust tiers, and a person approves anything that changes credentials or spending. All vendors here are placeholders.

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

The operator review from the first implementation drew the line between automatic and approved actions the same way across every operating area. As a generic starting point:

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
  agent_brief: { allow_from: [] }                  # off for every vendor until opted in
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

## Full examples

All values are placeholders, and every example passes the v0.5 schema and the voice lint. Examples 1 to 3 show how one telephony email with two changes becomes notices: a cohort pricing change, the public auth change, and the account notice that refines it with a required ack and proof of fix (its ack request and response are in the acknowledgement section). The auth change gives 182 days' notice, meeting the 180 day minimum for a major surface.

### Example 1: pricing change for a cohort

```json
{
  "fyi": "0.5",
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
    "alg": "EdDSA",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<detached-signature>"
  }
}
```

### Example 2: public auth change

```json
{
  "fyi": "0.5",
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
    "alg": "EdDSA",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<detached-signature>"
  }
}
```

### Example 3: account-scoped auth change with required ack

```json
{
  "fyi": "0.5",
  "id": "2026-12-14-auth-scoped-keys-acct-7Q2",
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
    "alg": "EdDSA",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<detached-signature>"
  }
}
```

### Example 4: model release from an aggregator

vendor.id is the gateway, whose key signs; the model's maker is origin.on_behalf_of. The release carries audio pricing, the realtime flag and data handling.

```json
{
  "fyi": "0.5",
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
    "alg": "EdDSA",
    "kid": "gw-2026-11",
    "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<aggregator-signature>"
  }
}
```

### Example 5: maintenance with optional stand-down ack

```json
{
  "fyi": "0.5",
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
    "alg": "EdDSA",
    "kid": "2026-10",
    "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<detached-signature>"
  }
}
```

### Example 6: prepaid balance exhausted, auto-reload failed

Revision 6 of one balance notice first published at the first milestone. The pause is already in effect, error_signal says how it shows on the wire, and the reload result is reported without any spending action.

```json
{
  "fyi": "0.5",
  "id": "balance-acct_4KD1-prepaid",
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
    "alg": "EdDSA",
    "kid": "2026-11",
    "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<detached-signature>"
  }
}
```

### Example 7: relayed maintenance with the upstream notice embedded

HostCo relays BackupCo's maintenance to one customer whose managed backups depend on it. The outer notice is HostCo's, scoped to the customer and signed by HostCo over everything including upstream; upstream is BackupCo's notice to HostCo, unchanged, with BackupCo's signature.

```json
{
  "fyi": "0.5",
  "id": "relay-mw-2027-02-03-cust-881",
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
    "fyi": "0.5",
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
      "alg": "EdDSA",
      "kid": "bk-2027-01",
      "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<backupco-signature>"
    }
  },
  "signature": {
    "alg": "EdDSA",
    "kid": "hc-2026-12",
    "jws": "eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..<hostco-signature-over-all-of-the-above-including-upstream>"
  }
}
```

## Conformance and JSON Schema

| Level | Publisher does | Typical effort |
|---|---|---|
| L0 Public | Serves /.well-known/openfyi as a valid feed document (with signing state unsigned or signed) holding only public notices. Unsigned notices are valid at L0; receivers and directories label them with a trust warning. | A script over a changelog or status page, or a coding agent given this spec. |
| L1 Signed | L0 plus signatures, a key set, the signing state in the feed, and a severity_policy link (own page or directory-hosted). | Generate a key; add a signing step; register or write a short severity policy. |
| L2 Pushed | L1 plus webhooks, email headers and parts, or MCP Events. | Hook into existing email and webhook systems. |
| L3 Scoped | L2 plus the authenticated scoped feed. | Map existing account, plan and key data to scope. |
| L4 Ack | L3 plus the ack endpoint and at least one proof method. Needed only to publish required notices with ack required. Includes misdirected reports. | An endpoint plus the traffic signal the vendor already logs. |

| Receiver profile | Receiver does |
|---|---|
| R0 Reader | Verifies, deduplicates, shows each notice with its trust tier and warnings, and digests notices for a person. |
| R1 Policy | R0 plus automated actions on structured fields, following FYI-RSP. |
| R2 Ack | R1 plus acknowledgements and proof flows. |

Built for coding agents: the repository will hold the JSON Schema, every example on this page as a test vector, a set of invalid and malicious notices the validator must reject, signing test vectors (canonical bytes, digest and signature for a published test key), and the implementation brief below. The notice schema expresses the extension rule, typed dates and the conditional MUSTs (segment_id, account, consequence and consequence_at, ack endpoint, base_type, event_window for maintenance, relay and aggregator members). Rules a schema cannot express (NFC, the voice lint, a public feed holding only public notices, monotonic revisions, signature validity) are checked in code. Notice schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.5/notice.json",
  "title": "FYI notice (v0.5 draft)",
  "type": "object",
  "required": [
    "fyi",
    "id",
    "revision",
    "vendor",
    "origin",
    "type",
    "severity",
    "status",
    "scope",
    "title",
    "summary",
    "published_at",
    "updated_at"
  ],
  "additionalProperties": true,
  "properties": {
    "fyi": {
      "const": "0.5"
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
        }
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
      "$ref": "#/$defs/scope"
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
      "description": "BCP 47 language tag"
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
      "type": "string",
      "format": "date-time"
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
          "type": "string",
          "format": "date-time"
        },
        "closes_at": {
          "type": "string",
          "format": "date-time"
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
          "type": "string",
          "format": "date-time"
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
          "type": "string",
          "format": "date-time"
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
    "agent_brief": {
      "type": "object",
      "required": [
        "purpose",
        "action_index",
        "text"
      ],
      "properties": {
        "purpose": {
          "anyOf": [
            {
              "enum": [
                "migration_steps",
                "evaluation_setup",
                "configuration_example"
              ]
            },
            {
              "$ref": "#/$defs/ext"
            }
          ]
        },
        "action_index": {
          "type": "integer",
          "minimum": 0,
          "maximum": 4
        },
        "text": {
          "type": "string",
          "maxLength": 4000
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
      "type": "string",
      "format": "date-time"
    },
    "updated_at": {
      "type": "string",
      "format": "date-time"
    },
    "expires_at": {
      "type": "string",
      "format": "date-time"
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
          "const": "EdDSA"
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
          "type"
        ],
        "properties": {
          "type": {
            "const": "maintenance"
          }
        }
      },
      "then": {
        "required": [
          "event_window"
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
    }
  ],
  "$defs": {
    "ext": {
      "type": "string",
      "pattern": "^x-[a-z0-9.-]+/[a-z0-9_]+$"
    },
    "plain_text": {
      "type": "string",
      "pattern": "^[^\\u0000-\\u001F\\u007F\\u200B-\\u200F\\u202A-\\u202E\\u2066-\\u2069<>]*$",
      "description": "NFC Unicode. No control, zero-width or bidi characters, no angle brackets, no URLs."
    },
    "window": {
      "type": "object",
      "required": [
        "start",
        "end"
      ],
      "properties": {
        "start": {
          "type": "string",
          "format": "date-time"
        },
        "end": {
          "type": "string",
          "format": "date-time"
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
          "type": "string",
          "format": "date-time"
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
            "misdirected",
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
    }
  }
}
```

Feed document schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.5/feed.json",
  "title": "FYI feed document (v0.5 draft)",
  "type": "object",
  "required": [
    "fyi",
    "vendor",
    "signing",
    "notices",
    "next"
  ],
  "additionalProperties": true,
  "properties": {
    "fyi": {
      "const": "0.5"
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
    "scoped_feed": {
      "type": "object",
      "required": [
        "href",
        "auth"
      ],
      "properties": {
        "href": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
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
        }
      }
    },
    "push": {
      "type": "object",
      "properties": {
        "webhooks": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
        "mcp_events": {
          "type": "string"
        },
        "ics": {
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
    "notices": {
      "type": "array",
      "items": {
        "$ref": "https://openfyi.org/schema/0.5/notice.json"
      }
    },
    "next": {
      "anyOf": [
        {
          "type": "string",
          "format": "uri",
          "pattern": "^https://"
        },
        {
          "type": "null"
        }
      ]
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
        }
      },
      "then": {
        "required": [
          "keys",
          "severity_policy"
        ]
      }
    }
  ]
}
```

## Implementation brief for coding agents

A coding agent given this page and the brief below should be able to build a working publisher or receiver. The repository will carry the same brief with the schemas and test vectors.

1. **Publisher L0: emit notices.** Map each source (issue tracker, release list, status page, billing) to one notice per change. Fill the MUST fields, choose type and subject.kind from the glossary, write title and summary in third person with no markup or URLs, put every fact needed to act in typed fields, and validate against notice.json. Serve a feed document at /.well-known/openfyi with signing state unsigned and only public notices, newest first, paged with next.
2. **Publisher L1: sign.** Generate an Ed25519 key, publish a JWK Set at the keys URL, and sign each notice as in Integrity: JCS over the notice minus signature, detached unencoded JWS. Set signing state signed and a severity_policy link. Revise notices by incrementing revision; never edit a published revision.
3. **Publisher L2 to L4.** Push the same signed notice by webhook (CloudEvents plus Standard Webhooks), MCP Events or email (FYI-Notice header with digest, attached JSON). Add the scoped feed behind existing credentials or fyi:read. For required notices with ack, add the ack endpoint, one proof method and the misdirected report endpoint.
4. **Receiver R0: read safely.** Fetch feeds with ETag; verify signatures with keys from vendor.id; pin signing vendors; check scope.account against your configured accounts per vendor; apply vocabulary fallbacks for unknown values; dedupe by vendor.id, id and highest revision; compute the trust tier; digest for a person. Never pass free text to a model with tools.
5. **Receiver R1: act on structure.** Write rules that match enums, ids, dates and numbers only. Map suggested_actions to your own handlers; automate only read-only and pausing actions by default (review, audit_usage, evaluate under a cap, pause_changes, pause_usage); everything that spends, rotates credentials, accepts terms or notifies customers goes to a person.
6. **Receiver R2: acknowledge.** Send received and acknowledged automatically; send applied with proof after your approval step; report misdirected notices with id, revision and digest only.
7. **Test.** Run the validator on every example on this page, the invalid set and the malicious set; reproduce the signing vectors byte for byte; check that unknown x- values in every vocabulary fall back without rejecting the notice.

## Relationship to existing work

| Existing work | What it is | FYI | Why |
|---|---|---|---|
| CSAF 2.1 | OASIS format for security advisories; v2.1 approved as a Committee Specification on Nov 19, 2026. | Refers | security notices link CSAF documents in advisory_refs. FYI does not duplicate product trees or remediation detail. |
| OSV | Open vulnerability format for open-source packages. | Refers | OSV ids go in advisory_refs. |
| VEX (CSAF VEX, OpenVEX, CycloneDX) | Statements of whether a product is affected by a vulnerability (not affected, affected, fixed, under investigation). | Differs, borrows | VEX flows vendor to customer about exposure. FYI acks flow the other way, but the idea of a small, fixed status vocabulary is the same. |
| Deprecation (RFC 9745) and Sunset (RFC 8594) headers | Response headers that tell API callers about deprecation and removal dates. | Maps | deprecation.effective_at matches the Deprecation date; removal.effective_at matches the Sunset date. Vendors keep sending the headers. |
| CloudEvents | CNCF event envelope; graduated in January 2024. | Reuses | The webhook envelope. FYI defines the data. |
| AsyncAPI | Machine-readable description of message-driven APIs, including webhooks. | Reuses | Vendors describe their FYI webhook channel in AsyncAPI, as API Evangelist has done for Statuspage's webhooks. |
| Standard Webhooks | Conventions for signed webhooks: webhook-id, webhook-timestamp, webhook-signature; HMAC v1 or asymmetric v2a. | Reuses | Signing and replay rules for webhook delivery. Asymmetric preferred. |
| MCP Events (SEP-3415) | Beta MCP extension: servers list event types with payload schemas; clients subscribe by poll, push or webhook; webhooks use Standard Webhooks signing; payloads are untrusted data. | Maps | fyi.notice is one event type, with the FYI schema as payloadSchema. MCP Events is transport; FYI is the vocabulary. Its security model matches FYI-RSP. |
| A2A | Agent-to-agent protocol; push notifications are per-task webhook configs. | Differs | A2A push is about tasks one agent asked another to do. FYI is broadcast from vendors to receivers who asked for nothing in particular. |
| releases.json | A well-known manifest declaring where a company publishes release information; authority scoped by where the file is hosted; generated by an agent skill. | Maps, borrows | Adopted: list the FYI Atom mapping as a feed locator in releases.json today (it works with the current v2 manifest), and propose a dedicated fyi locator key to its maintainers. Borrow its host-scoped authority rule and its 'let an agent write it' trick. |
| JSON Feed and Atom | Common feed formats. | Maps | Embed the signed notice (_fyi in JSON Feed, a typed content element in Atom), so any feed reader can show FYI feeds. |
| Statuspage API and webhooks | De facto format for incidents, components and scheduled maintenance (statuses scheduled, in_progress, verifying, completed). | Maps | Generator source for incident and maintenance notices; statuses map to FYI status; components map to affects. |
| security.txt (RFC 9116) | A well-known file with security contacts. | Reuses for discovery | An optional extension field can point to the FYI feed. Also an adoption lesson. |
| iCalendar (RFC 5545) | Calendar data format; many status pages publish maintenance .ics feeds. | Reuses | Maintenance notices map to VEVENTs with the FYI id as UID. |
| ChangeSpec | Earlier signed change-event proposal with categories and severity. | Credits | Closest prior art. Little traction, so no coordination planned. |
| JEDEC J-STD-046 (PCN) and FAA NOTAMs | Electronics product-change notices to customers; aviation notices to pilots. | Analogy | Two industries that already standardized 'here is a change you need to know about' notices. |

## FYI Commerce extension (future, out of core)

**Stub: not part of the core spec.** The core spec is informative only. Anything that spends money or commits the receiver financially is out of scope for core and is reserved for a separate FYI Commerce extension. It is a real need: agents will want to top up credits, renew paid items and manage spend, and a low-balance notice naturally invites it.

| Core (informative) | Commerce extension (future) |
|---|---|
| usage_threshold notices, with informative receiver-set thresholds that only change when a notice is sent | Auto top-up, purchase and renewal actions |
| expiration notices with renew as a suggested action, human approval by default | Payment authorization, spend caps, budgets and approvals |
| pricing_change with amounts in the payload | Mandates that let an agent spend within limits, with signed, revocable proofs |

1. Core notices MUST NOT carry actions that spend money. The core action list therefore has no top_up, and v0.5 does not add the proposed human-only add_funds (see Still open); update_payment_method, accept_terms and complete_verification stay human only. Reporting balances and auto-reload results is informative and stays in core.
2. The namespace x-commerce is reserved for the extension. Until it exists, vendors SHOULD give a top-up path as a link with rel billing, for a person.
3. The extension would need its own threat model: signed spending mandates, hard limits, human approval above a limit, and an audit trail. It should reuse FYI's signing, trust tiers and ack, not replace them.
4. Open: who writes it, and whether it should align with whatever agent payment standards exist by then.

## Registrations plan

FYI touches five IANA registries. The well-known URI registry is the one to be careful with: its expert told IETF 125 that he is seeing requests for attractive names from proposers with little community discussion and specs in personal GitHub repos, which consume names and lend them misleading legitimacy. So FYI registers after it has a stable spec at openfyi.org and real adopters, and uses precise names.

| Item | Registry and procedure | Plan |
|---|---|---|
| /.well-known/openfyi | Well-Known URIs (RFC 8615): Specification Required, expert review; requests filed as GitHub issues in protocol-registries/well-known-uris. RFC 8615 says names SHOULD be precise and discourages squatting on generic terms. | Use openfyi, not fyi. File at v1.0 with independent implementations. |
| application/vnd.openfyi.notice+json | Media Types (RFC 6838). The vendor tree is open to products of any producer, including non-commercial ones; the standards tree needs IETF or another recognized standards body. | Register in the vendor tree (notice and feed types) when the schema is stable. |
| FYI-Notice email header | Provisional Message Header Field Names: Expert Review (RFC 3864). | Provisional registration early; it is cheap and avoids collisions. |
| Link relation openfyi | Link Relation Types (RFC 8288): Specification Required, experts via protocol-registries/link-relations. | Until registered, use the extension relation https://openfyi.org/rel/feed, which RFC 8288 allows. |
| _openfyi DNS label | Underscored and Globally Scoped DNS Node Names (RFC 8552). | Register with the spec at v1.0. |

Sequence: now, use these names marked provisional in the spec; at v1.0 with at least three independent implementations, file the well-known URI, media types and link relation together, pointing at openfyi.org; an Internet-Draft only if the IETF route is chosen later.

## Adoption plan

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

## Implementations

Implementations are listed here when their authors say they exist. No implementation is endorsed or required.

| Implementation | Role | Status |
|---|---|---|
| Streta (https://streta.ai) | First consumer implementation (receiver) | In progress |

## Open questions

### Resolved in v0.5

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

### Resolved in v0.4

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

### Still open

1. add_funds: the review proposes a human-only add_funds action so a low-balance notice can name the step. v0.4 decided that core carries no spending actions, and add_funds names a spend even if a person performs it, so v0.5 does not add it. Options: add it as human-only like update_payment_method, or leave it to the Commerce extension and use review plus a billing link. Steward decision needed.
2. Exhaustion as a revision or a type: v0.5 uses a usage_threshold revision with payload.state exhausted, which keeps the type list stable. A dedicated type would be easier to route. Keep the revision?
3. data_handling: v0.5 puts training and retention facts on release payloads and terms_change. Should it be core on releases or only in terms_change?
4. Recommended timing: should the new timing table stay SHOULD guidance, or become conformance criteria for a future level?
5. error_signal: is a single http_status and error_code enough, or do receivers need a list (for example several codes across APIs)?
6. Directory continuity: who runs it, how it is mirrored, and what happens if openfyi.org ever lapses. Is the 7 day delay on pin changes right?
7. Trust warning wording: should the spec define fixed labels and levels so every service shows the same thing, or leave them to each service?
8. Key lapse recovery: is waiting 7 days for a re-pin, plus human approval, workable, and should the directory be allowed to corroborate it?
9. Relay: is a default depth cap of 3 right, and are the four subtypes enough (for example distributor or white-label)?
10. Misdirected reports from non-customers: is an unauthenticated, rate-limited address acceptable, and what regulatory duties does a report trigger for the vendor?
11. Registry process: is 14 days the right review window, and what is the trigger for moving from steward approval to neutral governance?
12. Commerce extension: who writes it, and when?

### Resolved in v0.3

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

### Resolved in v0.2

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

## References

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
- [AsyncAPI description of Statuspage webhooks](https://github.com/api-evangelist/statuspage/blob/main/asyncapi/statuspage-webhooks-asyncapi.yml) (github.com)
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
