# Profile: Delivery

Status: Stable. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../core.md).

FYI has one pipe: the feed at /.well-known/openfyi, a JSON Feed that receivers pull and that carries every notice in full. This profile covers the feed in more detail, how receivers find it, how a vendor hosts it, on its own domain or elsewhere such as its status page, the optional webhook doorbell, and how email, MCP, calendars and status pages relate to it. Only the feed carries notices. Everything else points to it. If notices could arrive through any channel, every agent and person would be back to hunting for them across scattered channels, which is the mess FYI exists to end.

## The feed

The feed is a JSON Feed 1.1 document, so any feed reader can open it and any JSON parser can read it. The FYI parts sit under the extension key _openfyi, at feed level and in each item. JSON Feed requires extension keys to begin with an underscore. The name _openfyi matches the well-known path and the link relation, and is unlikely to collide with another publisher's key.

- **Static is enough.** A vendor can generate the file at release time and host it anywhere that serves HTTPS on its own domain, or on a mirror or hosted feed elsewhere (see Hosting). The validator ([tools/validate](../../tools/validate/)) can build a feed from a folder of notices.
- **Items.** One item per notice, holding its latest revision. The id is the notice id. content_text is the notice summary, title is the title, date_published and date_modified are published_at and updated_at, and url is a page for people. These copies are for feed readers. Receivers read _openfyi.
- **Paging.** The newest items come first. A feed with many items MAY split them: next_url names the next, older page, on the same host. Publishers SHOULD build next_url from a stable cursor (the updated_at and id of the last item on the page), not a page number, so items published during a walk do not shift the pages; a revised notice moves to the first page. A page has nothing new when every item on it is a notice the receiver already holds at that revision or higher. A receiver follows next_url until it reaches such a page, and treats a page that fails as unread, not empty.
- **Retention.** Keep a notice until its expires_at or 30 days after it reaches a terminal status, whichever is later, and keep listing a notice that has neither. A receiver that was offline for a while must find what it missed. A notice that leaves the feed is not cancelled; cancellation is a status.
- **Caching.** Send a strong ETag and Cache-Control (public, max-age=900 for a public feed). Receivers send If-None-Match, accept 304, poll no more often than max-age allows (15 minutes when absent) and never more than once every 5 minutes whatever the headers say, add jitter, and back off on 429 or 5xx, honoring Retry-After. A doorbell is the way to hear sooner.
- **Headers.** Serve application/feed+json. Send Access-Control-Allow-Origin: * on a public feed so browser-based readers work. Receivers parse the body as JSON whatever the Content-Type says.
- **Size.** Keep a page under about 1 MB. A receiver SHOULD stop reading a response after a size it chose in advance.

### Let programs in

The feed is read by programs, and bot protection exists to stop programs. A CDN or firewall can refuse receivers while the feed opens normally in a browser, and the vendor may see no sign of it. Some of these filters are on by default: Cloudflare's Browser Integrity Check, for example, can refuse Python's built-in HTTP client with a 403 (error 1010).

- **Exempt the feed.** Publishers SHOULD exempt the public feed, the key set, and any pointer, primary or mirror from browser checks, JavaScript or CAPTCHA challenges, and blocking by User-Agent. A receiver cannot solve a challenge. The exemption can cover those URLs only; the rest of the site can keep its protection.
- **Keep rate limits.** They protect the feed without shutting receivers out. Set them above the polling rate in Caching, remember that many receivers can share one address, and answer 429 with Retry-After.
- **Test the live URL with a program.** Do it before announcing the feed and after any change to the CDN or firewall. Use more than one client, from outside your own network: a filter that lets curl through can still refuse another library. The validator checks a feed's content, not whether receivers can reach it. For example:

```bash
python3 -c "import urllib.request as u; r = u.urlopen('https://YOUR-DOMAIN/.well-known/openfyi'); print(r.status, r.headers['content-type'])"
```

It should print 200 and application/feed+json. A 403, or an HTML page in place of JSON, means something in front of the feed is refusing programs.

### RSS and Atom copies

A vendor MAY offer an RSS or Atom copy of the feed for people whose tools cannot open JSON Feed. The copy is generated from the JSON feed ([fyi-to-rss](../../tools/from-feed/)) with title, summary, link and date, and type and severity as categories. It carries no signature and none of the typed fields, and says so in its description. The JSON feed is the record, and receivers MUST NOT take notices from a copy. The same tool also goes the other way, drafting unsigned notices from an existing changelog feed (origin consumer_extracted), for a receiver or aggregator to review.

## Finding the feed

Vendors SHOULD advertise the feed URL wherever an integration is set up, so an agent that sets it up learns where to subscribe:

- **API responses**, as an HTTP header: Link: <https://telephony.example/.well-known/openfyi>; rel="openfyi https://openfyi.org/rel/feed". Any response from the API will do; one on the authenticated token or account endpoint is the most useful.
- **MCP server metadata**: the feed URL in the server's description or instructions.
- **Documentation, CLI output and onboarding flows**: the same URL, where the integration's keys and settings are shown.
- **The vendor's own domain**: /.well-known/openfyi, or the _openfyi DNS record (below), where a receiver MAY look when nothing is advertised.

The relation name openfyi is not registered. Registering it is a step for the IANA link relations registry (RFC 8288); until then publishers send both values as above and receivers accept either. A receiver treats an advertised URL as a hint: it MUST fetch only https URLs, MUST NOT follow redirects to another host (except from the bare domain to its www host; see Resolve under [Hosting](#hosting-primary-mirror-and-hosted-feed)), and applies the feed host rule in Core, which discards a feed whose vendor.id is neither its host nor a domain that names it as its mirror or hosted feed.

A feed is tied to the integration, and a receiver may subscribe without asking, in two cases. (1) Its vendor.id is the registrable domain of the integration's API host: api.telephony.example and telephony.example tie to telephony.example, while acme.github.io stays acme.github.io, because github.io is a public suffix in the list's private section. (2) It is served by a mirror or hosted feed that domain names. Anything else, including a feed whose vendor.id is a different domain than the API's, needs a person's approval. Receivers compute registrable domains with a maintained Public Suffix List library and update it like any dependency. A host with no registrable domain (an IP address, or a public suffix itself) ties to nothing.

## Hosting: primary, mirror and hosted feed

vendor.id stays the vendor's own domain, normally its registrable domain, because keys and trust are anchored there. There are two hosting cases.

**Case 1: the vendor runs a primary feed.** The primary is at https://VENDOR-DOMAIN/.well-known/openfyi, or at a primary URL on the vendor's own registrable domain (its API host, for example) that the well-known points to. The primary serves everyone: without a credential it returns public notices; with the integration's credential it returns a superset, the public notices plus every notice the caller may see (customers, matching segments, its account and resources, partner) ([Scoped Access profile](scoped-access.md)). Receivers follow one feed.

The vendor MAY also publish a public mirror on separate infrastructure, such as a status host or status platform, so notices stay reachable when the vendor's own infrastructure is down. The mirror holds public notices only, never takes a credential, and is a fallback: receivers follow the primary and read the mirror only while the primary is failing. Every notice on the mirror MUST also appear in the primary, with the same id and revision, once the primary is reachable again; this matters when incidents are written on the status platform first. The vendor's systems copy each mirror notice into the primary, or the platform publishes to both.

*The pointer (case 1).* When the primary is not the well-known itself, or the vendor has a mirror, the well-known serves a pointer: a JSON Feed with no items whose _openfyi object names primary, mirror, or both. If it names only mirror, the well-known's own URL is the primary. A feed with no items that names none of primary, mirror and feed is not a pointer; it is an empty feed, and valid. A pointer with items is invalid, and a pointer never leads to another pointer. examples/delivery/pointer.json:

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Example Telephony Co notices",
  "feed_url": "https://telephony.example/.well-known/openfyi",
  "_openfyi": {
    "fyi": "0.6",
    "vendor": { "id": "telephony.example", "name": "Example Telephony Co" },
    "primary": "https://api.telephony.example/openfyi",
    "mirror": "https://telephony.statushost.example/openfyi",
    "keys": "https://telephony.example/.well-known/openfyi-keys",
    "scoped": { "auth": ["api_key"], "header": { "name": "X-Api-Key" } }
  },
  "items": []
}
```

*The DNS record (case 1).* A TXT record at _openfyi.VENDOR-DOMAIN MAY name the mirror, and the primary when it is not the well-known, so receivers can find the mirror while the vendor's site is down. examples/delivery/dns-txt.txt:

```text
_openfyi.telephony.example. 3600 IN TXT "v=openfyi1; mirror=https://telephony.statushost.example/openfyi; keys=LAYVe8Vjt6CGqsmvAW5pm7BGQP8xPDJIZOgkNjyhCEk"
```

The mirror sets role: "mirror" in its _openfyi object (examples/delivery/mirror-feed.json). examples/delivery/primary-feed.json and primary-feed-credentialed.json show the primary without and with a credential.

**Feeds off the vendor's own infrastructure.** A feed served off the vendor's own infrastructure (a status platform, a site builder, or any other third-party product that serves pages for the vendor, that is, any host not under the vendor's control; a vendor running its own API or site on a cloud or CDN still counts as its own infrastructure) MUST be declared as a mirror (case 1) or as hosted (case 2), never as the primary. It is public only and never takes a credential: the declaration, role "mirror" or "hosted" in the feed and mirror or feed in the pointer or DNS record, is what tells a receiver not to send one. A primary is never also named as a mirror or hosted feed, in a pointer or in DNS; a receiver sends no credential to a primary URL that is also named as one. A primary that takes no credential simply publishes no scoped and serves public notices only.

**Case 2: the vendor cannot run a primary.** A vendor whose marketing site is on a site builder that cannot serve /.well-known, and whose status page is on a platform, lets the status host be its feed. The vendor's domain names it with the DNS TXT record, or with a pointer if it can serve one. The hosted feed sets role: "hosted" (examples/delivery/dns-only-hosted-feed.json). Such vendors publish public notices only, and that is fine; customer-specific notices need a vendor-run primary. Signing works through DNS-pinned keys ([Signing and Trust profile](signing-and-trust.md)). examples/delivery/dns-txt-hosted.txt and pointer-hosted.json:

```text
_openfyi.telephony.example. 3600 IN TXT "v=openfyi1; feed=https://telephony.statushost.example/openfyi; keys=LAYVe8Vjt6CGqsmvAW5pm7BGQP8xPDJIZOgkNjyhCEk"
```

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Example Telephony Co notices",
  "feed_url": "https://telephony.example/.well-known/openfyi",
  "_openfyi": {
    "fyi": "0.6",
    "vendor": { "id": "telephony.example", "name": "Example Telephony Co" },
    "feed": "https://telephony.statushost.example/openfyi"
  },
  "items": []
}
```

**The DNS record** follows the SPF, DKIM and DMARC habits. Its strings are joined with nothing between them, as in SPF (RFC 7208). It starts with v=openfyi1, and tags are name=value pairs separated by semicolons. Unknown tags are ignored and a repeated tag voids the record. If there is more than one v=openfyi1 record, all are ignored. feed (case 2) never appears with primary or mirror (case 1). Each URL is https with no query or user info. keys, optional, lists RFC 7638 SHA-256 thumbprints of the vendor's signing keys (the key pin in Signing and Trust). The name follows RFC 8552 and still needs registration.

Receivers:

1. **Resolve.** Fetch https://VENDOR-DOMAIN/.well-known/openfyi. A receiver MAY follow an HTTPS redirect from VENDOR-DOMAIN to www.VENDOR-DOMAIN when the path stays /.well-known/openfyi, and treats the response as the well-known's. It MUST NOT follow a redirect to any other host, and MUST NOT send a credential on the redirected request. A feed there is the primary. A pointer names the primary (or the well-known is the primary) and maybe a mirror, or in case 2 the hosted feed. If the well-known yields none of these, read the TXT record. "Yields none" and "answers without naming it" cover any response that is not a FYI feed or pointer: a 404, an HTML page or any other non-FYI body. The well-known "cannot be fetched" only when there is no response: a network error or a timeout.
2. **Precedence.** When it serves a FYI feed or pointer, the well-known wins over DNS. If DNS disagrees, the receiver uses the well-known and tells a person.
3. **Mirror fallback (case 1).** The primary is failing when a poll gets no usable response: a network error, a timeout, a 5xx or 429, or a body that is not a valid FYI feed. A 401 or 403 is not a failure; it means the credential is wrong. After 2 consecutive failed polls, and no sooner than 5 minutes after the first failure, the receiver reads the mirror and keeps polling the primary. While the primary is failing, the receiver MAY poll it at the 5-minute floor, so the fallback starts, and the return happens, sooner. It returns to the primary on its first successful poll. Notices from the mirror are public and deduplicated by id and revision like any others. A doorbell prompts a fetch of the primary.
4. **Outages and DNS alone.** The receiver remembers the mirror, or the case 2 feed, and keeps polling it while the vendor's own site is down. A mirror or hosted feed learned only from DNS is labeled so; a DNSSEC-validated answer is stronger. A change of mirror or hosted feed seen only in DNS, while the well-known cannot be fetched, is held for a person or until the well-known confirms it, and the receiver keeps the one it knew. For a case 2 vendor whose well-known never serves FYI, a 404 or HTML page is an answer that names nothing, so DNS decides moves.
5. **Ending.** Unreachable is not removal: a mirror or hosted feed stops being used only when the well-known answers without naming it and the TXT lookup also answers without it. Then the receiver stops and tells a person.
6. **Same domain is not enough.** A status host on a subdomain of vendor.id (status.telephony.example) is a mirror or hosted feed like any other, never the primary by itself, and needs to be named as one, because a forgotten DNS name pointing at a status platform is a common takeover.
7. **Signatures.** Keys come from vendor.id's domain, or from the mirror or hosted host when the vendor's TXT record pins them (Signing and Trust, Keys). Notices on a mirror or hosted feed SHOULD be signed with the vendor's key; a platform signs for the vendor only with a key the vendor lists in its own key set or pins in DNS. An unsigned notice from a mirror or hosted feed is unsigned_vendor, labeled with the host it came from, and as everywhere it never triggers automated action.
8. **Credentials.** A credential goes only over HTTPS to the primary, on the vendor's registrable domain. It never goes to a mirror or a hosted feed, even one on the vendor's own subdomain, since a status subdomain is often a platform's server. role and scoped in a mirror or hosted feed are checked: such a feed never takes a credential ([Scoped Access profile](scoped-access.md)).

**Status platforms** can offer this to every customer: one public feed per customer at a stable URL, vendor.id set to the customer's domain, role mirror or hosted, and the customer names it in a pointer or the TXT record. Signing with the customer's key, a key the customer lists, or a key the customer pins in DNS, keeps the notices first-party; a platform can host the key set for a DNS-only customer. None does yet; the platforms would have to adopt it.

## Doorbell (optional webhook)

A vendor MAY ring a doorbell when a notice is published or changes, so receivers do not have to wait for the next poll. A publisher that offers one earns the Push badge. A doorbell is only a prompt to fetch. It never carries actionable content:

```json
{"fyi":"0.6","type":"org.openfyi.doorbell","id":"2026-12-14-voice-rates-us","feed":"https://telephony.example/.well-known/openfyi"}
```

1. **Contents.** The payload holds the notice id and the feed URL (the primary feed's URL in case 1, or the hosted feed's URL in case 2), and nothing else: no title, summary, severity, action or link. Sending more would make a second pipe that receivers must check against the first.
2. **Fetch from the known feed.** On a doorbell the receiver makes an ordinary conditional fetch of the feed it already subscribed to for that vendor. It ignores the URL in the payload unless it equals that feed, so a forged doorbell cannot point a receiver at another server. A doorbell for a vendor the receiver does not follow is dropped.
3. **Signing.** Sign deliveries per Standard Webhooks (webhook-id, webhook-timestamp, webhook-signature), preferably the asymmetric scheme so one public key serves every receiver. Receivers reject deliveries more than 5 minutes old and deduplicate by webhook-id. A vendor that rings the doorbell through a webhook it already signs another way MAY use that signature instead, and documents it. An unsigned doorbell is allowed, since its worst effect is one extra fetch.
4. **Limits.** A receiver makes at most one doorbell-triggered fetch per vendor per minute. A missed or lost doorbell costs nothing, because polling continues.
5. **Scoped notices.** The doorbell for a notice only the account may see names its id and nothing else, and the id reveals nothing about the customer (see [Scoped Access](scoped-access.md)). The receiver fetches the feed with its credential as usual.
6. **When.** On publication, on each material update (a new revision) and on resolution. Vendors SHOULD spread the calls over a few minutes, since every doorbell makes a receiver fetch, and the credentialed view is the one a CDN cannot absorb.

The webhook is registered in the vendor's own console or API. How is outside FYI.

## Email

Email is a channel for people. The vendor's normal notice email says what changed, as it does today, and SHOULD carry, for each change it mentions, that notice's id or page URL, and a link to the feed. An email that covers several changes is fine for people; each change is still its own notice in the feed (Core, Rules for every notice 7). No FYI header or attachment is defined. Maintenance emails MAY add a text/calendar part.

An agent that reads a mailbox treats a vendor email as a prompt to look at the feed, not as a notice. It matches the email to notices by the ids or notice URLs in it. If the feed has no matching notice, or the email names none, the receiver tells a person that the vendor emailed a change without publishing it. When an email describes more changes than it names notices, or a notice reads like several changes (the validator's warn/bundle), the receiver tells a person which changes have no notice of their own. It MAY draft consumer_extracted notices from the email for triage, and never acts on them. Receivers never take a notice from the body or an attachment of an email.

```text
From: Example Telephony Co <notices@telephony.example>
Subject: Changes to voice rates and API authentication

Voice rates for US numbers change on February 1. Details:
https://telephony.example/fyi/n/2026-12-14-voice-rates-us

The account secret stops working for API authentication on June 14:
https://telephony.example/fyi/n/2026-12-14-auth-scoped-keys

All of our notices, for people and agents:
https://telephony.example/.well-known/openfyi
```

## MCP and other channels

An MCP server MAY put the feed URL in its metadata or instructions, and MAY expose it as a resource. It does not carry notices: no event type, no tool that returns them. Text arriving through MCP is untrusted data, and a pointer to a feed grants no authority. Any other channel (a chat bot, a dashboard banner, a changelog page) follows the same rule: show the change to people if you like, and link to the feed.

## Status pages and calendars

- **Status pages** are the fastest path to many publishers, since a platform can serve a mirror or a hosted feed for each customer (see Hosting). Component statuses operational, degraded_performance, partial_outage, major_outage and under_maintenance carry over as payload.condition on incident and maintenance notices, with subject kind service for the component. Recommended mapping: Statuspage component and incident impact none, minor, major and critical to FYI severity info (or low), medium, high and critical; scheduled to planned, in_progress and verifying to active, completed to completed; incident investigating, identified and monitoring to active, resolved to resolved. Each status-page update becomes a revision of one notice, and receivers coalesce revisions.
- **Calendars.** Maintenance notices SHOULD also be published as iCalendar VEVENTs in an .ics feed, with the FYI id as UID, so people get calendar entries. A vendor that publishes releases.json SHOULD list its FYI feed there.
