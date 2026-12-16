# Signing test vectors

Reproducible vectors for the [Signing and Trust profile](../../spec/profiles/signing-and-trust.md): the bytes that are signed, the digest, and a detached unencoded JWS (RFC 7797) over them.

**The keys here are for tests only.** The private keys are published on purpose so anyone can reproduce the signatures. Never use them for anything real. Each key's seed is the SHA-256 of `openfyi-test-vector:<kid>`; Ed25519 signatures are deterministic, so re-signing gives the same bytes. These are the keys the v0.6 examples are signed with.

| File | What it is |
|---|---|
| `test-keys.jwks.json` | Public JWK Set, identical to `examples/keys/test-keys.jwks.json`: `2026-10`, `2026-11`, `2026-12`, `bk-2027-01`, `gw-2026-11`, `hc-2026-12`, `mc-2026-12` (the observer in example 10) |
| `test-keys.private.jwks.json` | The matching private keys (**test only**) |
| `notice-account-auth.json` | Example 3, verbatim (kid `2026-12`). Re-signing with the test key reproduces it byte for byte. Verifies. |
| `notice-account-auth.signing-input.txt` | The exact signing input: JCS (RFC 8785) of the notice without `signature`, UTF-8 |
| `notice-account-auth.digest.txt` | `sha256:` plus the unpadded base64url SHA-256 of the signing input. It is the digest the spec's misdirected report quotes. |
| `notice-account-auth.protected-header.json` | The protected header: `{alg: EdDSA, kid, typ: openfyi-notice+jws, b64: false, crit: [b64]}` |
| `notice-account-auth.tampered.json` | The same notice with the title changed after signing. Must not verify. |
| `notice-relay.json` | Example 7, verbatim: the upstream notice is signed by `bk-2027-01` and the whole relay notice, upstream included, by `hc-2026-12`. Both verify. |
| `notice-relay.digest.txt` | The relay notice's digest |
| `notice-relay.upstream-altered.json` | The relayer re-signed after altering the embedded upstream notice: the outer signature is valid, the upstream signature is not. |
| `ack-response-receipt.json` | The ack response example, verbatim. The receipt is a JWS over the response without its `receipt` member. Verifies. |
| `ack-response-receipt.tampered.json` | `recorded_at` changed after the receipt was signed. Must not verify. |
| `jcs-vectors.json` | Small canonicalization cases (member order, whitespace, escapes, numbers) |
| `manifest.json` | Which file must verify and which must fail (and which member carries the signature) |

Check one by hand:

```bash
npx fyi-validate --digest test-vectors/signing/notice-account-auth.json
npx fyi-validate --verify test-vectors/signing/test-keys.jwks.json test-vectors/signing/notice-account-auth.json
npx fyi-validate --verify test-vectors/signing/test-keys.jwks.json test-vectors/signing/ack-response-receipt.json
```
