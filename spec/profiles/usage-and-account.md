# Profile: Usage and Account notices

Status: Stable. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../core.md).

Account state a receiver cannot see coming: balances running low or out, allowances crossed, credentials and cards expiring, accounts suspended or restored. These notices are account-scoped (see Scoped Access). A public status page stays green when one account's balance is empty, so this state belongs in account notices, not public incidents. In the first operator review of FYI, prepaid balances were the costliest failure: balances drained after a single warning, then looked like outages.

## Payloads

| Type | Payload members (recommended) |
|---|---|
| expiration | expires_at (the vendor's own authoritative date, so receivers stop typing their own), renewable, renew_link_rel, last_used_at (when the credential was last used, as known at updated_at), label and masked (the name and shortened form the vendor's console shows). Reminders are milestones (for example offsets P30D, P7D, P1D), not a payload field. |
| usage_threshold | state (warning, exhausted, recovered), metric, unit, direction (below or above), threshold, current, projected_exhaustion_at, estimate (true or false), exhausted_at, error_signal {protocol, http_status, protocol_status, error_code}, auto_reload {enabled, threshold, amount, last_result (succeeded, failed, none), last_attempt_at, failure_reason}. Informative subscription arguments a receiver may set: metric, threshold, unit, direction and lead_time (an ISO 8601 duration before projected exhaustion), named to match the payload. They only change when a notice is sent; they never trigger an action. |
| account_status | status (payment_failed, verification_required, on_hold, suspension_pending, suspended, restored), reason_code (balance_exhausted, reload_failed, payment_declined, verification_overdue, policy_violation, other, or x-) |

## Milestones

milestones lists the planned points at which the vendor revises a notice: each entry is {id, severity, reached} plus exactly one trigger, at (a timestamp), offset (an ISO 8601 duration before payload.expires_at for expirations, or before projected exhaustion for balances) or value (a decimal threshold in the payload unit). They are declared on the first revision; later revisions set reached and the severity that milestone names. Expirations SHOULD use offsets of 30, 7 and 1 days (see Expiring credentials).

## Expiring credentials

This is advice for credentials that someone has to replace, such as API keys. Tokens that renew themselves need no notice, and a credential that lives for less than 30 days needs milestones that fit its life.

1. **One notice per credential.** Use a stable id and revise it at each milestone. A daily summary of several keys is an email for people, not a notice. scope.resources names the credential by the vendor's own id for it, never the secret. A receiver often holds the secret without that id, so the payload can also carry label and masked, the name and shortened form the vendor's console shows. Leave label out if it may hold personal data.
2. **Severity follows impact, not the countdown** (Core, [Severity and deadlines](../core.md#severity-and-deadlines)). Losing access on a known date is normally high, and stays high: the milestones carry the urgency. The one exception is Core's critical test, serious harm within about a day, which a credential in heavy use may meet at the end. A vendor that has seen no recent use SHOULD NOT raise it.
3. **last_used_at is a hint.** Give it to the minute where possible: matched against a receiver's own logs, it can show which key this is. It also helps tell a forgotten test key from one in production. It is not proof that nothing uses the credential: a yearly job may be about to. A change to it alone is no reason for a revision.
4. **Creating a new credential does not end the notice,** because production may still be using the old one. The notice becomes resolved when the old credential is extended, deleted or revoked. If it simply expires, the notice becomes active, then completed no later than 30 days after, so a key that nobody wanted does not stay open forever.
5. **Actions.** rotate_credentials when a new credential replaces the old one, renew when the same one is extended.

[examples/11-credential-expiration.json](../../examples/11-credential-expiration.json) shows an API key at its 7-day milestone.

### When the expiring credential is the one that reads the feed

Most integrations will read their account notices with the same API key they use for everything else. When that key expires, the integration stops working, and so does the feed that was warning about it: the next fetch with that key gets a 401.

- **Vendors** SHOULD show the notice to every valid credential that is allowed to see account-wide notices, not only to the one that is expiring. A narrow credential SHOULD NOT learn about the others. The vendor SHOULD also email a person, naming the credential as its console does and the exact time it expires, with a link to the notice. The email has to make sense on its own, because the feed may be unreadable by then.
- **Receivers** SHOULD record a credential's vendor id and expiry date when they store it, and warn a person from their own clock. This matters most for the one that reads the feed. On an account with only one credential, that and the email are the whole protection. Where the vendor offers a notices-only credential, use one that does not expire at the same time as the credentials it warns about, and record its date too.
- **When a credential that used to work is refused** (a 401, or a 403 or 404 from some vendors), a receiver SHOULD send a person a message that reaches them, not only a line on a dashboard. It says the credential was refused, which can also mean it was revoked. The receiver SHOULD keep fetching the public view without it. Mark the account view as unread, not empty.

## Prepaid balances, exhaustion and auto-reload

1. One notice per balance per account, with a stable id, revised as the balance falls. Declare milestones on the first revision (the vendor's thresholds, plus projected exhaustion within 48 hours at current burn) and publish a revision at each one, raising severity.
2. Exhaustion is a revision with payload.state exhausted, current at or below zero (or the vendor's hard floor), severity critical, status active, and requirement level required with consequence service_paused (or requests_rejected) and consequence_at equal to exhausted_at. Severity is critical for that account whatever any public notice said.
3. payload.error_signal states how the pause shows on the wire (for example HTTP 402 with an error code), so a receiver does not mistake an empty balance for an outage or a bad key. protocol (http when absent; websocket, grpc, sip, smtp, job or x-) and protocol_status cover pauses that do not show as HTTP, such as a SIP 402 on a call or a failed CI job.
4. Auto-reload: payload.auto_reload reports whether reload is on and the last result. A failed reload is published at once as a new revision with last_result failed and severity at least high (critical if the balance is exhausted). Reporting a reload is informative; starting or changing one is spending, which is out of core.
5. Recovery is a revision with state recovered, status resolved and severity info or low.
6. If the vendor suspends the account rather than pausing metered use, it also publishes account_status with status suspended and reason_code balance_exhausted or reload_failed, related rel caused_by the usage_threshold notice. Pausing usage alone is not a suspension.
7. Postpaid allowances use the same notice with direction above: milestones at 75, 90 and 100 percent of the included quota, and when overage starts, consequence overage_charged with amounts in the payload.
8. The live balance is not a notice. Vendors SHOULD offer a usage endpoint and link it with rel usage. Example 6 shows an exhausted balance with a failed reload.

## Timing

| Notice | Publish |
|---|---|
| Credential, certificate, domain or card expiry | Milestones at 30, 7 and 1 days before payload.expires_at. |
| Low prepaid balance | At the vendor's thresholds and no later than 48 hours before projected exhaustion at current burn, then at each further milestone. |
| Exhaustion, failed reload, suspension | Immediately, then revisions on each update and on resolve. |

## What this profile is not

A live balance is a reading, not a notice: vendors SHOULD offer a usage endpoint and link it with rel usage from the feed or the notice. Receivers MAY ask for their own thresholds through the vendor's account settings or API (metric, threshold, unit, direction, lead_time); these only change when a notice is published and never trigger an action. Topping up, reloading or buying is spending, which is out of core (see Commerce).

## Example: an exhausted balance with a failed reload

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
