# FYI (For Your Integrations): an open standard for vendor notices to agents

*Working draft v0.4, December 14, 2026*

Working draft v0.4, December 14, 2026. Vendors publish structured, signed notices (security, maintenance, pricing, auth, releases and more) at every access level from public to one customer; receivers' agents decide what to do. Informative by default, with an optional acknowledgement loop for the rare change a vendor will enforce.

**What changed from v0.3.** Decisions from review: 180 and 90 day minimums kept; a default 72 hour observation lag; relay is the umbrella origin kind with subtypes (aggregator stays separate); public and unsigned notices and prompts are allowed but carry trust warnings, and once a vendor signs, receivers MUST reject its unsigned notices; a lightweight registry process at openfyi.org backed by a public repository; spend and top-up actions moved out of core into a stub for a future Commerce extension; a defined misdirected report; an optional vendor directory at openfyi.org that can host the severity policy; and a required severity policy link at L1. The spec is now free of any one company's name: examples use a generic agent-operated SaaS company and placeholder vendors, the operator review brief has moved off this page, and new About this spec and Implementations sections say who started it and who uses it.

## About this spec

FYI was initiated by Lincoln Murphy and is stewarded for now by Sixteen Ventures LLC, which holds openfyi.org. The intent is to move to neutral governance if adoption grows. Until then the steward approves registry changes under the process below. Contributions and independent implementations are welcome; the spec stands on its own, and no implementation, including the steward's, is privileged.

## Contents

- [About this spec](#about-this-spec)
- [Name](#name)
  - [Names considered](#names-considered)
- [Problem](#problem)
- [Design principles](#design-principles)
- [Glossary of canonical terms](#glossary-of-canonical-terms)
  - [Documents and channels](#documents-and-channels)
  - [Kinds of change (the type field)](#kinds-of-change-the-type-field)
  - [Time and obligation](#time-and-obligation)
- [From source systems to the feed](#from-source-systems-to-the-feed)
- [The notice object](#the-notice-object)
  - [Suggested action vocabulary](#suggested-action-vocabulary)
- [Types](#types)
- [Vocabularies, extensions and versioning](#vocabularies-extensions-and-versioning)
- [Registry and review process](#registry-and-review-process)
- [Severity, deadlines and requirements](#severity-deadlines-and-requirements)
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
  - [Example 2: account-scoped auth change with required ack](#example-2-account-scoped-auth-change-with-required-ack)
  - [Example 3: model release from an aggregator](#example-3-model-release-from-an-aggregator)
  - [Example 4: maintenance with optional stand-down ack](#example-4-maintenance-with-optional-stand-down-ack)
- [Conformance and JSON Schema](#conformance-and-json-schema)
- [Relationship to existing work](#relationship-to-existing-work)
- [FYI Commerce extension (future, out of core)](#fyi-commerce-extension-future-out-of-core)
- [Registrations plan](#registrations-plan)
- [Adoption plan](#adoption-plan)
- [Implementations](#implementations)
- [Open questions](#open-questions)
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
| breaking_change | The thing still exists but behaves incompatibly: a default, schema, parameter or response change. | backward-incompatible change, migration required, parameter removal | Not for removals of the whole thing. |
| security | A vulnerability, exposure, compromise or security fix that may concern receivers. | advisory, security bulletin, CVE, security update, patch | Details live in CSAF or OSV, referenced from the payload. |
| incident | Unplanned degradation or outage, ongoing or recently resolved. | outage, service disruption, degraded performance, unplanned downtime | A rate-limit bug is an incident; a rate-limit change is limit_change. |
| maintenance | Planned work during which service may be degraded or unavailable. | scheduled maintenance, planned outage, maintenance window, scheduled downtime, 'scheduled incident' (Statuspage) | Has an event_window. |
| auth_change | A change to authentication or authorization: schemes, keys, scopes, certificates, IP allowlists. | credential rotation, key migration, security requirement change | A leaked-key event is security, with rotation as a suggested action. |
| pricing_change | A change to what something costs: prices, rates, billing units, plan contents, fees. | rate change, price increase, billing change, plan change | Telephony 'rates' are prices, so they go here. |
| limit_change | A change to quotas, rate limits, usage caps or sizes. | rate limit change, quota change, throttling change | Separate from pricing because 'rate' means both. |
| expiration | Something the receiver holds expires at a known time: a credential, certificate, token, payment card, trial, contract, commitment or reserved resource. | expiring key, certificate expiry, card expiring, trial ending, renewal notice | Time-driven. Reminders are new revisions of the same notice as the date nears. |
| usage_threshold | A measured quantity crossed a stated threshold: prepaid credits or balance low, spend cap near, quota percentage reached. | low balance alert, credits running low, usage alert, budget alert, quota warning | Account-scoped. The payload carries the threshold, current value and projected exhaustion time. |
| account_status | The receiver's account changed state or needs attention: payment failed, verification or registration required, compliance hold, suspension pending or lifted. | billing issue, payment failure, KYC required, account on hold, dunning notice | Compromise is security; balances are usage_threshold. |
| terms_change | A change to terms, privacy policy, DPA, acceptable use or subprocessors. | ToS update, policy update, subprocessor notice, legal notice | Accepting terms is never automated (see actions). |
| release | Something new is available: a version, model, SDK, API version, feature, region or integration. | new version, launch, GA, new model, model release, feature announcement | subject.kind says what was released. A new model is release with subject.kind model. |
| announcement | Anything else worth telling receivers: events, company news, roadmap notes. | news, update, FYI | The catch-all. Receivers usually just digest it. |
| retraction | Withdraws an earlier notice that was wrong or should not have been published. | correction, withdrawn notice | A fix to a valid notice is a new revision, not a retraction. |

Subject kinds: certificate, token, payment_method, balance, quota, trial, subscription, contract, phone_number, domain (new in v0.3), plus model, api, api_version, endpoint, sdk, feature, product, plan, region, credential, document, other. Type says what kind of change; subject.kind says what thing changed. This replaces v0.1's separate new_version, model_release, model_retirement, feature and sunset types. Extension types use x-DOMAIN/NAME with a base_type, as in v0.1.

### Time and obligation

| FYI term | Meaning in FYI | Also called |
|---|---|---|
| effective_at | When the change itself happens. | effective date, go-live, enforcement date, sunset date |
| event_window | The span of time something is happening, for maintenance and incidents. | maintenance window, outage window, downtime window |
| action_window | When the receiver should (soft) or must (hard) act. Separate from effective_at. | deadline, migrate-by date, notice period, grace period |
| severity | How much it matters to a typical affected receiver who does nothing. | priority, impact, criticality |
| requirement | Whether the vendor will enforce something, and what happens if not. | mandatory, action required, compliance requirement |
| ack | An optional message from receiver to vendor reporting what it did. | acknowledgement, receipt, confirmation, attestation |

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

Core fields below; v0.1 fields not listed keep their v0.1 meaning (affects, milestones, links, payload, supersedes, expires_at). The full abridged JSON Schema is in the conformance section.

| Field | Req | Meaning |
|---|---|---|
| fyi | MUST | Spec version, "0.4". |
| id, revision | MUST | Stable id within the vendor; integer revision that increases with every change. |
| vendor | MUST | id is the vendor's domain, which keys and feeds are anchored to. |
| origin | MUST | kind: vendor, aggregator, relay or consumer_extracted. Aggregators add publisher, on_behalf_of and derived_from. Relays add subtype and relayed_from. See Origin kinds. |
| type, subject | MUST, SHOULD | Canonical type from the glossary; subject.kind and subject.id name the thing. |
| severity | MUST | info, low, medium, high, critical. |
| scope | MUST | Who the notice is for and who may read it. See audience and access scoping. |
| title, summary | MUST | Plain text, 120 and 1000 characters at most. Third person, declarative, no markup, no URLs. |
| lang, localized | SHOULD, MAY | lang defaults to en. localized maps language tags to title and summary. |
| effective_at, event_window, action_window | SHOULD where relevant | When it happens, how long it lasts, and when to act (hard or soft). |
| requirement | SHOULD | level none, recommended or required; for required, consequence and consequence_at. |
| suggested_actions | MAY | Up to 5 actions from a fixed vocabulary with typed params. The safe thing for a naive receiver to act on. |
| suggested_consideration | MAY | Plain text, 280 characters at most. A hint for people. |
| ack | MAY | mode none (default), optional or required, with endpoint, due_by, statuses and proof. |
| agent_brief | MAY | Signed, opt-in text written for a receiver's agent. Off unless the receiver allows that vendor. See prompt injection. |
| related | MAY | rel same_source, refines, follows, caused_by, see_also. |
| source | MAY | Which internal system produced it. |
| signature | MUST at L1+ | Detached JWS over the canonical notice. |

### Suggested action vocabulary

| Action | Typical params | Notes |
|---|---|---|
| review | none | Have a person or agent read it. The default for anything unmatched. |
| evaluate | subject, compare_with | Test a new model, version or feature against what is in use. |
| update_cost_model | from_payload | Apply new prices from a pricing_change payload. |
| rotate_credentials | from, to | Create new credentials and move to them. |
| migrate | from, to | Move off something deprecated or removed to its replacement. |
| upgrade_dependency | package, min_version | Upgrade an SDK or library. |
| update_configuration | setting, value | Change a setting the vendor names. Values are typed, never free text. |
| pause_changes | components, from, to | Freeze deploys or changes during a window. |
| notify_end_users | audience | Pass something on to the receiver's own customers. |
| renew | subject | Renew an expiring credential, certificate or contract. |
| update_payment_method | none | Human only. |
| complete_verification | requirement | Human only. Identity, business or registration checks. |
| accept_terms | document | Human only. Receivers MUST NOT automate it. |
| contact_vendor | channel | Human only. |
| none | none | Explicitly nothing to do. |

## Types

The type list is the glossary's kinds of change: security, incident, maintenance, deprecation, end_of_support, removal, breaking_change, auth_change, pricing_change, limit_change, terms_change, expiration, usage_threshold, account_status, release, announcement, retraction. Rules: one notice, one type. When a change is two things (a removal that is also a breaking change), publish the type that matters most to receivers and link a second notice. Receivers that do not recognize an extension type MUST route it as its base_type.

| Type | Payload members (recommended) |
|---|---|
| security | advisory_refs (CSAF document URLs, OSV ids, CVE ids), cvss, fixed_in, exploited |
| incident | impact, started_at, resolved_at, components, statuspage_status |
| maintenance | impact (none, degraded, downtime), expected_disruption_minutes, ics_uid |
| deprecation, end_of_support, removal | replacement, removal_at, behavior_after |
| breaking_change | surface, before, after, opt_in_until |
| auth_change | change, old_scheme, new_scheme, credential_rotation_involved |
| pricing_change | direction, items [sku, unit, currency, old, new] |
| limit_change | items [limit, unit, old, new] |
| terms_change | document, version, acceptance_required |
| expiration | expires_at, renewable, renew_link_rel, reminder (30d, 7d, 1d) |
| usage_threshold | metric, unit, threshold, current, projected_exhaustion_at, estimate (true or false). Informative subscription arguments a receiver may set: metric, at (a value), unit, direction (below or above) and lead_time (an ISO 8601 duration before projected exhaustion). They only change when a notice is sent; they never trigger an action. |
| account_status | status (payment_failed, verification_required, on_hold, suspension_pending, restored), reason_code |
| release | version, predecessor, modalities, context_window, pricing (for models), availability |
| retraction | retracts, reason |

## Vocabularies, extensions and versioning

Every list in FYI will grow: new kinds of change, new actions, new consequences, new scope dimensions. The rule for all of them is the same, so receivers never break when a vendor uses a value they have not seen.

| Vocabulary | Field | Fallback for an unknown value |
|---|---|---|
| Types | type | base_type if given, else announcement |
| Subject kinds | subject.kind | other |
| Suggested actions | suggested_actions[].action | base if given, else review |
| Consequences | requirement.consequence | other, which receivers treat as high risk |
| Scope visibility | scope.visibility | Treat as account: private to the receiver, never re-shared |
| Segment dimensions, resource kinds, roles | scope.* | Keep the id; ignore the criterion |
| Ack statuses | ack status | Vendor records it as acknowledged |
| Proof methods, observed signals | ack.proof | Unsupported; fall back to another listed method |
| Link relations | links[].rel | see_also |
| Severity | severity | Closed list. No extensions, so it stays comparable. |

1. Registry. Each vocabulary is a file in the spec repository (registry/types.json, registry/actions.json and so on). Each entry has value, definition, status (provisional, active or deprecated), added_in, and fallback.
2. Extensions. Anyone can use a value of the form x-DOMAIN/NAME at once, with an inline fallback: base_type for types, base for every other vocabulary. Example: type x-telephony.example/number_porting with base_type account_status.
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

| Field | Values | Rule |
|---|---|---|
| action_window.kind | hard, soft | hard means the vendor's stated consequence follows if the receiver has not acted by closes_at. soft means it is advice. |
| requirement.level | none, recommended, required | required MUST name a consequence and consequence_at. Vendors MUST NOT apply a consequence earlier than consequence_at, except for critical security notices that say so. |
| requirement.consequence | requests_rejected, access_suspended, service_paused, feature_unavailable, degraded_service, price_applies, overage_charged, resource_released, data_deleted, other, none | A registered vocabulary so receivers can rank risk without reading prose. |

Everything outside required notices stays a recommendation. Required notices are still information: they tell the receiver what the vendor will do. Whether to comply, and how, is the receiver's decision.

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

Recommendation: usage_threshold notices carry metric, threshold, current value and projected_exhaustion_at with estimate true, and service_paused as the consequence. Vendors keep their default thresholds. Receivers MAY ask for their own through webhook or MCP Events subscription arguments, using the informative names in the usage_threshold row below. Buying credits or topping up automatically is spending, which is outside the core spec; see the FYI Commerce extension stub.

### 5. A price applies unless you act

A free tier ends and usage moves to a paid plan, or overage charges begin.

| Option | Trade-off |
|---|---|
| Treat like any required notice | Consistent, but money changes deserve care. |
| Require longer notice for money | Protects receivers; vendors may already have contract terms. |
| Defer to the contract | Correct legally, but receivers can't see the contract. |

Recommendation: FYI never shortens contractual or legal notice. price_applies and overage_charged consequences SHOULD give at least one full billing cycle and MUST carry amounts in the payload. Do not cap the consequence list; keep it a registered vocabulary, and data_deleted SHOULD carry the longest notice plus an export link.

## Audience and access scoping

Introduced in v0.2. Real notices range from 'we launched a model' (anyone may read) to 'your two keys still use the old secret' (one account, one set of keys). One standard covers them all with two ideas: a scope field on every notice, and one authenticated feed per vendor that returns exactly the notices the caller may see.

### Scope levels

| Visibility | Who can read | Auth | Example |
|---|---|---|---|
| public | Anyone, including status-page subscribers and prospects. | None | A model release, a public incident, a general deprecation. |
| customers | Every authenticated customer. | Customer credential | A pricing change for all plans, a terms change. |
| segment | Customers matching stated criteria (a cohort). | Customer credential; vendor checks membership | Pay-as-you-go plan in the US; EU data residency; accounts on API v1. |
| account | One customer account, optionally narrowed to resources (API keys, projects, environments, phone numbers, deployments). | Credential for that account | Two of your keys still use the old auth scheme. |
| partner | Resellers, marketplaces, integrators and MSPs, about their own customers or about the partner program. | Partner credential | A change partners must relay; a sub-account's pending enforcement. |

### Other dimensions

| Dimension | Field | Why |
|---|---|---|
| Segment criteria | scope.segments: [{dimension, value}] with dimension plan, region, data_residency, product, api_version, sdk_version, usage_tier, contract, feature_flag or x-custom | Describes who is in the cohort without listing anyone. |
| Resources | scope.resources: [{kind, id}] with kind api_key, project, environment, phone_number, deployment, model_endpoint | Lets one account get precise notices, such as one key or the production environment only. |
| Role | scope.roles: technical, billing, security, legal, admin | Who in the receiving organization it concerns. Orthogonal to visibility; vendors already route email by contact role. |
| End-user relay | scope.relay: {to: end_users, permitted: true} | The receiver may need to tell its own customers, as with number changes in telephony. |
| Partner relay | scope.relay: {to: sub_accounts, permitted: true} | A partner passes a notice to the accounts it manages, with on_behalf_of_account set. |

Out of scope: internal notices for the vendor's own staff. Nothing stops a vendor from using the format internally, but internal notices MUST NOT appear in any external feed.

### Endpoints and authentication

1. Public feed at /.well-known/openfyi, no authentication. It contains only public notices.
2. One scoped feed per vendor, named in the public feed's scoped_feed field. It returns every notice the caller may see: public, customers, matching segments, its account and resources, or its partner scope. One endpoint filtered by identity means receivers never need to know which cohorts exist, and cohort membership is never enumerated anywhere.
3. Authentication SHOULD reuse the vendor's existing API credentials, so adoption costs nothing new. Vendors SHOULD also offer OAuth 2.0 client credentials with a read-only fyi:read scope, plus fyi:ack for acknowledgements, so the agent that reads notices does not hold a credential that can do anything else. Vendors MAY require mutual TLS or certificate-bound tokens (RFC 8705) for high-assurance customers.
4. Pushed scoped notices go only to endpoints registered by that account (webhooks), to that account's contacts for the stated roles (email), or to an authenticated MCP Events subscription.
5. Aggregators may republish public notices freely. They may relay scoped notices only when the receiver has delegated read access to them (for example through OAuth), and MUST keep the vendor's signature intact.

### Privacy, binding and encryption

1. Account and resource ids in scope are opaque ids the vendor already uses with that customer, never names or emails.
2. Segment descriptions MUST NOT reveal sensitive facts about members. 'Accounts on API v1' is fine; 'accounts affected by the breach' belongs in account-level notices.
3. Audience binding: scope is inside the signed bytes. A receiver MUST check that an account-scoped notice names its own account, so a notice cannot be replayed to another customer or presented as public.
4. Scoped notices travel over authenticated TLS. When one is carried somewhere less private (an email attachment, an aggregator's store), vendors MAY encrypt it as JWE to a key the receiver registered. Whether to make this a SHOULD is an open question.
5. Notices MUST NOT contain secrets: no credentials, tokens, one-time links or personal data beyond opaque ids.

### Customer and cohort identifiers

Yes, the v0.2 question was about customer segments (cohorts). The rule is now simple and checkable:

1. A notice with visibility account MUST carry scope.account, the customer identifier. One with resources MUST give each resource's kind and id.
2. A notice with visibility segment MUST carry scope.segment_id, an identifier for the cohort (for example enterprise-2027 for Enterprise customers). It SHOULD also carry the criteria in scope.segments.
3. Identifiers are free-form strings. The spec RECOMMENDS that they come from the vendor's system of record (CRM, billing, identity) and says which in id_source. Beyond that, how vendors build them is out of scope.
4. Targeting is the vendor's responsibility. The spec cannot check that a notice went to the right customer, any more than an email provider is blamed for a message sent to the wrong client. What the spec adds: the identifier is inside the signature, receivers check that scope.account is their own, and a receiver that gets someone else's notice SHOULD discard it and report it as misdirected, without echoing its content (see Misdirected notices).
5. Segment descriptions SHOULD NOT reveal sensitive facts about members.

### How scoped and public notices relate

A scoped notice can refine a public one. The public notice says 'the account secret stops working on Mar 1'; the account notice says 'these two keys of yours still use it' and links to the public one with related rel refines. Receivers merge them: the public notice gives context, the scoped one says it applies here. A vendor that never builds scoping still publishes the public notice, and receivers match it against their own inventory.

### Origin kinds and relay

Four origin kinds say who is publishing a notice and what relationship they have to the receiver. vendor: the party that owns the thing that changed. relay: a party in the customer's chain that holds the upstream vendor relationship on the receiver's behalf and passes the notice on. aggregator: a third party that republishes vendors' notices without any relationship to the receiver's account. consumer_extracted: structured by the receiver itself from unstructured input.

Decision: relay is the umbrella with an extensible subtype, and aggregator stays separate. The deciding difference is accountability. A relay is a vendor to its customer (the receiver trusts it for its own service and its account-scoped facts, and the notice is re-scoped to that customer's account), while an aggregator is only a reader of other people's feeds, so its notices stay public-scope, carry on_behalf_of, and never speak for the receiver's account. Folding aggregators into relay would blur which of the two can say 'this affects your account'.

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
2. The relayer publishes its own notice with origin kind relay, a subtype, and relayed_from (vendor, id, revision), embeds the upstream signed notice unchanged, re-scopes it to its own affected customer, and signs the whole thing with its own key.
3. The relayer may set its own severity and add its own facts (which projects are affected); it MUST NOT alter the embedded original.
4. If relay is not permitted, the relayer writes its own notice about the impact on its service, without embedding.
5. Receivers trust the relayer as their vendor, and can verify the original against the upstream vendor's published keys. A relay of a relay is allowed; each hop embeds and signs, and receivers MAY cap the depth they accept.

### Delegated access for aggregators

Open banking is the precedent. Finance apps used to scrape bank sites with the customer's password; they moved to OAuth, where the customer signs in at the bank and the app gets a limited, revocable token. Plaid requires OAuth support for institutions that use it, and offers a Permissions Manager API that shows which apps a customer has connected. In the US, the CFPB recognized the Financial Data Exchange (FDX) as a standard-setting body in January 2025; FDX standards define how data providers, recipients and aggregators handle authorization. FYI follows the same path.

1. Vendors that offer scoped feeds SHOULD support the OAuth 2.0 authorization code flow with PKCE, so a customer can grant an aggregator the fyi:read scope at the vendor's own sign-in page. The aggregator never holds the customer's API keys.
2. Vendors MAY support Rich Authorization Requests (RFC 9396) to narrow a grant, for example to certain products or types: authorization_details type openfyi_notices with types and products.
3. Aggregators SHOULD NOT receive fyi:ack. Acknowledging a required notice is the customer's act.
4. Tokens are revocable by the customer at the vendor, and vendors SHOULD list active grants to the customer.
5. Aggregators MUST keep vendor signatures and scope intact and MUST NOT expose one customer's scoped notices to another. A chain of services can use OAuth Token Exchange (RFC 8693) instead of passing tokens along.

### Burden on vendors

Scoping is the most expensive part for a vendor, so it is optional. A vendor can publish public notices only, and receivers trust and match them as far as they choose. Scoped notices are where demand will come from: receivers already distrust scraped and unsigned sources, and a signed first-party feed that knows which of your keys are affected is worth more than any aggregator's guess. That is the pull that should move vendors from L0 to L3. Trust warnings add push from the other side: an unsigned feed shows up labeled as such in directories, aggregators and receiver dashboards, and vendors who care about being believed will sign.

## Acknowledgement and proof of fix

Most notices need no reply. A notice asks for one with ack.mode optional or required. Optional is useful for maintenance, where receivers can say they will stand down so the vendor can plan. Required is for the rare change a vendor will enforce: it wants to know who is ready before it cuts anything off, and receivers want a record that they acted.

Sequence:

- Vendor → Receiver agent: auth_change, required, ack required, proof: observed + verification_call
- Receiver agent ⇢ Vendor: ack: received
- Note (Receiver agent): Receiver policy opens a task; a person approves the rotation
- Receiver agent → Receiver's person: task: rotate credentials by Feb 15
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
| applied | The receiver says the change is done. With proof when the notice asks for it. |
| deferred | Will act later; carries until. |
| misdirected | The notice names another customer or cohort. The receiver discards it and reports it, with no content echoed. See Misdirected notices. |
| not_applicable | Does not apply to this receiver. |
| declined | The receiver chooses not to act. Allowed: it is the receiver's decision. |
| needs_help | Blocked; wants the vendor to get in touch. |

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
  "fyi": "0.4",
  "notice_id": "2026-12-14-auth-scoped-keys-acct-7Q2",
  "revision": 1,
  "digest": "sha256:Xq3...",
  "status": "misdirected",
  "reason": "account_mismatch",
  "received_via": "email",
  "at": "2027-01-08T19:02:11Z"
}
```

1. What the receiver sends: the notice id, revision, the notice digest, a reason (account_mismatch, segment_mismatch, unknown_recipient or other) and how it arrived. It MUST NOT include the notice's title, summary, payload, the other customer's identifier, or any quote. The id and digest are enough for the vendor to find exactly what was sent.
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

Recommendation: proof.method observed names a signal from this registered list, a condition, a lookback, and an observation lag. The default lag is 72 hours (the time after a change before the vendor treats the signal as settled), and a notice MAY override it with proof.observation_lag as an ISO 8601 duration. Vendors report per resource with AWS-style statuses (pending, resolved, unknown) and last_seen times, through GET on the ack endpoint. Receivers should remember that observation proves what traffic did, not that every rarely run code path is fixed.

### Ack message

POST to ack.endpoint with the same credential (fyi:ack scope) and an Idempotency-Key header. The account comes from the credential. note is optional plain text, at most 280 characters, and the vendor MUST treat it as untrusted too. Vendors MAY offer GET on the endpoint with a notice id to show their current view, including what they observe.

```json
{
  "fyi": "0.4",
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
  "recorded_at": "2027-01-08T19:02:12Z",
  "proof_state": "verified",
  "observed": {
    "signal": "auth_scheme",
    "value": "basic-account-secret",
    "last_seen": "2027-01-08T18:40:03Z"
  },
  "receipt": {
    "alg": "EdDSA",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZERTQSJ9..<vendor-signed-receipt>"
  }
}
```

Rules: acks are optional unless mode is required; a receiver MAY ignore an optional ack request. Ack data is about the receiver's behavior, so vendors MUST NOT share it with third parties or use it for anything beyond the notice. A receiver's agent SHOULD send received and acknowledged automatically, but applied with proof SHOULD follow the receiver's own approval rules.

## Discovery and delivery

Discovery is unchanged in shape from v0.1 under the new name: the public feed at /.well-known/openfyi names the key set, the scoped feed and push options. API responses carry a Link header with rel openfyi. Vendors that publish releases.json list the feed there, and a DNS TXT record at _openfyi can point to a feed hosted elsewhere and pin a key fingerprint.

```text
GET /.well-known/openfyi HTTP/1.1          (public feed, no auth)

{
  "fyi": "0.4",
  "vendor": { "id": "telephony.example", "name": "Example Telephony Co" },
  "keys": "https://telephony.example/.well-known/openfyi-keys",
  "signing": { "state": "signed", "since": "2026-12-01" },
  "misdirected_report": "https://telephony.example/fyi/v0/misdirected",
  "severity_policy": "https://openfyi.org/v/telephony.example/severity",
  "scoped_feed": { "href": "https://api.telephony.example/fyi/v0/notices",
                   "auth": ["api_key", "oauth2_client_credentials"], "oauth_scopes": ["fyi:read", "fyi:ack"] },
  "push": { "webhooks": "https://telephony.example/docs/fyi-webhooks", "mcp_events": "fyi.notice" },
  "notices": [ ...public notices, newest first... ],
  "next": null
}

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
Subject: Changes to your voice rates and API authentication
DKIM-Signature: v=1; d=telephony.example; h=from:subject:date:fyi-notice; ...
FYI-Notice: <https://telephony.example/fyi/n/2026-12-14-voice-rates-us>; id="2026-12-14-voice-rates-us"; rev=1; sha256="<digest>"
FYI-Notice: <https://api.telephony.example/fyi/v0/notices/2026-12-14-auth-scoped-keys-acct-7Q2>; id="2026-12-14-auth-scoped-keys-acct-7Q2"; rev=1; auth; sha256="<digest>"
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
5. **No FYI part?.** Extract a notice from the prose if you want, label it consumer_extracted, and never let it trigger actions on its own.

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
2. Each FYI-Notice header carries sha256, the SHA-256 digest of the canonical notice, and the header MUST be covered by DKIM. That ties the attachment to the sending domain, while the JWS ties it to the vendor's notice key and survives forwarding, which often breaks DKIM.
3. The header URL is the authoritative copy. For scoped notices receivers SHOULD fetch it over HTTPS (with their credential) and compare digests; on a mismatch, use the fetched copy and flag the email.
4. Encryption is optional (MAY), as JWE to a key the receiver registered. If used, the vendor MUST sign first, then encrypt: encrypting to a receiver's public key proves nothing about the sender, since anyone with that public key can encrypt.

```text
FYI-Notice: <https://api.telephony.example/fyi/v0/notices/2026-12-14-auth-scoped-keys-acct-7Q2>;
  id="2026-12-14-auth-scoped-keys-acct-7Q2"; rev=1; auth; sha256="Xq3...base64url..."
```

## Integrity

Unchanged from v0.1 except for scope binding: per-notice detached JWS with EdDSA (Ed25519) over the JCS-canonicalized notice (RFC 7515, 7797, 8785); a JWK Set at /.well-known/openfyi-keys on the vendor's domain; revisions monotonic per id; webhook timestamps within 5 minutes; retractions are signed notices. New in v0.3: relayed notices embed the upstream signed notice and are signed by the relayer; emailed notices add a DKIM-covered digest (see Email). From v0.2: aggregator notices are signed with the aggregator's own key and keep the vendor's original signature inside when one exists; scope is part of the signed bytes; ack receipts are signed with the vendor key. Trust tiers are defined in the next section.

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

1. A feed advertises signing: {state, since, keys}. A receiver that has ever verified a signature from vendor.id, or sees state signed, MUST pin that vendor as signing, and MUST reject unsigned notices that claim that vendor.id. Rejected means: not accepted as a notice, kept only as an unverified security event for a person.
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
3. Declarative voice. Free text is third person and describes; it MUST NOT address the reader as an agent or model, use imperatives aimed at the reader, or mention prompts, instructions or tools. The validator lints for this.
4. Actions as enums. suggested_actions comes from a fixed vocabulary with typed params, no prose. A naive receiver that maps enums to handlers can be made to do only things on that list, with parameters it can validate. accept_terms and contact_vendor are marked human only.
5. Signature-gated trust. By default only verified notices may trigger automated actions in a conforming receiver. Unsigned and public-only notices are allowed on the wire, but receivers MUST NOT trust them implicitly: they go to a digest unless the receiver has explicitly allowed that vendor (see Trust model and warnings).
6. agent_brief is the only place for instructions. A vendor that legitimately wants to give a receiver's agent a prompt (migration steps, an evaluation setup, a config example) puts it in agent_brief: signed by default (unsigned or public-scope briefs are allowed, but are off unless the receiver grants them explicitly and they always show a strong warning), at most 4000 characters, with a purpose from a fixed list, and tied to a suggested action. Instruction-like text anywhere else is a conformance failure.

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

```yaml
# Example receiver policy for an agent-operated SaaS company (illustrative; each receiver writes its own)
trust:
  act_on: [verified_vendor, verified_aggregator]   # unsigned or unverified -> digest only
  agent_brief: { allow_from: [] }                  # off for every vendor until opted in
rules:
  - name: new-model-in-our-class
    match: { type: release, subject.kind: model, payload.modalities.input: { includes: text },
             payload.context_window: { gte: 128000 }, payload.pricing.output_per_mtok: { lte: 15 } }
    do: [ { task: eval-agent, run: eval-suite-50 }, { digest: daily } ]
  - name: host-maintenance-stand-down
    match: { type: maintenance, vendor: host.example, affects.components: { overlaps: [deploy-api] } }
    do: [ { deploy_freeze: { from: event_window.start - 30m, to: event_window.end } }, { ack: standing_down } ]
  - name: telephony-pricing
    match: { type: pricing_change, vendor: telephony.example }
    do: [ { cost_model: update_from_payload }, { notify: owner } ]
  - name: telephony-auth
    match: { type: auth_change, vendor: telephony.example }
    do: [ { task: ops-agent, title: rotate credentials, due: action_window.closes_at - 14d },
          { notify: owner, priority: high }, { ack: [acknowledged, applied] } ]
  - name: default
    match: { severity: [high, critical] }
    do: [ { notify: owner } ]
```

## Full examples

All values are placeholders. Examples 1 and 2 show how one telephony email with two changes becomes two notices. Example 2 is account-scoped with a required ack and proof of fix; its ack request and response are in the acknowledgement section.

### Example 1: pricing change for a cohort

```json
{
  "fyi": "0.4",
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
  "ack": {
    "mode": "none"
  },
  "published_at": "2026-12-14T17:30:00Z",
  "updated_at": "2026-12-14T17:30:00Z",
  "related": [
    {
      "rel": "same_source",
      "id": "2026-12-14-auth-scoped-keys"
    }
  ],
  "source": {
    "system": "jira"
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
    "jws": "eyJhbGciOiJFZERTQSJ9..<detached-signature>"
  }
}
```

### Example 2: account-scoped auth change with required ack

```json
{
  "fyi": "0.4",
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
  "title": "Two of your API keys still use the account secret, which stops working Mar 1, 2027",
  "summary": "Requests authenticated with the account-wide secret will be rejected after the enforcement date. In the last 7 days, 2 of your keys sent such requests.",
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
  "effective_at": "2027-03-01T00:00:00Z",
  "action_window": {
    "opens_at": "2026-12-14T17:30:00Z",
    "closes_at": "2027-03-01T00:00:00Z",
    "kind": "hard"
  },
  "requirement": {
    "level": "required",
    "consequence": "requests_rejected",
    "consequence_at": "2027-03-01T00:00:00Z"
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
  "ack": {
    "mode": "required",
    "endpoint": "https://api.telephony.example/fyi/v0/acks",
    "due_by": "2027-02-15T00:00:00Z",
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
      ]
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
    "jws": "eyJhbGciOiJFZERTQSJ9..<detached-signature>"
  }
}
```

### Example 3: model release from an aggregator

```json
{
  "fyi": "0.4",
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
  "summary": "A general-purpose text and image model from the Acme family is available through the gateway.",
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
        "compare_with": "acme/acme-pro-1"
      }
    }
  ],
  "ack": {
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
        "image"
      ],
      "output": [
        "text"
      ]
    },
    "context_window": 200000,
    "pricing": {
      "currency": "USD",
      "input_per_mtok": "2.50",
      "output_per_mtok": "10.00"
    }
  },
  "signature": {
    "alg": "EdDSA",
    "kid": "gw-2026-11",
    "jws": "eyJhbGciOiJFZERTQSJ9..<aggregator-signature>"
  }
}
```

### Example 4: maintenance with optional stand-down ack

```json
{
  "fyi": "0.4",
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
        "from": "event_window.start",
        "to": "event_window.end"
      }
    }
  ],
  "ack": {
    "mode": "optional",
    "endpoint": "https://api.host.example/fyi/v0/acks",
    "statuses": [
      "standing_down",
      "not_applicable"
    ]
  },
  "published_at": "2026-12-14T20:00:00Z",
  "updated_at": "2026-12-15T02:00:00Z",
  "supersedes": [],
  "links": [
    {
      "rel": "calendar",
      "href": "https://status.host.example/maintenance/mw-2027-01-12-us-east.ics"
    }
  ],
  "payload": {
    "impact": "degraded",
    "expected_disruption_minutes": 20
  },
  "signature": {
    "alg": "EdDSA",
    "kid": "2026-10",
    "jws": "eyJhbGciOiJFZERTQSJ9..<detached-signature>"
  }
}
```

## Conformance and JSON Schema

| Level | Publisher does | Typical effort |
|---|---|---|
| L0 Public | Serves /.well-known/openfyi with valid public notices. Unsigned notices are valid at L0; receivers and directories label them with a trust warning. | A script over a changelog or status page, or a coding agent given this spec. |
| L1 Signed | L0 plus signatures, a key set, the signing state in the feed, and a severity_policy link (own page or directory-hosted). | Generate a key; add a signing step; register or write a short severity policy. |
| L2 Pushed | L1 plus webhooks, email headers and parts, or MCP Events. | Hook into existing email and webhook systems. |
| L3 Scoped | L2 plus the authenticated scoped feed. | Map existing account, plan and key data to scope. |
| L4 Ack | L3 plus the ack endpoint and at least one proof method. Needed only to publish required notices with ack required. Includes misdirected reports. | An endpoint plus the traffic signal the vendor already logs. |

| Receiver profile | Receiver does |
|---|---|
| R0 Reader | Verifies, deduplicates, shows each notice with its trust tier and warnings, and digests notices for a person. |
| R1 Policy | R0 plus automated actions on structured fields, following FYI-RSP. |
| R2 Ack | R1 plus acknowledgements and proof flows. |

Built for coding agents: the repository will hold the JSON Schema, every example on this page as a test vector, a set of invalid and malicious notices the validator must reject, and a short implementation brief a coding agent can follow end to end. Abridged schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://openfyi.org/schema/0.4/notice.json",
  "title": "FYI notice (v0.4 draft, abridged)",
  "type": "object",
  "required": [
    "fyi",
    "id",
    "revision",
    "vendor",
    "origin",
    "type",
    "severity",
    "scope",
    "title",
    "summary",
    "published_at",
    "updated_at"
  ],
  "additionalProperties": true,
  "properties": {
    "fyi": {
      "const": "0.4"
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
          "enum": [
            "vendor",
            "aggregator",
            "relay",
            "consumer_extracted"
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
              "pattern": "^x-[a-z0-9.-]+/[a-z0-9_]+$"
            }
          ]
        },
        "relayed_from": {
          "type": "object",
          "properties": {
            "vendor": {
              "type": "string"
            },
            "id": {
              "type": "string"
            },
            "revision": {
              "type": "integer"
            }
          }
        },
        "publisher": {
          "type": "string"
        },
        "on_behalf_of": {
          "type": "string"
        },
        "derived_from": {
          "type": "string",
          "format": "uri"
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
          "pattern": "^x-[a-z0-9.-]+/[a-z0-9_]+$"
        }
      ]
    },
    "subject": {
      "type": "object",
      "properties": {
        "kind": {
          "enum": [
            "model",
            "api",
            "api_version",
            "endpoint",
            "sdk",
            "feature",
            "product",
            "plan",
            "region",
            "credential",
            "certificate",
            "token",
            "payment_method",
            "balance",
            "quota",
            "trial",
            "subscription",
            "contract",
            "phone_number",
            "domain",
            "document",
            "other"
          ]
        },
        "id": {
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
      "enum": [
        "planned",
        "active",
        "resolved",
        "completed",
        "cancelled"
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
      "default": "en"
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
      "properties": {
        "opens_at": {
          "format": "date-time"
        },
        "closes_at": {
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
      "properties": {
        "level": {
          "enum": [
            "none",
            "recommended",
            "required"
          ]
        },
        "consequence": {
          "enum": [
            "none",
            "requests_rejected",
            "access_suspended",
            "feature_unavailable",
            "degraded_service",
            "price_applies",
            "data_deleted",
            "service_paused",
            "overage_charged",
            "resource_released",
            "other"
          ]
        },
        "consequence_at": {
          "format": "date-time"
        },
        "exception": {
          "enum": [
            "security"
          ]
        }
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
            "enum": [
              "review",
              "evaluate",
              "update_cost_model",
              "rotate_credentials",
              "migrate",
              "upgrade_dependency",
              "update_configuration",
              "pause_changes",
              "notify_end_users",
              "renew",
              "update_payment_method",
              "complete_verification",
              "accept_terms",
              "contact_vendor",
              "none"
            ]
          },
          "params": {
            "type": "object"
          }
        }
      }
    },
    "ack": {
      "type": "object",
      "properties": {
        "mode": {
          "enum": [
            "none",
            "optional",
            "required"
          ]
        },
        "endpoint": {
          "format": "uri"
        },
        "due_by": {
          "format": "date-time"
        },
        "statuses": {
          "type": "array"
        },
        "proof": {
          "type": "object"
        }
      }
    },
    "agent_brief": {
      "type": "object",
      "required": [
        "purpose",
        "text"
      ],
      "properties": {
        "purpose": {
          "enum": [
            "migration_steps",
            "evaluation_setup",
            "configuration_example"
          ]
        },
        "text": {
          "type": "string",
          "maxLength": 4000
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
    "payload": {
      "type": "object"
    },
    "signature": {
      "type": "object",
      "required": [
        "alg",
        "kid",
        "jws"
      ]
    }
  },
  "$defs": {
    "plain_text": {
      "type": "string",
      "description": "NFC Unicode. No control, zero-width or bidi-override characters, no markup, no URLs."
    },
    "window": {
      "type": "object",
      "required": [
        "start",
        "end"
      ],
      "properties": {
        "start": {
          "format": "date-time"
        },
        "end": {
          "format": "date-time"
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
          "enum": [
            "public",
            "customers",
            "segment",
            "account",
            "partner"
          ]
        },
        "segment_id": {
          "type": "string",
          "description": "REQUIRED when visibility is segment"
        },
        "id_source": {
          "enum": [
            "crm",
            "billing",
            "identity",
            "other"
          ]
        },
        "segments": {
          "type": "array"
        },
        "account": {
          "type": "string"
        },
        "resources": {
          "type": "array"
        },
        "roles": {
          "type": "array",
          "items": {
            "enum": [
              "technical",
              "billing",
              "security",
              "legal",
              "admin"
            ]
          }
        },
        "relay": {
          "type": "object"
        }
      }
    }
  }
}
```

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

1. Core notices MUST NOT carry actions that spend money. The core action list therefore has no top_up; update_payment_method, accept_terms and complete_verification stay human only.
2. The namespace x-commerce is reserved for the extension. Until it exists, vendors SHOULD describe a top-up path in links, for a person.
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

1. **Publish the spec.** v0.2 in a public repo with an open license, JSON Schema, test vectors, FYI-RSP, and an implementation brief for coding agents. openfyi.org when registered.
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

1. Directory continuity: who runs it, how it is mirrored, and what happens if openfyi.org ever lapses. Is the 7 day delay on pin changes right?
2. Trust warning wording: should the spec define fixed labels and levels so every service shows the same thing, or leave them to each service?
3. Key lapse recovery: is waiting 7 days for a re-pin, plus human approval, workable, and should the directory be allowed to corroborate it?
4. Relay: should chain depth be capped, and are the four subtypes enough (for example distributor or white-label)?
5. Misdirected reports from non-customers: is an unauthenticated, rate-limited address acceptable, and what regulatory duties does a report trigger for the vendor?
6. Registry process: is 14 days the right review window, and what is the trigger for moving from steward approval to neutral governance?
7. Observation lag: should some signals (for example TLS version) have shorter defaults than 72 hours?
8. Commerce extension: who writes it, and when?
9. Outside review: the operators' own view of this draft is still to come, and may change the type and action vocabularies.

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
