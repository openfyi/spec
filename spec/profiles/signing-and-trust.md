# Profile: Signing and Trust

Status: Stable. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../core.md).

This profile defines how notices are signed and verified, how receivers decide how far to trust a notice, and what happens when keys change or are compromised. A publisher that implements it is at L1 Signed. It applies the [Core](../core.md) trust rule: unsigned or unverified notices never trigger automated actions.

## Before you start signing

Signing is optional, and hard to undo. Once a receiver has verified a vendor's signature, it rejects that vendor's unsigned notices. Before signing its first public notice, a vendor decides:

1. Where the private key is kept, and who or what can use it. Never in the repository or anywhere the public site serves.
2. Where the backup key is kept. A second key stays offline and is listed in the key set from the first day.
3. Who acts when a key is lost or stolen, and how customers are told. A planned key change is a rotation and needs no alarm. For a stolen key, the vendor removes it at once and publishes a critical security notice that names it, signed with the backup key; without a backup, no notice can prove the news is real.
4. That it intends to keep signing. Stopping takes a last signed notice, and a person at each receiver confirms it.

Practice first with a test key on a feed that is not public. The rules are in [Signed-once, always-signed, rotation and compromise](#signed-once-always-signed-rotation-and-compromise).

## Keys

The publisher serves a JWK Set (RFC 7517) of Ed25519 public keys at the URL named by keys in the feed's _openfyi object, normally https://VENDOR-DOMAIN/.well-known/openfyi-keys. Each key has a kid. Keys MUST be fetched from vendor.id's own domain, never from a notice, a feed item or an email. The _openfyi DNS TXT record ([Delivery profile](delivery.md#hosting-primary-mirror-and-hosted-feed)) MAY pin keys with its keys tag, a list of RFC 7638 SHA-256 thumbprints. When the record lists keys, a key in the set whose thumbprint is not listed is rejected, not held.

Mirrors, hosted feeds and DNS-only vendors. When the feed is on a mirror or a case 2 hosted feed ([Delivery profile](delivery.md#hosting-primary-mirror-and-hosted-feed)), the key set is still fetched from vendor.id's own domain, unless the vendor cannot serve it there (a marketing site on a site builder, for example). Then the key set MAY be hosted on the mirror or hosted feed's host, and a receiver trusts it only when the vendor's TXT record pins keys and every key it uses is pinned: the pin, under the vendor's own DNS, stands in for the vendor's domain. A receiver that cannot read the TXT record does not trust a key set off the vendor's domain, and the notices stay unsigned_vendor or unverified. Without a pin, keys MUST come from vendor.id's own domain. Keys on any other host are never trusted. Rotating a key that is pinned in DNS also means updating the TXT record; while a new key is not pinned, notices signed with it are unverified. A key MAY carry listed_at, the time it was first published in the set. A status platform that signs for a vendor uses a key the vendor lists in its own key set.

## Signing and verification

1. Signing input. Take the notice object with the top-level signature member removed and nothing else changed: unknown fields and an embedded upstream (with its own signature) stay in. Serialize it with the JSON Canonicalization Scheme (RFC 8785) and encode as UTF-8. Those bytes are the signing input.
2. Sign. A detached JWS (RFC 7515, Appendix F) with protected header {alg Ed25519, kid, typ openfyi-notice+jws}. The signing input is the JWS payload: it is base64url-encoded to compute the signature, as in any JWS, then left out. Ed25519 is the name RFC 9864 registers in place of the deprecated EdDSA; the cryptography is the same, so a library that knows only the old name can be told the new one. signature.jws is the compact serialization with an empty payload part (header..signature). signature.alg and kid repeat the header; receivers use the protected header and reject a mismatch, any other alg (the old name EdDSA included), a key that is not Ed25519, and a header with crit or b64.
3. Verify. Fetch the key set named by _openfyi.keys in the feed of vendor.id (normally /.well-known/openfyi-keys on that domain), never from the notice or an email; see Keys for mirrors, hosted feeds and DNS pins. Remove signature, rebuild the signing input, verify. The receiver uses the parsed object it verified, never a second parse of the text, and SHOULD reject JSON with duplicate member names, because parsers disagree about which one counts. Then check scope against the receiver's own accounts.
4. Digest. The notice digest is sha256: followed by the unpadded base64url SHA-256 of the signing input. The same value is used in misdirected reports and test vectors, so a digest identifies a notice's content independent of its signature.
5. Relay and aggregator embedding. A relay puts the upstream notice, exactly as received and still signed, in the top-level upstream field; an aggregator carrying a vendor's scoped notice does the same. upstream is inside the outer signed bytes. The receiver verifies the outer signature against vendor.id's keys, then verifies upstream on its own (remove upstream.signature, canonicalize, verify against upstream.vendor.id's keys), and checks that origin.relayed_from matches upstream's vendor.id, id and revision and that upstream.scope.relay.permitted is true for a relay. upstream's scope names the relayer's account, not the receiver's; the receiver applies its own account check to the outer notice. A relay of a relay nests; receivers MAY cap depth (3 is a sensible default).
6. Other signed objects. Ack receipts, rotation statements and directory entries are signed the same way. Doorbell webhooks are signed per Standard Webhooks or with the vendor's existing webhook signature ([Delivery profile](delivery.md#doorbell-optional-webhook)); that signature covers the delivery, not a notice. The feed items themselves are not signed: the notice inside each is.

Every example in examples/ is signed with test-only keys published in examples/keys/test-keys.jwks.json (each private key's seed is the SHA-256 of openfyi-test-vector:KID, so anyone can reproduce the signatures). The reference implementation is signNotice in [tools/validate/src/signing.mjs](../../tools/validate/src/signing.mjs); `fyi-validate sign --key <private JWK Set> --kid <kid> <notice.json>` signs a notice with it and writes the signed notice to standard output. The protected header of Example 3 decodes to {"alg":"Ed25519","kid":"2026-12","typ":"openfyi-notice+jws"}, and its digest is sha256:va-k5qpAv7M71V_KkyUYSxLPUTLvfl7pjs7M-LzJPNQ.

## Trust tiers

| Trust tier | What it is | What the label tells the receiver |
|---|---|---|
| verified_vendor | Signature verifies against the vendor's key set, from its own domain or, when pinned in DNS, from its mirror or hosted feed host. | Signed by the vendor itself. Whether to act on it automatically is the receiver's own policy. |
| verified_relay, verified_aggregator | Signed by the republisher's own key; any embedded upstream signature also verifies. | Signed by the relay or aggregator: the relay speaks for its own service to its customer; an aggregator reports public facts about another vendor. |
| verified_observer | Signed by an observer's own key: a monitor's measurement of a service it watches (Relays, Aggregators and Observers profile). | A monitor's report, labeled with the observer's name, never the watched vendor speaking. |
| unsigned_vendor | Fetched over HTTPS from the vendor's own domain, or from its mirror or hosted feed, with no signature. | Unsigned, labeled with the host it came from. No automated actions (the trust rule). |
| unverified | Signature fails, key unknown or removed, a notice lifted from an email or a feed copy, or an unsigned notice from a vendor that has signed before. | Not verified: held and shown to a person. No automated actions (the trust rule). |
| consumer_extracted | Structured by the receiver from prose. | Structured by the receiver itself; shown with that label. |

1. Services that show notices (aggregators, directories, dashboards, receiver SDKs) SHOULD show each notice's trust tier and SHOULD warn on unsigned_vendor and unverified notices, for example 'Unsigned notice: the sender could not be verified'. A directory SHOULD show the same warning next to a vendor that publishes only unsigned feeds. The wording is a recommendation.
2. Unsigned notices are allowed so that adoption can start with a changelog script. The warning is deliberate pressure toward signed feeds.

## Signed-once, always-signed, rotation and compromise

1. A feed advertises signing: {state, since}, with its key set URL in _openfyi.keys. signing defaults to {state: unsigned} when absent. A receiver that has ever verified a signature from vendor.id, or sees state signed, MUST pin that vendor as signing, and MUST reject unsigned notices that claim that vendor.id. Rejected means: not accepted as a notice, kept only as an unverified security event for a person.
2. Key rotation. A vendor SHOULD publish the new key in its key set at least 30 days before using it and keep the old key listed until its notices have expired. A key set SHOULD include a rotation statement, signed by the old key, naming the new kid. A notice signed by a new kid that is in the vendor's key set and covered by a rotation statement is accepted. If there is no rotation statement, the receiver holds the notice and alerts a person unless this receiver has known the key in the vendor's set for at least 7 days. listed_at is informative: it can make the wait longer, never shorter, because whoever controls the key set controls listed_at.
3. Lapse. If the pinned keys expire or disappear without a replacement, notices are unverified, never accepted as unsigned. Recovery needs both the vendor re-publishing a key set (on its own domain, or on its mirror or hosted feed host under a DNS pin) and a person at the receiver approving a re-pin; a DNS TXT pin or the optional directory entry can corroborate it. Receivers SHOULD wait 7 days before accepting a re-pin unless a person approves sooner.
4. Deliberate discontinuation. A vendor that stops signing publishes a last notice, signed with its current key, of type announcement with payload change signing_discontinued and an effective_at. After that date a receiver acts on it only after a person confirms it with the vendor through another channel; a receiver never unpins automatically. Until then the vendor stays pinned, and its unsigned notices are unverified.
5. Lost or compromised key. The vendor removes the key from its key set at once and publishes a security notice, severity critical, signed by a different, uncompromised key if one exists, naming the compromised kid and the window during which it may have been misused; it also alerts customers by other channels. Receivers MUST stop accepting notices signed by a kid that has been removed from the key set, SHOULD re-examine any automated action taken on notices signed by that kid during the stated window, and treat later notices as unverified until a new key is pinned (the lapse path). A vendor SHOULD keep a second, offline signing key listed in its key set for exactly this case.

## Severity policy

An L1 feed MUST carry severity_policy, a link to a short page explaining how the vendor rates severity. It may be hosted by the vendor or by the optional directory. Vendors SHOULD review their own distribution: if most notices are high or critical, the scale has drifted.

## Vendor directory (experimental)

openfyi.org may host an optional directory of vendors. It is not running yet; until it is, vendors host their own severity policy and receivers rely on the vendor's key set. The vendor's own feed stays authoritative; the directory makes good practice easy and visible.

| Directory entry | Detail |
|---|---|
| Registration | The vendor proves control of its domain (a DNS TXT token at _openfyi, or a file under /.well-known/) and submits an entry by pull request or form. |
| Discovery | Feed URL, ack endpoint, conformance level (L0 or L1) and badges, delivery channels. |
| Key pinning | SHA-256 fingerprints of current signing keys, with a signing state (signed, unsigned). Advisory: receivers compare it with the key set served by the vendor and flag differences. |
| Severity policy | Hosted at openfyi.org/v/DOMAIN/severity from text the vendor provides at registration, so the vendor does not need to host it. The feed's severity_policy field can point there. |
| Contact | Where to report misdirected notices and notice problems. |
| Published as | Static signed JSON (for example /directory/v1/DOMAIN.json), mirrored in the public repository, so anyone can copy or self-host it. |

1. Optional for everyone. Vendors need not register; receivers MUST NOT require a directory entry to accept a notice.
2. The vendor's feed wins on facts about the feed itself. The directory wins only as a pin check: a key that differs from the directory's fingerprint is flagged for a person, not rejected or accepted automatically.
3. Directory changes to keys or the feed URL take effect after a 7 day delay and are announced in the vendor's feed, so a hijacked directory account cannot swap a pin silently.
4. Unsigned vendors are listed with the warning from the trust model. That is the forcing factor, intentionally visible.
5. The directory holds only public vendor data. It never holds customer data, notices for individual customers, or credentials.
