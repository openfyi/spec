# Open questions

Every question the v0.6 draft leaves open, from [docs/CHANGELOG.md](CHANGELOG.md) ("Open questions at v0.6"), written so each can become one GitHub issue. Items 1 to 12 carry over from v0.5; 13 and 14 are new with the core-plus-profiles split; 15 to 18 came with hosting on other domains, observers and scoped access changes. Decisions already made are in the CHANGELOG under each version.

To create the issues after the repository is public, use the **Open question** issue template, or the commands in [docs/LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md). Suggested labels are listed per question; create them first. The same text is in [questions.json](questions.json).

## 1. add_funds: a human-only action?

**Issue title:** `Open question: add_funds: a human-only action?`  
**Labels:** open-question, vocabulary, commerce  
**Spec:** Commerce (incubating, stub); Suggested actions in spec/vocabularies.md

**Issue body:**

> **The question.** add_funds: the review proposes a human-only add_funds action so a low-balance notice can name the step. v0.4 decided that core carries no spending actions, and add_funds names a spend even if a person performs it, so v0.5 and v0.6 do not add it. Options: add it as human-only like update_payment_method, or leave it to the Commerce extension and use review plus a billing link. Steward decision needed.
>
> **Where it lives.** Commerce (incubating, stub); Suggested actions in spec/vocabularies.md.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 1. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 2. Exhaustion as a revision or a type

**Issue title:** `Open question: Exhaustion as a revision or a type`  
**Labels:** open-question, vocabulary, usage-threshold  
**Spec:** Usage and Account profile

**Issue body:**

> **The question.** Exhaustion as a revision or a type: since v0.5, exhaustion is a usage_threshold revision with payload.state exhausted, which keeps the type list stable. A dedicated type would be easier to route. Keep the revision?
>
> **Where it lives.** Usage and Account profile.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 2. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 3. data_handling: core on releases, or only in terms_change?

**Issue title:** `Open question: data_handling: core on releases, or only in terms_change?`  
**Labels:** open-question, payload  
**Spec:** Payload members by type in spec/vocabularies.md

**Issue body:**

> **The question.** data_handling: since v0.5, training and retention facts sit on release payloads and terms_change. Should it be core on releases or only in terms_change?
>
> **Where it lives.** Payload members by type in spec/vocabularies.md.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 3. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 4. Recommended timing: guidance or conformance?

**Issue title:** `Open question: Recommended timing: guidance or conformance?`  
**Labels:** open-question, conformance  
**Spec:** Severity and deadlines (core); Conformance (core)

**Issue body:**

> **The question.** Recommended timing: should the new timing table stay SHOULD guidance, or become conformance criteria for a future level?
>
> **Where it lives.** Severity and deadlines (core); Conformance (core).
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 4. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 5. error_signal: one signal, or a list?

**Issue title:** `Open question: error_signal: one signal, or a list?`  
**Labels:** open-question, payload, usage-threshold  
**Spec:** Usage and Account profile

**Issue body:**

> **The question.** error_signal: v0.6 adds protocol and protocol_status for pauses that do not show as HTTP. Is one signal per notice enough, or do receivers need a list (for example several codes across APIs)?
>
> **Where it lives.** Usage and Account profile.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 5. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 6. Directory continuity

**Issue title:** `Open question: Directory continuity`  
**Labels:** open-question, directory  
**Spec:** Signing and Trust profile, Vendor directory (experimental)

**Issue body:**

> **The question.** Directory continuity: who runs it, how it is mirrored, and what happens if openfyi.org ever lapses. Is the 7 day delay on pin changes right?
>
> **Where it lives.** Signing and Trust profile, Vendor directory (experimental).
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 6. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 7. Trust warning wording

**Issue title:** `Open question: Trust warning wording`  
**Labels:** open-question, trust-model  
**Spec:** Signing and Trust profile, Trust tiers

**Issue body:**

> **The question.** Trust warning wording: should the spec define fixed labels and levels so every service shows the same thing, or leave them to each service?
>
> **Where it lives.** Signing and Trust profile, Trust tiers.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 7. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 8. Key lapse recovery

**Issue title:** `Open question: Key lapse recovery`  
**Labels:** open-question, signing  
**Spec:** Signing and Trust profile, Signed-once, always-signed, rotation and compromise

**Issue body:**

> **The question.** Key lapse recovery: is waiting 7 days for a re-pin, plus human approval, workable, and should the directory be allowed to corroborate it?
>
> **Where it lives.** Signing and Trust profile, Signed-once, always-signed, rotation and compromise.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 8. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 9. Relay depth cap and subtypes

**Issue title:** `Open question: Relay depth cap and subtypes`  
**Labels:** open-question, relay  
**Spec:** Relays, Aggregators and Observers (incubating)

**Issue body:**

> **The question.** Relay: is a default depth cap of 3 right, and are the four subtypes enough (for example distributor or white-label)?
>
> **Where it lives.** Relays, Aggregators and Observers (incubating).
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 9. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 10. Misdirected reports from non-customers

**Issue title:** `Open question: Misdirected reports from non-customers`  
**Labels:** open-question, misdirected  
**Spec:** Ack and Proof (incubating), Misdirected notices

**Issue body:**

> **The question.** Misdirected reports from non-customers: is an unauthenticated, rate-limited address acceptable, and what regulatory duties does a report trigger for the vendor?
>
> **Where it lives.** Ack and Proof (incubating), Misdirected notices.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 10. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 11. Registry process

**Issue title:** `Open question: Registry process`  
**Labels:** open-question, registry, governance  
**Spec:** Registry process in spec/vocabularies.md; GOVERNANCE.md

**Issue body:**

> **The question.** Registry process: is 14 days the right review window, and what is the trigger for moving from steward approval to neutral governance?
>
> **Where it lives.** Registry process in spec/vocabularies.md; GOVERNANCE.md.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 11. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 12. Commerce profile: who writes it, and when?

**Issue title:** `Open question: Commerce profile: who writes it, and when?`  
**Labels:** open-question, commerce  
**Spec:** Commerce (incubating, stub)

**Issue body:**

> **The question.** Commerce extension: who writes it, and when?
>
> **Where it lives.** Commerce (incubating, stub).
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 12. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 13. Should Usage and Account, and Scoped Access, stay stable before a vendor publishes them?

**Issue title:** `Open question: Should Usage and Account, and Scoped Access, stay stable before a vendor publishes them?`  
**Labels:** open-question, profile-status  
**Spec:** Usage and Account profile; Scoped Access profile; profile status labels

**Issue body:**

> **The question.** Usage and Account notices are labeled stable and Scoped Access stable; should either be experimental until a vendor publishes them?
>
> **Where it lives.** Usage and Account profile; Scoped Access profile; profile status labels.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 13. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 14. Accept the shorthand "scope": "public"?

**Issue title:** `Open question: Accept the shorthand "scope": "public"?`  
**Labels:** open-question, schema  
**Spec:** The notice object (core); Scoped Access profile

**Issue body:**

> **The question.** Should the shorthand "scope": "public" be accepted, or stay invalid as in v0.6?
>
> **Where it lives.** The notice object (core); Scoped Access profile.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 14. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 15. The _openfyi DNS TXT record format

**Issue title:** `Open question: The _openfyi DNS TXT record format`  
**Labels:** open-question, trust-model, registry  
**Spec:** Delivery profile, Hosting the feed elsewhere; docs/RATIONALE.md, Registrations plan

**Issue body:**

> **The question.** The _openfyi TXT record: are the tag names (v, feed, keys) and the "more than one record means none" rule right, and should keys stay in the same record as the feed?
>
> **Where it lives.** Delivery profile, Hosting the feed elsewhere; docs/RATIONALE.md, Registrations plan.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 15. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 16. Status platforms as delegated hosts

**Issue title:** `Open question: Status platforms as delegated hosts`  
**Labels:** open-question, origin, signing  
**Spec:** Delivery profile, Hosting the feed elsewhere and Status pages

**Issue body:**

> **The question.** Status platforms: delegation only helps once platforms serve per-customer feeds. Which platform goes first, and should the spec say more about platforms signing for customers?
>
> **Where it lives.** Delivery profile, Hosting the feed elsewhere and Status pages.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 16. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 17. Observers: alert-only, or opt-in pauses?

**Issue title:** `Open question: Observers: alert-only, or opt-in pauses?`  
**Labels:** open-question, origin, trust-model  
**Spec:** Relays, Aggregators and Observers profile, Observers; Signing and Trust profile, Trust tiers

**Issue body:**

> **The question.** Observers: should a receiver ever let a monitor trigger pauses, or should observer notices stay alert-only with no opt-in?
>
> **Where it lives.** Relays, Aggregators and Observers profile, Observers; Signing and Trust profile, Trust tiers.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 17. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.

## 18. List the caller's accounts in the credentialed view?

**Issue title:** `Open question: List the caller's accounts in the credentialed view?`  
**Labels:** open-question, privacy, schema  
**Spec:** Scoped Access profile, Privacy and audience binding

**Issue body:**

> **The question.** _openfyi.accounts: should the credentialed view list the caller's own account ids, so receivers need not configure them?
>
> **Where it lives.** Scoped Access profile, Privacy and audience binding.
>
> Source: docs/CHANGELOG.md, "Open questions at v0.6", item 18. Answers with a real example (a vendor you run or depend on, or a receiver you operate) are the most useful.
