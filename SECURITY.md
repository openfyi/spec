# Security policy

FYI is a draft specification, a JSON Schema set and two small tools. It does not run a service, but the tools parse untrusted input and the spec describes a format that agents will read, so security reports are welcome.

## What to report privately

- A way to make `fyi-validate` or `fyi-from-feed` crash, hang, run code, read files or send data it should not.
- A way to craft a notice, feed or ack that a conforming implementation of the spec would be tricked by, in particular prompt injection that gets past the format-level defenses in the spec, or a signature, scope-binding, replay or downgrade weakness in the design.

## How to report

Use GitHub's private vulnerability reporting: on the repository, open the **Security** tab and choose **Report a vulnerability**. Please do not open a public issue or discussion for these.

One person looks after this project, so there is no guaranteed response time. The steward aims to acknowledge a report within 14 days. For a flaw in the spec's design, the fix is a new draft, and the steward will try to agree a disclosure date with you before publishing it.

## What is not a security report

Spec ambiguities, wording, and the open questions about trust warnings or the directory belong in public issues. The [Receiver Safety profile](spec/profiles/receiver-safety.md) (detection and guarding) is non-normative guidance versioned on its own as FYI-RSP, because attacks change monthly; ideas for it are welcome in Discussions.
