# Contributing to FYI

Thank you for reading the draft. FYI is a v0.6 draft and a request for comments, so the most valuable contribution right now is a careful read and an honest reaction. One person looks after the project for now, so a reply can take a while, and not every thread will get one.

By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). By contributing you agree that your contribution is licensed under the license of the files it changes: [CC BY 4.0](LICENSE-CC-BY-4.0) for the spec and docs, [Apache-2.0](LICENSE) for code, schemas, examples and registry data.

## How to give feedback

| You have | Do this |
|---|---|
| A question, an idea, or a story about using FYI | Start a thread in [Discussions](https://github.com/openfyi/spec/discussions). |
| A concrete problem or a proposed change to the spec, schemas, examples or tools | [Open an issue](https://github.com/openfyi/spec/issues/new/choose) with the **Feedback** template. One issue per topic. |
| A view on one of the spec's own open questions | Comment on that question's issue. They are listed in [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md). |
| A bug in the validator or converter | Open an issue with the **Bug report** template, and include the file that fails. |
| A security problem in the tools, or in how the spec handles untrusted text | Do not open a public issue. See [SECURITY.md](SECURITY.md). |
| An implementation | Add it to [IMPLEMENTATIONS.md](IMPLEMENTATIONS.md) by pull request. |

Pull requests for typos and clear fixes are welcome without an issue. For anything that changes meaning, open an issue first so the change can be discussed in public.

## Proposing a new vocabulary value

Every vocabulary in FYI will grow: types, suggested actions, consequences, subject kinds, scope dimensions, proof methods, observed signals and more. The rules are in [spec/vocabularies.md](spec/vocabularies.md) ("Vocabularies and fallbacks", "Registry process" and "Versioning") and [GOVERNANCE.md](GOVERNANCE.md). In short:

1. **Experiment freely with an `x-` name.** Use `x-DOMAIN/NAME` (for example `x-telephony.example/number_porting`) at once. No review or registration. Give it an inline fallback so old receivers still work: `base_type` for a type (for example `"base_type": "account_status"`), `base` for a suggested action. Receivers must accept unknown values and apply the fallback.
2. **Propose by pull request.** To get a plain, shared name, open a PR that:
   - adds one entry to the right file in [registry/](registry/) with `value`, `definition`, `fallback`, `status: "provisional"` and `added_in`;
   - adds one realistic example notice under [examples/](examples/) that uses it, and passes `npm test`;
   - includes a short rationale in the PR description: what real situation needs it, why no existing value covers it, and who already uses an `x-` version of it. The PR template lists these.

   The vocabulary proposal issue template is a good place to discuss it first.
3. **Review window.** Proposals stay open for comment for at least **14 days**. A security-related addition can be decided after **72 hours**, and should say why it needs to be. These are minimums, not deadlines for a decision. Anyone can comment.
4. **The steward decides.** Until the project has neutral governance, the steward (Sixteen Ventures LLC, see [GOVERNANCE.md](GOVERNANCE.md)) merges or declines, with a short reason when declining. Declined proposals stay public so people can keep using an `x-` name. The steward states any interest in a proposal. A proposal from the steward's own organization says so, and stays open for comment like any other.
5. **Published.** Merged entries are published at openfyi.org as versioned JSON, with a `registry_version` date.
6. **Promotion.** A `provisional` value becomes `active` after two independent implementations use it and a spec release includes it. A replaced value becomes `deprecated` and stays listed so old notices still parse.

The registry is documentation and convenience, never a dependency: receivers work offline and apply inline fallbacks.

Severity is the one closed list. It has no extensions, so it stays comparable across vendors.

## Changing the spec text

The spec is a core plus profiles: [spec/core.md](spec/core.md), [spec/profiles/](spec/profiles/) and [spec/vocabularies.md](spec/vocabularies.md), with the same text combined in [spec/fyi-v0.6.md](spec/fyi-v0.6.md). It is a snapshot of a working draft; earlier drafts are in [spec/archive/](spec/archive/). [spec/fyi-v0.6.md](spec/fyi-v0.6.md) is generated: edit the split files, then run `npm run build:spec` (the tests fail if the combined page is out of date). Governance is in [GOVERNANCE.md](GOVERNANCE.md). Changes that alter meaning are made by the steward and recorded in the [changelog](docs/CHANGELOG.md). If you send a pull request against the spec text, expect it to be discussed and possibly folded into the next draft rather than merged as is.

## Working on the code

```bash
npm install
npm test
```

- Node 20 or newer. The validator uses Ajv with JSON Schema 2020-12. The converter uses `fast-xml-parser`. Keep dependencies few.
- A new example under `examples/` must pass the validator. A new rejected case (a MUST) goes in `examples/invalid/` with an entry in its `MANIFEST.json` saying what it breaks and which error should appear. A valid document that must draw a warning (a SHOULD) goes in `examples/warnings/` with its own `MANIFEST.json` naming the warning rule. The tests fail if a folder and its manifest disagree.
- If you change a schema enum, change the matching file in `registry/`. A test checks that they agree.
- The home page is hand-written, [site/index.html](site/index.html). `npm run build:site` makes everything openfyi.org serves, including the markdown copies, and stops at a file in `site/` it does not know. Keep the page's example identical to [examples/00-minimal-notice.json](examples/00-minimal-notice.json) (a test checks), and add a notice to [site/.well-known/openfyi](site/.well-known/openfyi) for each spec release.
- Maintainers taking the repository live, or pushing updates with Claude Code, follow [CLAUDE.md](CLAUDE.md).
- Treat everything in a notice, and everything in a feed you convert, as untrusted data. Do not add code that passes notice text to a model or a shell.

## Code of conduct

This project follows the [Contributor Covenant, version 2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/). See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for how it applies here and how to report a problem.
