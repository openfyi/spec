# Incubating: Relays, Aggregators and Observers

Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../spec/core.md).

By default a notice comes from the vendor that owns the thing that changed (origin kind vendor). This profile covers notices published by someone else: a party in the chain that passes a vendor's notice on, a third party that republishes it, or a monitor that reports what it measured. Incubating: the shapes are defined and tested, but no relay, aggregator or observer publishes them yet.

Five origin kinds say who is publishing a notice and what relationship they have to the receiver. vendor: the party that owns the thing that changed. relay: a party in the customer's chain that holds the upstream vendor relationship on the receiver's behalf and passes the notice on. aggregator: a third party that republishes vendors' notices without any relationship to the receiver's account. observer: a monitor that publishes its own measurements of a service it watches, never the vendor's word. consumer_extracted: structured by the receiver itself from unstructured input.

relay is the umbrella with an extensible subtype, and aggregator stays separate. The deciding difference is accountability. A relay is a vendor to its customer (the receiver trusts it for its own service and its account-scoped facts, and the notice is re-scoped to that customer's account), while an aggregator is only a reader of other people's feeds, so what it says in its own name stays public-scope, carries on_behalf_of, and never speaks for the receiver's account. With delegated access an aggregator may also carry the vendor's own scoped notice to that receiver, but only embedded unchanged in upstream; the account facts are the vendor's, verified by the vendor's signature, never the aggregator's. Folding aggregators into relay would blur which of the two can say 'this affects your account'.

| origin field | Rule |
|---|---|
| vendor.id | Always the publisher whose key signs the notice: the aggregator, relayer or observer, not the original vendor. |
| origin.on_behalf_of | Aggregators MUST set it to the original vendor's domain. Receivers route by it and fetch keys from vendor.id. |
| origin.publisher, origin.derived_from | Aggregators MUST set publisher and MAY set derived_from, the source the notice was built from. |
| origin.subtype, origin.relayed_from | Relays MUST set them. relayed_from names the upstream vendor, id and revision. |
| upstream | The complete upstream notice, with its signature, embedded unchanged. MUST for relays; used by aggregators passing on a vendor's scoped notice. |
| origin.observed | Observers MUST set it to the watched vendor's domain. Receivers route by it and never treat the notice as that vendor's. |

## Relays

| relay subtype | Meaning | Example |
|---|---|---|
| reseller | Sells the upstream vendor's service under its own account and billing. | A telephony reseller passing on a carrier's rate change. |
| managed_platform | Runs a managed service for the receiver on top of another vendor. | A hosting platform whose managed backups are stored at a storage vendor. |
| marketplace | Lists and bills third-party products. | A cloud marketplace passing on a listed product's deprecation. |
| msp | A managed service provider operating the receiver's systems. | An MSP forwarding a firewall vendor's end-of-support notice for the customer's devices. |
| x-DOMAIN/NAME | An extension subtype, with base set to the nearest listed subtype. | x-example.org/distributor |

Worked example (all names are placeholders). A hosting platform (HostCo) offers managed backups for its customers and stores them at a storage vendor (BackupCo) under HostCo's own BackupCo account. A customer, an agent-operated SaaS company, has no BackupCo account, so BackupCo notifies only HostCo. If the customer had its own BackupCo account, BackupCo would notify the customer directly and nothing would be relayed. The other direction is end-user relay: the customer passing its telephony provider's notice on to its own customers.

1. The upstream notice says whether relay is allowed: scope.relay with to (sub_accounts or end_users) and permitted. An upstream notice with no scope.relay, or with an unknown to, is treated as not permitted.
2. The relayer publishes its own notice with origin kind relay, a subtype, and relayed_from (vendor, id, revision), embeds the upstream signed notice unchanged in the upstream field, scopes its own notice to its affected customer, and signs the whole thing, upstream included, with its own key. Example 7 shows the shape.
3. The relayer may set its own severity and add its own facts (which projects are affected); it MUST NOT alter the embedded original.
4. If relay is not permitted, the relayer writes its own notice about the impact on its service, without embedding.
5. Receivers trust the relayer as their vendor, and can verify the original against the upstream vendor's published keys. A relay of a relay is allowed; each hop embeds and signs, and receivers MAY cap the depth they accept.

Signing and verification of upstream are defined in the [Signing and Trust profile](../spec/profiles/signing-and-trust.md). examples/07-relayed-maintenance-upstream.json shows a hosting platform relaying its storage vendor's maintenance to one customer.

## Aggregators and delegated access

An aggregator's own statements stay public-scope. With a customer's delegated read access it may also carry the vendor's own scoped notice to that customer, but only embedded unchanged in upstream; the account facts are the vendor's, verified by the vendor's signature.

Open banking is the precedent. Finance apps used to scrape bank sites with the customer's password; they moved to OAuth, where the customer signs in at the bank and the app gets a limited, revocable token. Plaid requires OAuth support for institutions that use it, and offers a Permissions Manager API that shows which apps a customer has connected. In the US, the CFPB recognized the Financial Data Exchange (FDX) as a standard-setting body in January 2025; FDX standards define how data providers, recipients and aggregators handle authorization. FYI follows the same path.

1. Vendors whose feed serves scoped notices SHOULD support the OAuth 2.0 authorization code flow with PKCE, so a customer can grant an aggregator the fyi:read scope at the vendor's own sign-in page. The aggregator never holds the customer's API keys.
2. Vendors MAY support Rich Authorization Requests (RFC 9396) to narrow a grant, for example to certain products or types: authorization_details type openfyi_notices with types and products.
3. Aggregators SHOULD NOT receive fyi:ack. Acknowledging a required notice is the customer's act.
4. Tokens are revocable by the customer at the vendor, and vendors SHOULD list active grants to the customer.
5. Aggregators MUST keep vendor signatures and scope intact (scoped notices travel only in upstream) and MUST NOT expose one customer's scoped notices to another. A chain of services can use OAuth Token Exchange (RFC 8693) instead of passing tokens along.

## Observers

An observer is a monitoring service (an uptime checker, a synthetic-monitoring vendor, a status aggregator that runs its own checks) that publishes what it measured about services it watches. It is not the vendor and does not speak for it. A monitor's report is still worth having: it is often the first sign of an outage, and it keeps arriving when the vendor's own site is down.

1. **Its own feed.** An observer publishes its own feed at its own domain. vendor.id is the observer; origin is {kind: observer, observed: WATCHED-DOMAIN}, where observed is the watched service's registrable domain (its vendor.id, when it has a feed). The observer signs with its own key; an unsigned observer notice is unsigned_vendor for the observer and still only a monitor's report.
2. **What it says.** Notices are about the watched service: subject kind service (or endpoint, api or region), type incident while something is failing or expiration for a certificate or domain it saw expiring, and payload.condition with the Statuspage component statuses: operational, degraded_performance, partial_outage, major_outage, under_maintenance. payload.observation says how it knows: {method (http_check, https_check, tcp, icmp, dns, tls, synthetic or x-), target, locations, interval_seconds, first_failed_at, last_checked_at, checks_failed, checks_total, error_signal}. Severity follows the condition: degraded_performance low or medium, partial_outage medium or high, major_outage high, critical only when the observer can tell the impact is broad. Observers SHOULD confirm a failure from more than one location before publishing, and publish a revision when the condition changes, not on every check; the notice is resolved when checks pass again.
3. **What it cannot say.** An observer notice MUST NOT carry a requirement other than none, an ack_request, MUST NOT embed or republish the vendor's notice (that is an aggregator), and MUST NOT give observed as its own domain. Validators reject these. Text says whose measurement it is ('MonitorCo checks find ...').
4. **Customer monitors.** Checks a customer configured on its own endpoints are account-scoped notices in the observer's feed, under the [Scoped Access profile](../spec/profiles/scoped-access.md), read with the customer's credential for the observer's API.
5. **Receivers** subscribe to an observer because a person chose it, as with any other integration. They route a notice by origin.observed to the vendor it is about, and show it as 'a monitor reports', with the observer's name, never as the vendor speaking. An observer notice never counts as the vendor's word: it cannot satisfy, override or retract a vendor notice. What a receiver does with it is its own policy (Core, trust rule). When the vendor's own notice arrives, the receiver links the two and the vendor's notice leads.

Example (examples/10-observer-incident.json, signature omitted):

```json
{
  "fyi": "0.6",
  "id": "obs-2026-12-15-telephony-api-503",
  "revision": 2,
  "vendor": { "id": "monitorco.example", "name": "MonitorCo" },
  "origin": { "kind": "observer", "observed": "telephony.example" },
  "type": "incident",
  "subject": { "kind": "service", "id": "api.telephony.example" },
  "severity": "high",
  "status": "active",
  "title": "MonitorCo checks find the Example Telephony Co REST API failing from 3 of 3 regions",
  "summary": "HTTPS checks against the Example Telephony Co REST API have returned 503 from all three MonitorCo check regions since 18:02 UTC. This is a MonitorCo measurement, not a statement by Example Telephony Co.",
  "published_at": "2026-12-15T18:06:00Z",
  "updated_at": "2026-12-15T18:21:00Z",
  "affects": [{ "api": "rest", "regions": ["us-east", "us-west", "eu-west"] }],
  "payload": {
    "condition": "major_outage",
    "started_at": "2026-12-15T18:02:00Z",
    "observation": {
      "method": "https_check", "target": "api.telephony.example",
      "locations": ["us-east", "us-west", "eu-west"], "interval_seconds": 60,
      "first_failed_at": "2026-12-15T18:02:00Z", "last_checked_at": "2026-12-15T18:21:00Z",
      "checks_failed": 57, "checks_total": 57,
      "error_signal": { "protocol": "http", "http_status": 503 }
    }
  },
  "links": [{ "rel": "status", "href": "https://monitorco.example/public/telephony-example", "title": "MonitorCo public check page" }]
}
```
