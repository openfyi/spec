# Incubating: Matching

Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../spec/core.md).

A notice says what changed. A receiver still has to work out whether it uses the thing that changed, and affects names only products, APIs, components, regions, plans and versions. A breaking_change can say that a request parameter changed, but has no field for which one. This document adds an optional list, uses, to each affects entry. It names what is affected as the vendor's own API documentation names it, so a receiver can compare it with what it sends and reads. [Relevance](relevance.md) uses the same shape for its signals. Incubating: it needs at least one publisher and one receiver using it before it can graduate.

## A use

affects[].uses holds 1 to 20 uses. affects[].match says whether all of them (the default) or any of them must be true. When a notice has several affects entries, one matching entry is enough. A purely additive change has nothing to match, because nobody uses the new thing yet; [Relevance](relevance.md) is for that.

| Member | Req | Meaning |
|---|---|---|
| kind | MUST | parameter, response_field (including a column in a file the vendor delivers), webhook_event, any [subject.kind](../spec/vocabularies.md#types-with-the-words-vendors-use) value such as endpoint, model, sdk, config_format or limit, or x-DOMAIN/NAME. The first three are kinds of use, not of subject: a changed default has subject.kind setting and a use of kind parameter. |
| name | MUST unless kind is x- | The name, spelled as in the vendor's API documentation, or a list of 1 to 50 names, any of which counts. An endpoint ending in * stands for every path that starts with what comes before it; a * anywhere else has no meaning. An endpoint with no HTTP method means any method. |
| condition | MAY (default present) | present, absent, at_least, at_most or equals. |
| value | MUST for at_least, at_most and equals | A string, number or boolean, compared with the value the receiver uses. For an sdk or api_version it is a version, compared as one. |
| unit | MAY | The unit of value, when it has one. |
| lookback | MAY | How far back to look, as an ISO 8601 duration such as P30D. |
| definition | MUST when kind is x- | An https link, for a person, to what the kind measures. |

Schema: schema/matching.schema.json. notice.schema.json does not refer to it, so a malformed list never makes a notice invalid: a receiver ignores the list and keeps the notice, and validators warn.

A deprecation that concerns only large CSV exports (examples/matching/deprecation-parameter.json):

```json
{
  "fyi": "0.6",
  "id": "2027-02-01-export-format-csv-large",
  "revision": 1,
  "vendor": {
    "id": "data.example"
  },
  "type": "deprecation",
  "subject": {
    "kind": "endpoint",
    "id": "exports"
  },
  "severity": "low",
  "status": "planned",
  "title": "CSV exports above 100,000 rows are deprecated",
  "summary": "CSV exports with a row limit above 100,000 are deprecated. Smaller CSV exports and all Parquet exports are unchanged. No removal date is set.",
  "published_at": "2027-02-01T17:00:00Z",
  "effective_at": "2027-03-01T00:00:00Z",
  "affects": [
    {
      "api": "data API",
      "match": "all",
      "uses": [
        {
          "kind": "endpoint",
          "name": "POST /v1/exports"
        },
        {
          "kind": "parameter",
          "name": "format",
          "condition": "equals",
          "value": "csv"
        },
        {
          "kind": "parameter",
          "name": "row_limit",
          "condition": "at_least",
          "value": 100001
        }
      ]
    }
  ],
  "payload": {
    "replacement": "format parquet",
    "behavior_after": "Unchanged until a removal is announced in its own notice."
  }
}
```

## What a condition is about

A condition on a parameter or response_field is about one call, and any one call is enough. So absent on a parameter means that at least one call omits it, which is what matters when a default changes, even if other calls send it. Alone, that would match almost every receiver, so a parameter or response_field with condition absent MUST have an endpoint, model or webhook_event beside it, with match all; validators warn. With match all, uses that describe a call must be true of the same call: a parameter counts only in calls to the endpoint named beside it. For every other kind, absent means that the receiver does not use the thing at all.

## Three answers

A receiver compares each use with its own setup, and the answer is one of three:

| Answer | When |
|---|---|
| match | The receiver knows the condition is true. |
| no match | The receiver knows the condition is false. |
| can't tell | Anything else: an x- kind it has no mapping for, a value set at run time or in the vendor's console, code it cannot see, two values it cannot compare. |

- **all:** no match if any use is no match; otherwise can't tell if any use is; otherwise match.
- **any:** match if any use matches; otherwise can't tell if any use is; otherwise no match.
- When absent means not used at all, it is a match only if the receiver can see all of its use of the vendor. Otherwise it is can't tell.

## Rules

1. This vendor only. A use counts only in calls to the notice's own vendor, narrowed by subject and affects. Names such as temperature exist at many vendors.
2. Really used. A name in a comment, in documentation or in code that never runs is not a use. How a receiver finds its uses is its own business, but it SHOULD say where it looked: no match in the repository, not no match. A search of the code misses scripts, consoles and calls made by hand.
3. No match never hides a notice. A vendor's list can be incomplete and a receiver can miss a use. For affects, no match MAY lower the receiver's own priority; the receiver still keeps and shows the notice.
4. Can't tell means maybe affected. For affects it goes to a person, as promptly as the notice's severity calls for.
5. Checking again. A receiver that keeps notices and matches uses SHOULD check again when its own setup changes, not only on a timer: a deprecation that did not apply when it arrived applies once the receiver starts using the parameter. It checks notices whose status is planned or active, until expires_at, or for as long as the feed lists the notice when it has none. The answer can also go back to no match, when the receiver stops using it. A new revision replaces the kept copy and is checked afresh. A retracted, cancelled or expired notice is not checked.
6. Matching is local. The receiver reports nothing about the answer to the vendor.
7. An answer is not permission. The trust rule applies unchanged: a match on an unsigned or unverified notice never triggers an automated action.

## Open questions

1. Is subject.kind plus three the right list of kinds? A voice or a network address range, for example, needs an x- kind today.
2. Should a vendor be able to say that its list is complete?
