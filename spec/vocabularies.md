# Vocabularies and Registry

Status: Stable (values are added through the registry). Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](core.md).

Every field and registered value at v0.6, with fallbacks for unknown values. The machine-readable registry lives in registry/ of the spec repository and is published at https://openfyi.org/registry/v1/.

## All notice fields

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

## Vocabularies and fallbacks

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

## Types, with the words vendors use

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

## Status flow by type

| Types | Usual flow |
|---|---|
| maintenance | planned, active during event_window, then completed or cancelled. |
| incident, security | active, then resolved. |
| deprecation, end_of_support, removal, breaking_change, auth_change, pricing_change, limit_change, terms_change | planned until effective_at, then active, then completed when nothing further will happen; cancelled if withdrawn. |
| expiration | planned until payload.expires_at, active once expired, resolved when renewed, or when the old item is deleted or revoked; completed when it expired and was left to lapse. |
| usage_threshold, account_status | active while the condition holds, resolved when it clears. |
| release, announcement, retraction | active, or planned for an announced future release. |

## Suggested actions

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

## Payload members by type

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

## Registry process

1. Experiment freely. Use x-DOMAIN/NAME values with a fallback at once. No review, no registration.
2. Propose by pull request. A PR to the repository adds an entry to registry/{vocabulary}.json (value, definition, fallback, status provisional, added_in) plus one realistic example notice and a short rationale. A PR template lists these.
3. Short review window. At least 14 days of public comment, or 72 hours for a security-related addition. These are minimums, not deadlines for a decision. Anyone can comment; the steward decides.
4. Steward approves. Until there is governance, the steward (see Governance) merges or declines, with a short reason when declining. Declined proposals stay public so people can use an x- name instead.
5. Published. Merged entries appear at openfyi.org/registry as versioned JSON (for example /registry/v1/types.json, with a registry_version date and ETag), and in the spec repository.
6. Promote or retire. A provisional value becomes active after two independent implementations use it; a value that is replaced becomes deprecated and stays listed so old notices still parse.

## Versioning

1. The fyi field is MAJOR.MINOR. While the spec is 0.x, any release may break. From 1.0, minor releases only add optional fields and registry values; anything else needs a major release. How receivers handle a version they do not know is in [Core, Receiving](core.md#receiving).
2. Feeds MAY advertise fyi_versions (the spec versions they can serve) and registry_version (the registry date used).
3. The registry is documentation plus convenience, never a dependency: receivers MUST work offline, apply inline fallbacks, and MUST NOT fail a notice because the registry is unreachable.
4. A provisional value becomes active after two independent implementations; deprecated values stay listed so old notices still parse.
5. Open and closed objects. Notices, feeds and the ack response are open: they may carry fields this version does not define, so publishers and vendors can add facts without a spec change, and receivers ignore what they do not understand. The ack message and the misdirected report are closed (additionalProperties false): the receiver writes them to a vendor, and a closed shape keeps a receiver from leaking extra data about itself or another customer, keeps the vendor's endpoint small to audit, and lets the endpoint reject anything unexpected.
