# Profile: Receiver Safety (prompt injection)

Status: Stable guidance (non-normative, versioned separately as FYI-RSP). Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../core.md).

A standard that feeds agents is an attack surface. Saying 'don't act on what you receive' will be ignored much of the time; plenty of receivers will pipe whole notices into an agent with tools. FYI is designed so that even a careless receiver is hard to steer, and so that the safe path is the easiest path in the reference SDK.

FYI splits its defenses by how fast they change. Structural defenses are normative and live in Core and the [Signing and Trust profile](signing-and-trust.md): typed fields, bounded plain text, the action vocabulary, signatures and trust tiers. Detection and guarding (classifiers, heuristics, sandboxing, approval rules) live here, in guidance versioned on its own (for example RSP 2026.12), because attacks and defenses change monthly.

Current guidance agrees on the basics. OWASP's LLM01:2025 (prompt injection, first in its Top 10 for LLM applications) says there may be no foolproof prevention and recommends constraining behavior, validating output formats, least privilege, human approval for high-risk actions, and separating and marking external content. The MCP Events extension already says event payloads are untrusted data, should be sanitized or sandboxed, should be minimal, and that receiving an event grants no authority. Willison's dual-LLM pattern, DeepMind's CaMeL and the 2025 design-patterns paper (action-selector, plan-then-execute, map-reduce, dual-LLM, code-then-execute, context-minimization) all keep untrusted text away from the part of the system that can act.

## What the format guarantees

1. Structure first. Every fact needed to decide (type, severity, scope, dates, consequence, suggested actions, payload numbers) is an enum, number, date or id. A receiver never needs free text to act. This is the action-selector pattern built into the format.
2. Bounded plain text. title at most 120 characters, summary 1000, suggested_consideration and ack notes 280; no control, zero-width or bidi characters, no markup. Angle brackets are allowed. URLs belong in links, https only.
3. No instructions in notice text. Text MUST NOT address an agent or model as its reader or read as an instruction to one; validators reject it. Ordinary words such as prompt, instructions, tool, model and agent are fine when they describe a product or a change. Second person is a style warning. None of this is a security boundary: the lint is a tripwire, never a defense.
4. Actions as enums. suggested_actions comes from a fixed vocabulary with typed params, so a receiver that maps enums to its own handlers can only be steered to things on that list, with parameters it can validate.
5. The trust rule. Unsigned or unverified notices never trigger automated actions.

## Receiver guidance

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
11. Fetch URLs only from the vendor's own domain, without following cross-host redirects (except from the bare domain to its www host, as the [Delivery profile](delivery.md#hosting-primary-mirror-and-hosted-feed) allows), from a service that cannot reach internal networks.
12. Run the receiver apart from the publisher and from production. The two face opposite ways: a publisher serves what you wrote to anyone, so its endpoint is public, while a receiver takes in what others wrote, which is untrusted input. Built as one service in production, the receiver fetches and parses that input next to production credentials, data and internal networks. A receiver needs no public endpoint (a doorbell is optional, and polling covers a missed one), so it can be a scheduled job in a development or operations environment that holds only read-only, notices-only credentials. A Policy receiver that changes production does so through narrow handlers with their own credentials and approvals (rule 5), not by running inside production.

## Turning severity into priority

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

## Example policies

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

## Reference SDK defaults

| Default | What the SDK does |
|---|---|
| Typed notices | Parsing returns typed objects. Free text is wrapped in an Untrusted string type that cannot be concatenated into a prompt without calling an explicitly named unwrap method. |
| Quarantine helper | toQuarantinedSummary() runs a tool-less model that returns only schema-constrained output, and toPromptBlock() produces a clearly delimited data block when a developer insists on passing text. |
| Policy engine | Rules match on enums, dates, numbers and ids only. Matching on free text is not supported. |
| Action dispatcher | Maps suggested_actions to the receiver's handlers, validates params, and requires approval for consequence-bearing actions unless the developer turns that off per action. |
| Trust tiers | Unverified and consumer_extracted notices are routed to a digest and cannot reach the dispatcher. |
| Detection hooks | An interface for injection classifiers and heuristics, with a basic heuristic detector and a test set of malicious notices included. |
