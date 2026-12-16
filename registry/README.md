# Registry (snapshot)

Machine-readable vocabularies for FYI v0.6, extracted from [spec/vocabularies.md](../spec/vocabularies.md), the core and the profiles (all in the combined [spec/fyi-v0.6.md](../spec/fyi-v0.6.md)) and the v0.6 notice schema. Each entry's `added_in` says whether it was in the v0.5 snapshot. One value left in v0.6: the ack status `misdirected` (misdirected notices now get a [misdirected report](../schema/misdirected-report.schema.json)).

Every extensible vocabulary also accepts values of the form `x-DOMAIN/NAME` (schema pattern `^x-[a-z0-9.-]+/[a-z0-9_]+$`), with an inline fallback field where the spec names one. Severity and proof conditions are closed lists (no extensions).

Entries with a definition come from the spec's tables. Entries with `definition: null` are values the spec lists but does not define one by one. They are here so tools have the values, and so a definition-writing pass has a place to land.

| File | Vocabulary | Definitions |
|---|---|---|
| account-reason-codes.json | account_status reason codes (`payload.reason_code`) | values only |
| account-status-values.json | account_status status values (`payload.status`) | values only |
| ack-statuses.json | Ack statuses (`ack status`) | yes |
| actions.json | Suggested actions (`suggested_actions[].action`) | yes |
| breaking-change-surfaces.json | Breaking-change surfaces (`payload.surface`) | values only |
| consequences.json | Consequences (`requirement.consequence`) | values only |
| id-sources.json | Id sources (`scope.id_source`) | values only |
| limits.json | Limits (`payload.items[].limit`) | values only |
| link-relations.json | Link relations (`links[].rel`) | values only |
| observed-signals.json | Observed signals (`ack_request.proof.methods[].signal`) | yes |
| origin-kinds.json | Origin kinds (`origin.kind`) | values only |
| proof-conditions.json | Proof conditions (`ack_request.proof.methods[].condition`) | values only |
| proof-methods.json | Proof methods (`ack_request.proof.methods[].method`) | yes |
| related-relations.json | Related-notice relations (`related[].rel`) | values only |
| relay-subtypes.json | Relay subtypes (`origin.subtype`) | yes |
| relay-targets.json | Relay targets (`scope.relay.to`) | values only |
| resource-kinds.json | Resource kinds (`scope.resources[].kind`) | values only |
| roles.json | Roles (`scope.roles[]`) | values only |
| scope-visibility.json | Scope visibility (`scope.visibility`) | values only |
| segment-dimensions.json | Segment dimensions (`scope.segments[].dimension`) | values only |
| severities.json | Severity (`severity`) | values only |
| source-systems.json | Source systems (`source.system`) | values only |
| statuses.json | Status (`status`) | yes |
| subject-kinds.json | Subject kinds (`subject.kind`) | values only |
| types.json | Types (kinds of change) (`type`) | yes |
| usage-threshold-states.json | usage_threshold states (`payload.state`) | values only |
| incident-conditions.json | incident and maintenance conditions (`payload.condition`) | values only |

Every entry is **provisional**. The process is in [spec/vocabularies.md, Registry process](../spec/vocabularies.md#registry-process); propose changes by pull request as described in [CONTRIBUTING.md](../CONTRIBUTING.md). A test (`tools/validate/test/registry.test.mjs`) keeps these files in sync with the JSON Schemas and checks that the payload vocabularies appear in the spec.
