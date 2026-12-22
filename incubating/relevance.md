# Incubating: Relevance

Status: Incubating. Not part of v0.6 conformance; it may change, graduate into a profile, or be dropped. Part of FYI, working draft v0.6 (December 15, 2026); Core is [core.md](../spec/core.md).

A release notice says what is new. An agent that depends on the vendor also needs the context: what the change is for, when it is useful, when it is not, and where to see how it works. The vendor knows most of this, and sometimes knows what one customer is trying to do. This document adds one optional object, relevance, that carries it. It is information, not a directive: the receiver decides what to do with it. Incubating: it needs at least one publisher and one receiver using it before it can graduate.

relevance is optional: a notice without it is complete, and publishing plain release notes is a full use of FYI. It also carries what release notes often leave out: when a change is useful, when it is not, and how a receiver can tell. Vendors should understand what it makes possible before deciding to leave it out. [Writing relevance](../docs/WRITING_RELEVANCE.md) shows how, with examples of what to say and what not to.

Typed facts come first. When payload, subject or affects already says it, as a release's modalities, realtime and context_window do for a model, relevance does not repeat it. Whether a change breaks something a receiver uses is a different question, answered by [Matching](matching.md).

## The object

| Member | Req | Meaning |
|---|---|---|
| use_cases | MUST | One to five use cases. |
| use_cases[].id | MUST | Unique and stable within the notice. |
| use_cases[].description | MUST | Plain text, 280 characters at most. Describes a situation, in the third person. |
| use_cases[].basis | MUST | Where the use case comes from (below), so a receiver can weigh it. |
| use_cases[].stated_at | MUST for stated_goal | When the customer said it. Goals go stale. |
| use_cases[].signals | MAY | One to five uses, in the shape [Matching](matching.md#a-use) defines. |
| use_cases[].match | MAY (default all) | all or any of the signals. |
| not_for | MAY | One to five {description, match, signals}: situations where the change is a poor fit. |

relevance is a top-level member of the notice. It is written for release and announcement, and MAY be used on limit_change, pricing_change and deprecation. It is not for removal, breaking_change or incident, where the question is whether the receiver is affected. Schema: schema/relevance.schema.json. notice.schema.json does not refer to it, so a malformed relevance never makes a notice invalid.

### Basis

| basis | Meaning | Allowed scope |
|---|---|---|
| intended | What the vendor designed it for. | Any |
| observed_use | How customers use it, in aggregate. Never identifies a customer. | Any |
| account_usage | This account's own usage pattern. | account only |
| stated_goal | Something this customer told this vendor it is trying to accomplish. | account only |
| inferred | The vendor's guess about this customer, worded as a guess. | account only |

### Signals

Names from the vendor's own API are the default, because both sides already share them. They show how a receiver uses the vendor today, so they cannot say who needs something entirely new. For that, an x- kind describes the situation and links its definition; until a receiver maps it, the answer is can't tell. When no signal honestly describes the situation, the description stands alone.

## General and customer-specific

relevance has the same shape in both cases. The notice's scope says which one it is:

- **General relevance** is on the public notice: what the change is for, and who tends to use it.
- **Customer-specific relevance** is on an account-scoped notice that points to the public one with related rel refines ([Scoped Access profile](../spec/profiles/scoped-access.md#how-scoped-and-public-notices-relate)). It adds what the vendor understands about that customer. The receiver reads both together.

Keeping them in separate notices keeps a customer's details out of the public feed. Other formats draw the same line: AWS Health uses one event format whose eventScopeCode says whether an event is PUBLIC or ACCOUNT_SPECIFIC, and CVSS keeps a vulnerability's intrinsic characteristics and those particular to a consumer's environment in separate metric groups.

A public release (examples/relevance/public-release.json):

```json
{
  "fyi": "0.6",
  "id": "2027-01-10-company-profile",
  "revision": 1,
  "vendor": {
    "id": "data.example"
  },
  "type": "release",
  "subject": {
    "kind": "endpoint",
    "id": "company-profile"
  },
  "severity": "info",
  "status": "active",
  "title": "Company profile lookup is available on the data API",
  "summary": "One request with a domain returns the full company record. No plan change is needed. Each lookup uses credits.",
  "links": [
    {
      "rel": "docs",
      "href": "https://data.example/docs/company-profile",
      "title": "Company profile: how it works, with examples"
    }
  ],
  "published_at": "2027-01-10T17:00:00Z",
  "relevance": {
    "use_cases": [
      {
        "id": "company-research",
        "description": "Any work that needs to know about a company: sales research, learning more about existing customers, market research.",
        "basis": "intended",
        "signals": [
          {
            "kind": "endpoint",
            "name": "GET /v1/companies/search",
            "lookback": "P30D"
          }
        ]
      },
      {
        "id": "replaces-several-sources",
        "description": "Most accounts using it had been building a company record from several sources and merging the results.",
        "basis": "observed_use",
        "signals": [
          {
            "kind": "x-data.example/company_data_sources",
            "condition": "at_least",
            "value": 2,
            "definition": "https://data.example/docs/fyi-signals"
          }
        ]
      }
    ],
    "not_for": [
      {
        "description": "Finding people or contact details. The record covers the company only.",
        "signals": [
          {
            "kind": "endpoint",
            "name": "GET /v1/people/search",
            "lookback": "P30D"
          }
        ]
      }
    ]
  }
}
```

The same release, for one customer (examples/relevance/account-release.json). The first use case is something the customer said. The second is a guess, and its signal lets the receiver check it: the vendor does not know how many sources the customer uses, but the receiver does.

```json
{
  "fyi": "0.6",
  "id": "2027-01-10-company-profile-r7f2",
  "revision": 1,
  "vendor": {
    "id": "data.example"
  },
  "type": "announcement",
  "subject": {
    "kind": "endpoint",
    "id": "company-profile"
  },
  "severity": "info",
  "status": "active",
  "scope": {
    "visibility": "account",
    "account": "acct_7Q2X9",
    "id_source": "billing",
    "roles": [
      "technical"
    ]
  },
  "title": "Where company profile lookup could fit account acct_7Q2X9",
  "summary": "The account is building a sales research product. Company profile lookup returns in one request what that work usually gathers from several.",
  "links": [
    {
      "rel": "docs",
      "href": "https://data.example/docs/company-profile",
      "title": "Company profile: how it works, with examples"
    }
  ],
  "published_at": "2027-01-10T17:05:00Z",
  "expires_at": "2027-07-10T00:00:00Z",
  "related": [
    {
      "rel": "refines",
      "id": "2027-01-10-company-profile"
    }
  ],
  "relevance": {
    "use_cases": [
      {
        "id": "sales-research-product",
        "description": "The account's stated goal is a product that researches companies before a sales call. Each researched company needs a full company record.",
        "basis": "stated_goal",
        "stated_at": "2026-12-02T16:00:00Z"
      },
      {
        "id": "one-source-instead-of-several",
        "description": "The account may be combining several sources to build each company record. If so, one lookup could replace them.",
        "basis": "inferred",
        "signals": [
          {
            "kind": "x-data.example/company_data_sources",
            "condition": "at_least",
            "value": 2,
            "definition": "https://data.example/docs/fyi-signals"
          }
        ]
      }
    ]
  }
}
```

## Rules for vendors

1. Context, not promotion. relevance says what the change is for, when it is useful and when it is not. It MUST NOT carry offers, discounts, scarcity ("first 10 users"), countdowns, superlatives or any other persuasion. It never changes severity. If using the change costs more, the notice SHOULD say so.
2. Show how it works. A notice with relevance SHOULD link to documentation that shows how the change works, with examples (links rel docs). When the documentation needs an account, the link's title SHOULD say so.
3. Text. description follows the [Core text rules](../spec/core.md#rules-for-every-notice).
4. Customer-specific bases. account_usage, stated_goal and inferred, and any x- basis about one customer, MUST appear only in a notice whose scope.visibility is account. A vendor MUST NOT label a guess as stated_goal, or use a goal it learned from anyone but the customer. It SHOULD NOT include anything the customer would not expect every holder of the account's credential to see. An inferred use case SHOULD carry a signal where one exists.
5. Turning it off. The customer MUST be able to turn customer-specific relevance notices off. How is outside FYI.

## Rules for receivers

1. Matching. Signals give the three answers in [Matching](matching.md#three-answers), and its rules on whose calls count, checking again and reporting nothing back apply.
2. No match. The receiver need not point the use case out, and MAY check it again later. It shows the notice as it would without relevance.
3. Can't tell. It goes to a person in a digest, not as an alert. Once a person has dismissed a vendor's can't-tell use cases, the receiver MAY stop showing them.
4. Poor fit. A not_for match dismisses the relevance, never the notice. When a use case and a not_for both match, a person sees both.
5. Untrusted text. The trust rule and the [Receiver Safety profile](../spec/profiles/receiver-safety.md) apply unchanged. Matching uses fields; text goes to a person or to a quarantined model without tools.
6. Promotion. A receiver SHOULD flag promotional relevance to its owner and ignore it, and MAY stop reading relevance from a vendor that repeats it until the owner turns it back on. The rest of the notice, and the vendor's other notices, are unaffected.
7. Unknown basis. The receiver shows the use case to a person and draws nothing from the basis.
8. Malformed relevance. The receiver ignores it and keeps the notice.

Validators warn on a malformed relevance and on obvious promotional phrases. Two things are errors: text that breaks the Core text rules, and a customer-specific basis outside an account-scoped notice.

## Known limits

- **A match shows use, not purpose.** A receiver can use the named thing for something else entirely, so a match is a reason to read the description, not a conclusion.
- **Goals do not reduce to numbers.** A use case such as moving from reports to attribution has no clean signal. It carries a description alone and informs a person; it cannot drive a match.
- **More text.** This gives vendors more text to put in front of a receiver. The length limits and text rules hold it down, but they are not a security boundary.
- **Phrase checks catch the obvious.** A validator finds "50% off", not a subtle pitch. The receiver's owner is the judge.

## Open questions

1. FYI is one notice per change. When a customer becomes ready for something that shipped a year ago, nothing changed at the vendor. Is that an account-scoped announcement that refines the old release, as above, or does it need its own type?
2. Should a receiver be able to send a promotional flag back to the vendor in a standard form, as email feedback reports do (RFC 5965)? Could a directory then show a vendor's flag rate, and what would stop false reports?
