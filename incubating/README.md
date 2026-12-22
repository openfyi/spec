# Incubating

Incubating documents are kept here for comment and experiment. They are **not part of v0.6 conformance**: no conformance level or badge depends on them, and they may change, graduate into a profile, or be dropped.

| Document | What it covers |
|---|---|
| [Ack and Proof](ack-and-proof.md) | Acknowledgements, proof of fix, misdirected reports |
| [Relays, Aggregators and Observers](relays-and-aggregators.md) | Notices passed on by resellers and aggregators, and monitors' reports on services they watch |
| [Commerce](commerce.md) | Reserved for actions that spend money |
| [Matching](matching.md) | Naming what a change affects as the vendor's API names it, so a receiver can check whether it uses it |
| [Relevance](relevance.md) | What a change is for and when it is useful, in general or to one customer |

The launch set is [Core](../spec/core.md) and the profiles Signing and Trust, Delivery, Scoped Access, Usage and Account notices, and Receiver Safety. The reference validator still checks the incubating ack, relay and observer shapes, so existing drafts keep validating. It checks matching and relevance too, mostly as warnings.
