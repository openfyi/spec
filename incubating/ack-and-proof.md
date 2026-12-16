# Incubating: Ack and Proof

Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../spec/core.md).

Most notices need no reply. This profile lets a notice ask for one, with ack_request.mode optional or required. Optional is useful for maintenance, where receivers can say they will stand down. Required is for the rare change a vendor will enforce: it wants to know who is ready before it cuts anything off, and receivers want a record that they acted. Incubating: no vendor runs it yet, and proof of fix raises legal questions for some vendors, so every part of it is optional and may change.

## The request on a notice

ack_request carries mode (none, optional or required), endpoint (MUST unless mode is none), due_by, statuses (the statuses the vendor asks for) and proof (the methods it accepts). Receivers MAY always send received, acknowledged, superseded, not_applicable and declined, and vendors MUST accept them on any notice with an ack endpoint, listed or not. Acks are optional unless mode is required, and a receiver MAY ignore an optional request.

## Statuses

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

## The ack message

POST to ack_request.endpoint with the receiver's credential (fyi:ack scope) and an Idempotency-Key header. The account comes from the credential; notice_id is the notice's id within the vendor that owns the endpoint. The ack message is a closed object (see [open and closed objects](../spec/vocabularies.md#versioning)): fyi, notice_id, revision, status and at (required), until (required when status is deferred), proof {method, reference} (the method the receiver used and its reference), note (plain text, at most 280 characters, which the vendor MUST treat as untrusted) and agent {name, version}. Schema: schema/ack.schema.json.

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

## The ack response

The vendor answers each ack with an ack response, an open object (unknown fields are ignored). Fields: ack_id, notice_id, revision and recorded_at (required); proof_state (not_requested, pending, verified or failed); observed, a list with one entry per resource {resource {kind, id}, signal, value, status (pending, resolved or unknown), last_seen}; and receipt, a signature object over the response without receipt, made as in the [Signing and Trust profile](../spec/profiles/signing-and-trust.md). Vendors MAY offer GET on the endpoint with a notice id to return the same view. Schema: schema/ack-response.schema.json.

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
    "alg": "EdDSA",
    "kid": "2026-12",
    "jws": "eyJhbGciOiJFZERTQSIsImtpZCI6IjIwMjYtMTIiLCJ0eXAiOiJvcGVuZnlpLW5vdGljZStqd3MiLCJiNjQiOmZhbHNlLCJjcml0IjpbImI2NCJdfQ..O-wmXIwWOlUa_WYh8hl3wfyDqGYaBFXuGf8_3QDqV_b0_o6FSIgi53Wfo3IeIsMVPw23Tmi29rXUE1NUCTbOBg"
  }
}
```

## Proof methods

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

## Rules

1. Ack data is about the receiver's behavior: vendors MUST NOT share it with third parties or use it for anything beyond the notice.
2. A receiver's agent SHOULD send received and acknowledged automatically, but applied with proof SHOULD follow the receiver's own approval rules.
3. Observation proves what traffic did, not that every rarely run code path is fixed.

## Misdirected notices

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

1. What the receiver sends: a misdirected report, a closed object with fyi, notice_id (the notice's id), revision, digest (as defined in the [Signing and Trust profile](../spec/profiles/signing-and-trust.md)), reason (account_mismatch, segment_mismatch, unknown_recipient, served_unauthenticated for a non-public notice in a response to a request sent without a credential, including on a mirror or hosted feed, which is a server fault rather than bad targeting, or other), received_via (feed, aggregator or other) and at. It MUST NOT include the notice's title, summary, payload, the other customer's identifier, or any quote. The id and digest are enough for the vendor to find exactly what was sent. This is the only shape: misdirected is not an ack status.
2. What the receiver does: stops processing, does not act on, relay or forward the notice, and SHOULD delete its copy, keeping only the id and digest as a record. It POSTs the report to the misdirected_report URL from the vendor's feed or directory entry, with its own credential when it has one.
3. The misdirected_report endpoint also accepts reports without a credential, from receivers with no account at the vendor (a notice that reached the wrong company). It accepts only the fields above and is rate limited, so it cannot be used to read anything. It MUST answer the same way, with the same status, body and timing, whether or not the notice_id and digest match a notice the vendor sent or delivered, so a reporter cannot use it to learn whether a notice exists or what was sent.
4. What the vendor SHOULD do: treat each report as a possible data exposure incident. Confirm what was sent and to whom; stop further delivery; publish a signed retraction or a corrected revision that removes the wrongly scoped content; fix the targeting; check for other recipients of the same notice; and follow its own breach and legal processes, which FYI does not replace. It SHOULD answer the reporter with a receipt that contains no notice content, and SHOULD NOT penalize reporters.
5. Anyone can send a false report. It leaks nothing, so the cost is the vendor's triage time, which is why the endpoint is rate limited. A signed receipt tells the reporter the report was recorded.
