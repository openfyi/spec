# FYI changelog and decisions log

Moved out of the spec page in v0.6. The current spec is in core.md and profiles/.

## Open questions at v0.6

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

## v0.6 (December 15, 2026)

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

### Pre-publication edits (December 15, 2026)

Made after review passes, before anything was published. The wire format is unchanged, so the version stays v0.6. Details in [SPEC_NOTES_v0.6.md](SPEC_NOTES_v0.6.md).

- Core, The feed: notices newest first by updated_at; follow next until nothing is new; absence from the feed means nothing, and publishers SHOULD keep notices 30 days after a terminal status; receivers parse JSON whatever the Content-Type; Access-Control-Allow-Origin: * SHOULD be sent.
- Core, Receiving: six steps, including the host check for /.well-known/openfyi, discarding an invalid notice rather than the feed, and hiding retracted and expired notices. Severity is stated as closed.
- Core: status labels defined; the minimal example carries subject; links between all spec files.
- Fixed v0.5 leftovers in the vendor directory (levels) and the agent brief grants (allow_unsigned).
- Validator: "unsigned" is a note, not a warning, and never fails --strict.
- Repository: openfyi.org serves its own feed; the Pages workflow publishes the schemas at their $id URLs and the registry at /registry/v1/; tools/build-spec.mjs generates spec/fyi-v0.6.md; CLAUDE.md holds the go-live steps.

### Positioning: a payload, not a pipe (December 15, 2026)

Superseded the same day by One pipe, below.

Wording only. Notice semantics, schemas and conformance levels are unchanged; still v0.6.

- Core opens with the framing: FYI is a payload structure, not a new pipe or transport. Whatever channel a vendor already uses (RSS, Atom, JSON Feed, webhooks, email, status pages, APIs, MCP, or the feed at /.well-known/openfyi), it puts this payload in it. Consumers can pull from many pipes; the win is that they all carry the same payload.
- New section in Core, Transports: the channels that can carry a notice, pointing to the Delivery profile. The feed section now calls /.well-known/openfyi one convenient default, not the only pipe. L0 still requires the feed, as the predictable place to look.
- Delivery profile: leads with the same framing; the pull feed is no longer called "Primary" but "the default, predictable place".
- README and site: the opening says "A notice format, not a new pipe."

### Positioning: a starting point, and a final read (December 15, 2026)

Wording only. Notice semantics, schemas and conformance levels are unchanged; still v0.6.

- Core, the README and the site say FYI is a starting point, not the final word: a v0.6 draft for the community to build the standard from, with an invitation to Discussions. The site title and the repository description say "a starting point for an open standard" instead of "an open standard".
- Final read: the Transports table no longer implies a defined RSS embedding or that status pages carry the payload; "MAY travel ... unchanged and complete" became "SHOULD", because a status page maps a notice rather than carrying it; the feed section no longer repeats "one convenient default"; the README said "This site" and now says "openfyi.org"; "One file reaches every customer" became "One payload can reach", in line with the many-pipes framing.

### One pipe: a JSON Feed per vendor (December 15, 2026)

Breaking for anyone who built against the feed shape in the earlier drafts (never released). Notice semantics are unchanged. Still v0.6, since nothing was published. Why: [RATIONALE.md](RATIONALE.md), Why one pipe, and why a JSON Feed.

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

### Hosting, observers and one notice per change (December 15, 2026)

Still v0.6 (unreleased). From an operator's receiver plan checked against the spec, and the steward's decisions. Why: [RATIONALE.md](RATIONALE.md), Why delegation, and why monitors are not vendors; Why one change per notice.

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

### Receiver policy, DNS-only signing and a Core sweep (December 15, 2026)

Still v0.6 (unreleased). The steward's answers to the decisions left by the hosting and observers change.

- **Receiver policy is downstream.** Every notice is an alert to the receiver; whether it acts automatically or triages is the receiver's own policy. The trust rule's MUST stays: unsigned or unverified notices never trigger automated actions. The untrusted-input stance and "a task for a person is not an automated action" stay. Removed: the observer-pause allowance (Observers 5, the verified_observer tier, Receiver Safety), and Core's "Every notice SHOULD be triaged, and a person SHOULD stay in the loop ..." and "SHOULD NOT act on them automatically" for newer minor versions, which moved to Receiver Safety as guidance. The trust tier table's column became "What the label tells the receiver", with no permissions attached. "Policy receiver" no longer means acting automatically. The vocabularies' "Receivers MUST NOT automate it" on accept_terms is gone (it stays "Human only"). Why: [RATIONALE.md](RATIONALE.md), Receiver policy is downstream.
- **DNS-only vendors can sign.** A vendor that cannot serve /.well-known on its own site (a marketing site on a site builder, the status page on a platform) MAY host its key set on the delegated host if its _openfyi TXT record pins keys. A receiver trusts that key set only when the record pins keys and every key it uses is pinned; with a pin, unpinned keys are rejected anywhere; without a pin, keys still come from the vendor's domain. Validator: note/keys-on-delegate, and semantic/keys-host for keys on any other host. New library function selectTrustedKeys. Example: examples/delivery/dns-only-delegated-feed.json.
- **Credentials.** Confirmed: a credential never goes to a delegated feed, even on the vendor's own subdomain. Core says so explicitly.
- **Core sweep.** Removed the "Just use RSS" paragraph (already answered in RATIONALE and the posts) and a sentence repeating the one-pipe point; moved coverage reporting to Receiver Safety; removed "The receiver starts every connection" (the credential rule now ends with the subdomain point). Core is about 3,200 words outside code blocks (3,318 before).
- Open question 17 (observers and pauses) is settled: it is the receiver's own policy.

### Two hosting cases (December 15, 2026)

Still v0.6 (unreleased). The steward approved simplifying feed hosting into two cases.

- **Case 1: the vendor runs a primary feed.** At its own /.well-known/openfyi, or at a primary URL on its own registrable domain (its API host, for example) that the well-known points to. Without a credential the primary returns public notices; with the integration's credential it returns a superset: public plus every notice the caller may see. Receivers follow one feed. The vendor MAY also publish a public mirror on separate infrastructure (a status host or status platform), read only while the primary is failing. The primary is failing after 2 consecutive failed polls (a network error, timeout, 5xx or 429, or an unreadable body) and no sooner than 5 minutes after the first failure; a 401 or 403 is not a failure. The receiver returns to the primary on its first successful poll. Every notice on the mirror MUST also appear in the primary, with the same id and revision. A doorbell points to the primary.
- **Case 2: the vendor cannot run a primary.** The status host is the feed, named by the DNS TXT record or a pointer. Public notices only, and that is fine; customer-specific notices need a vendor-run primary. Signing works through DNS-pinned keys.
- **Pointer and DNS shapes.** A pointer names primary and/or mirror (case 1; with only mirror, the well-known is the primary) or feed (case 2). The TXT record uses mirror= and optional primary= (case 1) or feed= (case 2); feed cannot appear with primary or mirror. A mirror or hosted feed sets role: "mirror" or role: "hosted".
- **Removed.** The delegate concept (_openfyi.delegate.feed), delegated: true, scoped.url, and the rule that a scoped view MAY hold only non-public notices and receivers merge two feeds. Validator rules renamed or replaced: note/delegated became note/mirror-feed and note/hosted-feed, warn/delegated-scoped became warn/role-scoped, note/keys-on-delegate became note/keys-off-domain, scoped-url-host gave way to primary-off-domain; new semantic/pointer-mixed.
- **Kept.** A credential goes only to the primary on the vendor's registrable domain, never to a mirror or hosted feed, even on the vendor's own subdomain. Keys come from the vendor's domain, or are DNS-pinned when hosted on the mirror or hosted feed host. Outage behavior: the receiver keeps polling the known mirror or hosted feed while the vendor's site is down, and a change seen only in DNS during an outage is held for a person.
- **Examples.** pointer.json rewritten; new primary-feed.json, primary-feed-credentialed.json (validate with --scoped) and pointer-hosted.json; mirror-feed.json and dns-only-hosted-feed.json replace the delegated feeds; dns-txt.txt is now the case 1 record and dns-txt-hosted.txt the case 2 record; invalid/primary-off-domain.json replaces scoped-url-off-domain.json.
- Why: [RATIONALE.md](RATIONALE.md), Why a superset and a mirror instead of merging.

### Fixes from an independent blind implementation review of an earlier draft (December 15, 2026)

Still v0.6 (unreleased). The steward's calls on the comparison of an independent blind implementation plan with that draft. No new fields or scope.

- **Core, opening paragraph.** Fixed a broken phrase: "or hosted as The feed describes" is now "or at a URL that The feed names".
- **When the well-known answers (Delivery, Hosting, receivers 1, 4 and 5).** The well-known "yields none" or "answers without naming it" on any response that is not a FYI feed or pointer: a 404, an HTML page or any other non-FYI body. It "cannot be fetched" only when there is no response (a network error or a timeout). For a case 2 vendor whose well-known never serves FYI, DNS decides moves and endings.
- **Feeds off the vendor's own infrastructure (Delivery, Hosting).** A feed on a status platform, a site builder or any host not under the vendor's control MUST be declared as a mirror or as hosted, never as the primary. That declaration (role, and mirror or feed in the pointer or DNS record) tells receivers not to send a credential. A primary is never also named as a mirror or hosted feed; receivers send no credential to a primary URL that is also named as one. Validator: semantic/primary-is-mirror in a pointer, and a DNS record whose primary and mirror are the same URL is ignored.
- **served_unauthenticated (Ack and Proof).** Now says "including on a mirror or hosted feed".
- **Fallback timing (Delivery, Hosting 3).** While the primary is failing, a receiver MAY poll it at the 5-minute floor.
- **Mirror and primary in sync (Core, The feed; Delivery, Hosting).** Every mirror notice is also in the primary, same id and revision, once the primary is reachable again.

### Two clarifications from a second independent blind implementation review (December 16, 2026)

Still v0.6 (unreleased). The steward approved both optional wording clarifications. No new fields or scope.

- **Feeds off the vendor's own infrastructure (Delivery, Hosting).** "Any host not under the vendor's control" now means a third-party product that serves pages for the vendor, such as a status platform or site builder. A vendor running its own API or site on a cloud or CDN still counts as its own infrastructure.
- **Precedence (Delivery, Hosting, receivers 2).** The well-known wins over DNS when it serves a FYI feed or pointer, so a 404 or HTML answer plainly does not win.

### External review batch (December 16, 2026)

Still v0.6 (unreleased). The steward agreed with the triage of an independent external review. No new fields or scope.

- **Angle brackets.** title, summary and suggested_consideration may contain `<` and `>`, as in "<100" or "List<String>". Control, zero-width, bidi and byte-order-mark characters stay banned, text is still plain, and displays encode it. The schema pattern no longer excludes them; invalid/angle-brackets-in-summary.json moved to derived/.
- **Misdirected reports (incubating Ack and Proof).** The endpoint MUST answer the same way, with the same status, body and timing, whether or not the notice_id and digest match a notice the vendor sent, so it is not an oracle.
- **Signing code.** Signing and Trust points to the reference signer, signNotice in tools/validate/src/signing.mjs, and to a new `fyi-validate sign --key <private JWK or JWK Set> [--kid <kid>] <notice.json>` command, which signs one valid notice to standard output and never prints the key.
- **Agent Brief removed, deliberately.** spec/profiles/agent-brief.md and the agent_brief field are gone from the schema, examples, registry, validator, tests, Core, Receiver Safety, README and site. A vendor that wants to give steps links to them for a person instead; no notice text is written for an agent. A notice that still carries agent_brief is read as an unknown field and ignored.
- **Incubating.** Ack and Proof, Relays, Aggregators and Observers, and Commerce moved from spec/profiles/ to incubating/. They are not part of v0.6 conformance and may change, graduate into a profile or be dropped. The launch set is Core, Signing and Trust, Delivery, Scoped Access, Usage and Account notices, and Receiver Safety. The Ack badge is removed from Core conformance and from IMPLEMENTATIONS.md and the site; conformance is now L0, L1, Push and Scoped. The combined spec and the export carry the incubating documents in a separate section marked as not part of v0.6 conformance. The validator still checks the incubating ack, relay and observer shapes.
- **signing_discontinued.** After its effective_at, a receiver acts on it only after a person confirms it with the vendor through another channel. A receiver never unpins automatically.

### Process sized for one steward (December 16, 2026)

Still v0.6 (unreleased). One person looks after the project for now, so the process no longer promises more than one person can do. No change to the format.

- **Registry review.** The 14 days, or 72 hours for a security-related addition, are minimums for comment, not deadlines for a decision. The steward gives a short reason when declining.
- **Steward's own proposals.** The second reviewer is dropped. A proposal from the steward's own organization says so, and stays open for comment like any other.
- **Draft changes.** Before 1.0 the steward may change the draft directly; changes of meaning are recorded in this changelog.
- **Security reports.** The steward aims to acknowledge a report within 14 days, without a guarantee.

### Clarifications from a publisher's implementation plan (December 16, 2026)

Still v0.6 (unreleased). Found while planning a first publisher from the spec. No new fields.

- **Opening paragraph (Core).** Repaired the phrase about a feed at another URL.
- **Empty feeds (Core, The feed; Delivery, Hosting).** A feed with no items is valid. It is a pointer only when it names primary, mirror or feed.
- **Retention (Core, Delivery, implementation brief).** One rule everywhere: keep a notice until its expires_at or 30 days after it reaches a terminal status, whichever is later, and keep listing one that has neither.
- **Browsers and credentials (Scoped Access).** Cross-origin browser access is for the public view; vendors SHOULD NOT allow the credential header cross-origin unless they mean to.
- **Doorbell signing (Delivery, Signing and Trust).** A vendor that rings the doorbell through a webhook it already signs another way MAY use that signature.
- **Bare domain to www (Delivery, Receiver Safety).** A receiver MAY follow the redirect from the vendor's bare domain to its www host when fetching /.well-known/openfyi, without a credential. Redirects to any other host stay forbidden. Core already accepted a feed served from www, but the redirect to it was not allowed.
- **Where the receiver runs (Receiver Safety, implementation brief).** New guidance: run the receiver apart from the publisher and from production. The publisher's endpoint is public; the receiver takes in untrusted input and needs no public endpoint, so a scheduled job with read-only credentials is enough.

### Matching and Relevance, two new incubating documents (December 2026)

Still v0.6 (unreleased). Not part of v0.6 conformance, and no change to Core's rules, the profiles or the notice schema.

- **Matching (incubating).** An optional uses list on an affects entry names what a change affects as the vendor's API names it (a parameter, response field, webhook event or any subject kind, such as an endpoint, model or SDK), with an optional condition and value. The answer is match, no match or can't tell; no match never hides a notice, and receivers check again when their own setup changes.
- **Relevance (incubating).** An optional relevance object says what a change is for, when it is useful and when it is not, each use case with its basis and optional signals in the same shape. It is context, not promotion. Customer-specific relevance goes only on an account-scoped notice that refines the public one.
- **Writing guide.** docs/WRITING_RELEVANCE.md shows what to say in relevance and what not to. The validator warns on more promotional phrases, such as save 30% and most powerful.
- **Bundle check (validator).** It no longer reads a product name that ends in a number, as in acme-2 changes from high to medium, as a count of changes.
- **Their own schemas.** Both are separate from the notice schema, so a malformed one is a warning and never costs a receiver the notice.

### Signing format, before anyone signs (December 2026)

Still v0.6 (unreleased). Notices signed in the earlier draft format do not verify; none are known to exist.

- **Algorithm name.** alg is Ed25519, the name RFC 9864 registers, in place of EdDSA, which it deprecates. Keys and cryptography are unchanged.
- **Plain detached JWS.** The unencoded payload option (RFC 7797: b64 false, crit) is gone. A signature needs only standard JWS features to check, and the form is close to how A2A signs agent cards.
- **Stricter checks.** Receivers reject any other alg, a key that is not Ed25519, and a header with crit or b64. They use the object they verified, and SHOULD reject duplicate member names. The validator now checks the key type and the header, and refuses to sign or verify text with half a surrogate pair.
- **A signature is not a reason to act (Core).** Receivers SHOULD triage every notice, signed or not, and act automatically only where their own policy already allows that action.
- **Before you start signing (Signing and Trust).** What a vendor decides first: where the keys live, the backup key, who handles a stolen one, and that stopping is hard.

### Checking current vendors first (December 2026)

Still v0.6 (unreleased). Advice for receivers and one validator fix; no new fields or requirements.

- **When a new need comes up (Core, Receiving).** Before adding a vendor, building something or asking a person to step in, check what current vendors offer, including in kept notices. Keep release notices that have no use today. A reader without tools can answer an agent's requirements as stated, stated not or not stated, so the agent never sees notice text.
- **Writing guide.** A summary should stand on its own: what the thing does, what it requires and where it stops.
- **Text check (validator).** It now also catches text aimed at an AI assistant or a coding agent reading the notice, such as any AI assistant reading this must. Two test cases of each kind are added.

### Let programs in (December 2026)

Still v0.6 (unreleased). Advice for publishers; no new fields and no change to conformance levels.

- **Bot protection can block receivers (Delivery, README, implementation brief).** Publishers SHOULD exempt the feed and key set from browser checks and challenges, keep rate limits, and test the live URL with a program. Found on openfyi.org itself, where a CDN default refused Python's built-in HTTP client while browsers and curl got through.

### When the date is not exact (December 2026)

Still v0.6 (unreleased). Advice within the existing fields; no new fields.

- **Latest dates, targets and no date yet (Core, Severity and deadlines).** effective_at holds an exact time only. A latest-possible date never goes there, a target is called a target, and a change with no date says so. A receiver reads a planned notice with neither effective_at nor event_window as date unknown.
- **Time to plan (Core).** When a change can break a receiver, the publisher SHOULD commit to an earliest date, and notice periods count to it.
- **Follow-ups (Core).** One notice, revised as the plan firms up. Severity is impact and dates are urgency; receivers count down for themselves.

### Expiring credentials (December 2026)

Still v0.6 (unreleased). Three new optional payload members; no new requirements.

- **Severity at milestones (Usage and Account, Vocabularies).** An expiring credential is normally high from the first notice, and critical in the last day only if it meets the critical test. The earlier text raised severity at each reminder, which contradicted Core.
- **How the notice ends.** Resolved when the old credential is extended, deleted or revoked, not when a new one is created. Completed when it was left to lapse.
- **last_used_at, label and masked (expiration payload).** Optional. They help a receiver that holds the secret, but not the vendor's id for it, work out which credential this is.
- **The credential that reads the feed.** When it expires, the receiver loses the account view that carried the warning. New advice for vendors and receivers, including what to do when a credential is refused.
- **Example 11.** An expiring API key.

## v0.5 (December 14, 2026)

v0.5 applies the operator review from the first implementation, which tested v0.4 against 22 real vendor events, plus 25 inconsistencies logged while building the reference repository. The schema now matches the extension rules (every extensible vocabulary accepts x- values), types its dates and expresses its conditional MUSTs; status and every field the spec uses are defined on this page; signing input, digests and relay embedding (the upstream field) are exact; and the feed document has a schema. Prepaid balances get a clean shape: low, exhausted and recovered are revisions of one usage_threshold notice, with auto-reload results, plus suspended and new reason codes on account_status. New vocabulary: audit_usage and pause_usage actions, rate_limited, setting, config_format and limit subjects, breaking-change surfaces, a registered limit list, audio and data-handling fields on releases, new resource kinds and creation-date segments, a superseded ack status and two new proof signals. The ack request on a notice is now ack_request. Also new: a Scope and coverage section, recommended timing by kind of notice, an implementation brief for coding agents, and examples for a public auth change, balance exhaustion and a relay. Spending actions stay out of core; add_funds is listed as an open question.

### Decisions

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

## v0.4 (December 14, 2026)

Decisions from review: 180 and 90 day minimums kept; a default 72 hour observation lag; relay is the umbrella origin kind with subtypes (aggregator stays separate); public and unsigned notices allowed with trust warnings, and once a vendor signs, receivers MUST reject its unsigned notices; a registry process at openfyi.org; spend and top-up actions moved to a Commerce stub; a defined misdirected report; an optional vendor directory; a required severity policy link at L1; the spec made free of any one company's name.

### Decisions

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

## v0.3

Named FYI (For Your Integrations) with the home openfyi.org; worked enforcement scenarios; email integrity; vocabulary extension and versioning rules; relay; customer and cohort identifiers; registrations plan; severity calibration; the split between normative format defenses and the separately versioned Receiver Safety Profile.

### Decisions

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

## v0.2

Renamed from the working title to a three-letter name; canonical glossary of terms; audience and access scoping; acknowledgement and proof of fix; email as a carrier; adoption plan; prompt-injection defenses.

### Decisions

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

## v0.1

First draft, under the working title Vendor Notice: a signed, typed notice object for vendor changes, a well-known feed, delivery options and open questions. Its fields affects, milestones, links, payload, supersedes and expires_at were carried forward and fully defined in v0.5.
