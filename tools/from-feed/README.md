# fyi-from-feed

Turns an RSS 2.0 or Atom 1.0 changelog (a URL or a file) into **L0 FYI notices**: public, unsigned, with a best-effort type, and **clearly marked as needing review**. It is a way to get a first feed from a changelog you already have, and a way for a receiver to structure a vendor's prose. It is not a substitute for a vendor publishing real notices.

```bash
npm install                      # once, at the repository root
npx fyi-from-feed https://telephony.example/changelog.rss --vendor telephony.example --name "Example Telephony Co" --out openfyi.json
npx fyi-from-feed tools/from-feed/samples/telephony-changelog.rss --vendor telephony.example --notices
```

## What you get

An FYI feed (a JSON Feed 1.1 document, what `/.well-known/openfyi` serves at L0) with each notice in an item's `_openfyi`, or with `--notices` a bare array. For each entry:

| Field | How it is set |
|---|---|
| `type` | A keyword guess on the title and categories, then the body. Default `announcement`. The guess and why are in `source.type_guess`. A `maintenance` guess stays `maintenance`; v0.6 says it SHOULD carry `event_window`, which a changelog cannot supply reliably, so a review reason says to add it and validators warn until then. |
| `severity`, `status` | Placeholders from the type. Severity is never above `medium`, so a wrong guess cannot cry wolf. Status is `planned` for announced changes (removal, deprecation, pricing, auth and so on) and `active` otherwise. |
| `scope` | Public, always: the v0.6 default, so the field is omitted. `requirement`, `ack_request`, `lang` (en) and `updated_at` (when equal to `published_at`) are omitted for the same reason. |
| `title`, `summary` | Tags, script bodies, URLs and bare domains, control, zero-width and bidi characters removed, NFC normalized, cut to 120 and 1000 characters. Sentences that address the reader ("you", "your"), which v0.6 says text SHOULD avoid (validators warn), are dropped and the rest is kept. |
| `origin` | `consumer_extracted` by default (the lowest trust tier: digest only). Use `--origin vendor` **only** if you are the vendor converting your own changelog. `--origin aggregator --publisher <domain>` for a labeled third-party feed. |
| `signature` | None. The feed's `_openfyi.signing.state` is `unsigned`. |
| `source` | `needs_review: true`, `review_reasons`, `generator`, `origin_feed`, `entry_id`. |
| `suggested_actions` | `review` only. |

## Safety

Changelog text is untrusted input. The converter strips markup and URLs and runs the validator's instruction-like lint on every title and summary. If it fires, the text is **withheld**, replaced with a neutral sentence, and the reason is recorded in `source.review_reasons`. See the hostile entry in `samples/models-changelog.atom` and its output. The converter never passes feed text to a model, a shell or a browser, and it only fetches the one URL you give it (http or https, 20 second timeout, 5 MB cap, redirects followed).

The result is valid FYI (the converter validates its own output before writing), but valid is not correct. **Review every notice before publishing** it as a vendor feed, set real severities, and add signing when you can.

## Options

`fyi-from-feed --help` lists them: `--vendor` (required), `--name`, `--origin`, `--publisher`, `--notices`, `--limit`, `--now` (timestamp for entries with no date), `--out`. Exit status 0 on success, 2 on bad usage or an unreadable or unparseable input.

## fyi-to-rss: the other direction

```bash
npx fyi-to-rss .well-known/openfyi --format rss  > notices.rss    # or --format atom
```

Makes an RSS 2.0 or Atom 1.0 **copy** of an FYI feed for people and for readers that cannot open JSON Feed: title, summary, link and date, with type and severity as categories. The copy carries no signature and none of the typed fields, says so in its description, and is not the record. Receivers must not take notices from it. The JSON feed is the record. The tool refuses input that is not a valid FYI feed (exit 2), and escapes all text.

## Samples

| Input | Output |
|---|---|
| `samples/telephony-changelog.rss` (six entries: a rate change, an auth change, maintenance, a deprecation, a release, an undated note) | `samples/telephony-changelog.fyi.json` |
| `samples/models-changelog.atom` (a release, a retirement with a script tag, an entry with an injection attempt) | `samples/models-changelog.fyi.json` |

Regenerate with `npm run sample`. The tests fail if the checked-in outputs differ from a fresh conversion.

## Limits

Input is RSS 2.0 and Atom 1.0 only (no RDF, no JSON Feed). Type guessing is keywords in English. Dates in text ("effective Feb 1") are not parsed: `effective_at` is set only for releases. Multi-change entries become one notice, which the spec says to avoid ("one notice per change").
