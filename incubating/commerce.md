# Incubating: Commerce

Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../spec/core.md).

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
