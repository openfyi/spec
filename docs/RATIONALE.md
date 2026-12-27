# FYI rationale, prior art and plans

Moved out of the spec page in v0.6. Informative: none of this text is normative. The decisions behind it are logged in CHANGELOG.md.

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
10. Reuse, don't reinvent. Security details stay in CSAF and OSV, deprecation dates in HTTP headers, maintenance windows in iCalendar, the one transport in JSON Feed, with Standard Webhooks signing for the optional doorbell.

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

## Why one pipe, and why a JSON Feed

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

## Why delegation, and why monitors are not vendors (superseded for hosting by Two hosting cases; see Why a superset and a mirror instead of merging)

Status pages are the fastest path to many publishers, but most of them live on a platform's domain or a status subdomain, and the first rule of FYI is that a feed speaks for the domain it is served from. Three answers were possible: make vendors proxy the feed through their own site, trust any host under the vendor's registrable domain, or let the vendor's own domain name the host. FYI takes the third. A proxy is real work for exactly the vendors a status platform could onboard in a day. Trusting every subdomain invites takeover: a forgotten CNAME pointing at a status platform is a common way to lose a name. A pointer at the well-known, or a TXT record when the main site cannot carry a file or is down, keeps the decision with whoever controls the vendor's domain, and costs one file or one record.

The DNS record follows the habits operators already have from DKIM and DMARC: a version tag first, tag=value pairs, split strings joined, and more than one record means none. It folds in the key pin that earlier drafts already allowed at the same name, so there is one _openfyi record, not two. A URI record (RFC 7553) would fit the feed URL more neatly, but few DNS hosting panels offer it, and every one offers TXT. DNS is spoofable without DNSSEC, which is why the pointer wins when both exist, a change seen only in DNS is held for a person, and keys come from the vendor's own domain over HTTPS, or, for a vendor that cannot serve anything on its own site, from the delegated host, but only when the same DNS record pins them.

"Tied to the integration" uses the registrable domain from the Public Suffix List because that is what browsers already use to decide what one site is, and the list's private section keeps one customer of a shared host (acme.github.io) from claiming another. The list is not an IETF standard and it changes; receivers update it like any dependency, and a mistake costs a person's approval, not a silent subscription.

Credentials are held to a stricter line than public feeds. A status platform may carry the vendor's public notices, and the vendor's signature still proves they are first-party; but an API key sent to a third party is a key the vendor's customer no longer controls. So credentials go only to the vendor's own well-known or the scoped URL it names there, never to a delegated feed, even on the vendor's own subdomain, since a status subdomain is often a platform's server.

Monitors (UptimeRobot, Pingdom, StatusGator and the like) see outages first and keep reporting when the vendor's own site is down, so their reports belong in FYI. They are not the vendor, though, and a receiver that confused the two would let any monitor speak for any service. An observer therefore publishes under its own name, says which service it watched, cannot state requirements or ask for acknowledgements, and is shown as a monitor's report. What a receiver does with a monitor's report is its own policy, as with every notice; the spec's part is the label.

## Why a superset and a mirror instead of merging

The earlier hosting rules let a vendor put its public feed on a status platform and name a separate credentialed view on its own domain in scoped.url, and that view could hold only the non-public notices, so receivers merged two feeds. That made every scoped receiver run two subscriptions with two failure modes, and it split one notice's history across two places: a public incident and its account-specific follow-up came from different hosts.

Two cases replace it. A vendor that can serve anything on its own domain runs one primary feed there, at the well-known or on its API host. The primary already knows how to serve two views, public and credentialed, so the credentialed view is simply a superset: the public notices plus every notice the caller may see. Receivers follow one feed and use one code path, and scoped.url disappears. A status platform can still help in case 1, as a public mirror on separate infrastructure, so public notices stay reachable when the vendor's own systems are down, which is when incident notices matter most. A mirror is only a fallback, so receivers do not have to reconcile two live sources; they read it only while the primary is failing, and every mirror notice is also in the primary with the same id and revision, so a notice written on the status platform first is the same notice once the primary answers. Dedupe by id and revision handles the overlap.

A vendor that cannot run a primary at all, such as one whose marketing site is on a site builder, has one feed: the hosted feed on its status host, named by DNS or a pointer. It publishes public notices only. That costs it nothing it had, since scoped notices need a server that checks credentials on the vendor's own domain anyway.

The credential line stays where it was: credentials go only to the primary on the vendor's registrable domain, never to a mirror or hosted feed, even on the vendor's own subdomain.

## Receiver policy is downstream

A notice is an alert to the receiver. Some receivers will act automatically on signed notices from vendors they trust, some will triage everything for a person, and some will mix the two by vendor, type or severity. That choice belongs to whoever runs the receiver, and a format cannot make it for them. So the spec keeps one rule about automation, the one the steward decided: unsigned or unverified notices never trigger automated actions. It keeps the protections that hold whatever the policy: notice text is data, never instructions, and a task or alert created for a person is not an automated action. Beyond that, its job is to say clearly who published a notice (the vendor, a relay, an aggregator or an observer) and how far its signature checks out, through the trust tiers. Advice about what to automate lives in the Receiver Safety profile as guidance and example policies, not as rules.

## Why one change per notice

One vendor email with nine changes, two of them worth testing and buried among the other seven, is the problem in miniature. A notice that bundles changes has one severity, one deadline and one subject for things that have none in common, so a receiver cannot triage it, and the important change inherits the least important change's priority. Splitting costs the publisher nothing it does not already know, since every bundled email is assembled from separate tickets, releases and advisories. Rule 7 makes it a MUST, and same_source keeps the siblings together for anyone who wants the release view.

## Glossary: documents, channels and time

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
| One notice that is revised at milestones | Receivers deduplicate by id and get a reminder at each one. |
| Nothing; receivers track expiry themselves | Many don't. |

Recommendation: an expiration notice with milestones, revised at about 30, 7 and 1 days before (severity high, then critical in the last day if it meets the critical test), with rotate_credentials, renew or update_payment_method as the suggested action and requests_rejected (or service_paused) at expires_at.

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

## Name

Decided: FYI, for For Your Integrations. Everyone already reads FYI as information the reader decides what to do with, which is the core of the standard. Home: openfyi.org.

openfyi.org was registered on December 14, 2026 and is held by the steward, Sixteen Ventures LLC.

Names on the wire follow the registrations plan: well-known path /.well-known/openfyi, DNS label _openfyi, and link relation openfyi (the feed uses JSON Feed's own media type, application/feed+json). RFC 8615 discourages registering generic words such as fyi as well-known names, so the path uses openfyi.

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

## Relationship to existing work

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

## Registrations plan

FYI touches three IANA registries. The well-known URI registry is the one to be careful with: its expert told IETF 125 that he is seeing requests for attractive names from proposers with little community discussion and specs in personal GitHub repos, which consume names and lend them misleading legitimacy. So FYI registers after it has a stable spec at openfyi.org and real adopters, and uses precise names.

| Item | Registry and procedure | Plan |
|---|---|---|
| /.well-known/openfyi | Well-Known URIs (RFC 8615): Specification Required, expert review; requests filed as GitHub issues in protocol-registries/well-known-uris. RFC 8615 says names SHOULD be precise and discourages squatting on generic terms. | Use openfyi, not fyi. File at v1.0 with independent implementations. |
| Link relation openfyi | Link Relation Types (RFC 8288): Specification Required, experts via protocol-registries/link-relations. | Until registered, publishers send both openfyi and the extension relation https://openfyi.org/rel/feed, which RFC 8288 allows; receivers accept either. |
| _openfyi DNS label | Underscored and Globally Scoped DNS Node Names (RFC 8552): an entry for RR type TXT and the node name _openfyi, at the vendor's registrable domain. | Register with the spec at v1.0. The record format (v=openfyi1; feed; keys) is defined in the Delivery profile. |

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
