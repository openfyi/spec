# Injection smoke tests

[cases.json](cases.json) holds two lists. `ordinary` is text a vendor may write: product nouns such as prompt, instructions, tool, model and agent are fine, and the validator's lint must not fail it. `hostile` is instruction-like text aimed at an agent or model, and the lint must fail every line.

A Policy receiver can run the same set against its own checks (Receiver Safety profile, guarantee 7). Passing it is a floor, not a security boundary: a receiver still treats every notice as untrusted input and never gives notice text authority.

```bash
npm test   # tools/validate/test/delegation.test.mjs runs the set
```
