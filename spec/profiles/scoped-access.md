# Profile: Scoped Access

Status: Stable. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../core.md).

Core notices are public. This profile adds notices for every customer, a cohort, one account or one set of resources, and partners, served from the same feed as the public notices, to callers who send a credential. A publisher that implements it earns the Scoped badge. Scoping is the most expensive part for a vendor, so it is optional; it is also where receivers get the most value, because a signed first-party feed that knows which of their keys are affected is worth more than any guess.

## Scope levels

| Visibility | Who can read | Auth | Example |
|---|---|---|---|
| public | Anyone, including status-page subscribers and prospects. | None | A model release, a public incident, a general deprecation. |
| customers | Every authenticated customer. | Customer credential | A pricing change for all plans, a terms change. |
| segment | Customers matching stated criteria (a cohort). | Customer credential; vendor checks membership | Pay-as-you-go plan in the US; EU data residency; accounts on API v1. |
| account | One customer account, optionally narrowed to resources (API keys, projects, environments, phone numbers, deployments). | Credential for that account | Two keys on one account still use the old auth scheme. |
| partner | Resellers, marketplaces, integrators and MSPs, about their own customers or about the partner program. | Partner credential | A change partners must relay; a sub-account's pending enforcement. |

## Other dimensions

| Dimension | Field | Why |
|---|---|---|
| Segment criteria | scope.segments: [{dimension, value}] with dimension plan, region, data_residency, product, api_version, sdk_version, usage_tier, contract, feature_flag, created_after or created_before (RFC 3339 values, for resources created on or after, or before, a date), or x-DOMAIN/NAME | Describes who is in the cohort without listing anyone. |
| Resources | scope.resources: [{kind, id}] with kind api_key, credential (any other key, token or secret, by the vendor's credential id), project, environment, phone_number, deployment, model_endpoint, domain, certificate, oauth_client, repository | Lets one account get precise notices, such as one key or the production environment only. |
| Role | scope.roles: technical, billing, security, legal, admin | Who in the receiving organization it concerns. Orthogonal to visibility; vendors already route email by contact role. |
| End-user relay | scope.relay: {to: end_users, permitted: true} | The receiver may need to tell its own customers, as with number changes in telephony. |
| Partner relay | scope.relay: {to: sub_accounts, permitted: true} | A partner passes a notice to the accounts it manages as a relay notice, scoped to each sub-account's own scope.account. |

Internal notices for the vendor's own staff MUST NOT appear in any external feed.

## One feed, two views

The two views are served by the case 1 primary, at /.well-known/openfyi or at the primary URL on the vendor's own registrable domain. Nothing else is published, so receivers never need to know which cohorts exist, and cohort membership is never listed anywhere. A mirror and a case 2 hosted feed ([Delivery profile](delivery.md#hosting-primary-mirror-and-hosted-feed)) hold public notices only, and never take a credential. A vendor that wants customer-specific notices runs a primary.

1. **Without a credential**, the response holds public notices only.
2. **With a valid credential**, the response holds the public notices plus every notice the caller may see: customers, matching segments, its account and resources, or its partner scope. The response is a normal feed, newest first and paged, so receivers use one code path.
3. **The credential is the one the integration already uses for the vendor's API**, sent in the header and scheme that API uses (Authorization: Bearer, X-Api-Key or another), so adoption costs nothing new. The feed names the header in scoped.header, {name, prefix}, defaulting to Authorization with the prefix Bearer; the value is the credential as the API expects it. The primary MUST accept the credential even when it is served from another host on the vendor's domain. Vendors SHOULD offer a read-only credential limited to notices (OAuth 2.0 client credentials with the fyi:read scope, fyi:ack for acknowledgements, or a notices-only API key), and receivers SHOULD use one when it exists, so the agent that reads notices holds nothing that can change the account. Vendors MAY require mutual TLS or certificate-bound tokens (RFC 8705) for high-assurance customers.
4. **Receivers initiate.** Scoped notices are pulled, never pushed. A doorbell for one names only its id ([Delivery profile](delivery.md)). Email about one stays a human message to the contacts for the stated roles and links to the feed. An aggregator may republish public notices freely, and may carry a scoped notice only as a pass-through in upstream, when the receiver has delegated read access to it ([incubating Relays, Aggregators and Observers](../../incubating/relays-and-aggregators.md)).

### Rules for the feed server

| Rule | Why |
|---|---|
| A request with no credential gets the public view, identical for every caller. The response, its ETag, its paging links, and its errors reveal nothing about scoped notices: no count, no title, no id. | An unauthenticated fetch must not leak. |
| A request with a credential the server rejects gets 401 (with WWW-Authenticate), never the public view. A valid credential without the fyi:read scope gets 403. | A receiver that silently got the public view would believe it had the full one. |
| Every response to a request carrying the credential header carries Cache-Control: private (or no-store) and Vary naming that header (Vary: Authorization, or Vary: X-Api-Key). Public responses carry the same Vary. | A shared cache or CDN must never serve one caller's view, or the public copy, to another. A static host that cannot do this serves only the public feed. |
| ETags are per view: a caller's ETag is never valid for another caller or for the public view. | An If-None-Match or 304 must not reveal that two views are the same. |
| next_url carries no credential and no account id, and each page is authorized again when fetched. | A copied or logged URL grants nothing. |
| Cross-origin browser access is for the public view. A vendor SHOULD NOT list the credential header in Access-Control-Allow-Headers unless it means browser pages to send that credential. | An API credential in a web page is easily exposed. Servers and agents are not affected by CORS. |
| Credentials are never accepted in the query string, and are rate limited per credential. | URLs end up in logs. |
| Notice ids in scoped notices reveal nothing about the customer: no account id, resource id or name. Validators warn when an id contains scope.account or a resource id. | Ids appear in doorbells and logs. |

### Rules for receivers

- Send the credential only over HTTPS, to the primary: the vendor's own well-known when it serves the feed, or the primary its well-known names, whose host MUST be vendor.id or a subdomain of it. Never send it to a mirror or a hosted feed, even on a subdomain, or to a host learned from an advertised link, a DNS record or a redirect, and never follow a redirect with the credential header attached.
- Read scoped.header from the public response of the primary, or from the pointer that names it, before sending a credential.
- Keep two views apart: store scoped notices where the credential's own audience can read them, and do not show them in a shared digest or public log.
- A notice that is not public in a response to a request sent without a credential is a vendor leak. Do not route or show it as an ordinary notice; tell a person and report it as misdirected with reason served_unauthenticated (Ack and Proof profile).
- A 401 means the receiver's configuration is broken and a person should be told. A notice that was visible and no longer is has not been cancelled.

## Privacy and audience binding

1. Account and resource ids in scope are opaque ids the vendor already uses with that customer, never names or emails.
2. Segment descriptions MUST NOT reveal sensitive facts about members. 'Accounts on API v1' is fine; 'accounts affected by the breach' belongs in account-level notices.
3. Audience binding: scope is inside the signed bytes. A receiver MUST check that an account-scoped notice names one of its own accounts, so a notice cannot be replayed to another customer or presented as public. The check applies to unsigned notices too; the signature adds tamper evidence, not the check. A receiver with several accounts at one vendor (for example separate test and production accounts) keeps a configured list of its account ids per vendor, checks scope.account against that list, and routes the notice to that account's owner without applying it to the others.
4. Scoped notices travel only over authenticated TLS, and only as feed responses. No other channel carries one. This version defines no encrypted form; an earlier draft's JWE for email attachments was dropped with the attachments.

## Customer and cohort identifiers

1. A notice with visibility account MUST carry scope.account, the customer identifier. One with resources MUST give each resource's kind and id.
2. A notice with visibility segment MUST carry scope.segment_id, an identifier for the cohort (for example enterprise-2027 for Enterprise customers). It SHOULD also carry the criteria in scope.segments.
3. Identifiers are free-form strings. The spec RECOMMENDS that they come from the vendor's system of record (CRM, billing, identity) and says which in id_source. Beyond that, how vendors build them is out of scope.
4. Targeting is the vendor's responsibility. The spec cannot check that a notice went to the right customer, any more than an email provider is blamed for a message sent to the wrong client. What the spec adds: the identifier is inside the signature, receivers check that scope.account is their own, and a receiver that gets someone else's notice SHOULD discard it and report it as misdirected, without echoing its content (see Misdirected notices).

## How scoped and public notices relate

A scoped notice can refine a public one. The public notice says 'the account secret stops working on Jun 14'; the account notice says 'keys key_ab12 and key_cd34 on this account still use it' and links to the public one with related rel refines. Receivers merge them: the public notice gives context, the scoped one says it applies here. A vendor that never builds scoping still publishes the public notice, and receivers match it against their own inventory.
