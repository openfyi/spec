# Implementations

Implementations are listed here when their authors say they exist. No implementation is endorsed or required, and the steward's own is not privileged. To add yours, send a pull request that adds a row, with a link and an honest status.

| Implementation | Role | Status |
|---|---|---|
| [Streta](https://streta.ai) | Publisher and Receiver | Active |

## Reference tools in this repository

These check the spec; they are not products.

| Tool | What it does |
|---|---|
| [tools/validate](tools/validate/) | Validates notices, feeds, acks, ack responses and misdirected reports; separates errors from warnings (`--strict` fails on warnings); lints for agent-addressed text; prints digests and verifies signatures against a key set you supply |
| [tools/from-feed](tools/from-feed/) | Converts an RSS or Atom changelog to unsigned L0 notices marked for review |
| [tools/build-spec.mjs](tools/build-spec.mjs) | Builds the one-page spec, spec/fyi-v0.6.md, from the split files |

## Roles

- **Publisher** (vendor, relay or aggregator): conforms at **L0 Publish** (valid notices at a well-known URL) or **L1 Signed**, plus capability badges: **Push**, **Scoped**.
- **Receiver**: a **Reader** (fetches, validates, shows) or a **Policy receiver** (applies its own policy). Either way, unsigned or unverified notices never trigger automated action.

See Conformance in [spec/core.md](spec/core.md).
