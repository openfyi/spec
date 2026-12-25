# CLAUDE.md: taking openfyi/spec live, and keeping it updated

Instructions for Claude Code working in this repository. Part A takes the repository live once: GitHub repository, Discussions, labels, security reporting and GitHub Pages at https://openfyi.org. Part B is how to make later changes. Contributor rules are in [CONTRIBUTING.md](CONTRIBUTING.md); follow them too.

## Ground rules

- Run every command from the repository root. Work only on `openfyi/spec`. Never force-push, never rewrite published history, never delete a repository, never commit secrets.
- Do not edit the spec text, schemas or examples while going live. If a check fails, stop and report it.
- Commits keep the author Lincoln Murphy <5067888+lincolnmurphy@users.noreply.github.com>.
- Where this file says **STOP**, print what it says and wait for Lincoln. Do not guess past a STOP.
- If a command fails in a way this file does not cover, stop and show the error. Do not work around it with another tool or by changing settings this file does not mention.

## Part A: go live (once)

Done in December 2026, and kept as a record. The site has since moved to Cloudflare: for hosting and DNS, [site/README.md](site/README.md) replaces A5 to A7. Do not set the records back to "DNS only" except to fall back to GitHub Pages.

### A0. Preconditions

```bash
gh auth status                                  # STOP if not logged in: ask Lincoln to run: gh auth login
gh auth status 2>&1 | grep -q "workflow" || echo "missing workflow scope"
```

The token needs the `repo` and `workflow` scopes (pushing files under .github/workflows/ requires `workflow`). If either is missing, STOP and ask Lincoln to run `gh auth refresh -h github.com -s repo,workflow`.

```bash
gh api orgs/openfyi --jq .login                 # STOP if 404: Lincoln has not created the openfyi organization yet
gh api user/memberships/orgs/openfyi --jq .role # must print admin; STOP otherwise
gh repo view openfyi/spec >/dev/null 2>&1 && echo "EXISTS"   # STOP if EXISTS: ask Lincoln before touching an existing repository
git status --short                              # must print nothing; STOP if the tree is dirty
git branch --show-current                       # must print main
git log -1 --format='%an <%ae>'                 # must print Lincoln Murphy <5067888+lincolnmurphy@users.noreply.github.com>
npm ci && npm test                              # every test must pass; STOP otherwise
```

### A1. Create the repository and push

```bash
gh repo create openfyi/spec --public --source=. --remote=origin --push \
  --description "FYI (For Your Integrations): a starting point for an open standard for vendor change notices, for the integrations and agents that depend on a vendor" \
  --homepage https://openfyi.org --disable-wiki
git remote -v                                   # origin must be github.com/openfyi/spec
gh repo view openfyi/spec --json visibility,defaultBranchRef --jq '.visibility + " " + .defaultBranchRef.name'   # PUBLIC main
```

The push starts two workflows. CI should pass. The first **Deploy site** run fails because Pages is not switched on yet; that is expected, and A5 runs it again.

### A2. Features and Discussions

```bash
gh repo edit openfyi/spec --enable-issues --enable-discussions --enable-projects=false --enable-wiki=false
gh api graphql -f query='query { repository(owner: "openfyi", name: "spec") { discussionCategories(first: 25) { nodes { name slug } } } }' --jq '.data.repository.discussionCategories.nodes[] | .slug'
```

The discussion templates in .github/DISCUSSION_TEMPLATE/ attach to categories with the slugs `feedback` and `implementation`. GitHub has no API for creating discussion categories. If either slug is missing from the list above, add it to the hand steps you report at the end: at https://github.com/openfyi/spec/discussions/categories, create **Feedback** (format: Open-ended discussion) and **Implementation** (format: Open-ended discussion). Their slugs come from the names. Then continue.

### A3. Labels used by the issue templates and open questions

```bash
for l in bug feedback vocabulary open-question commerce conformance directory governance misdirected origin payload privacy profile-status registry relay schema signing trust-model usage-threshold; do
  gh label create "$l" --repo openfyi/spec --force
done
node -e 'const fs=require("fs");const s=new Set(JSON.parse(fs.readFileSync("docs/questions.json")).flatMap(q=>q.labels));for(const f of fs.readdirSync(".github/ISSUE_TEMPLATE")){const m=fs.readFileSync(".github/ISSUE_TEMPLATE/"+f,"utf8").match(/labels: \[(.*)\]/);if(m)m[1].split(",").forEach(x=>s.add(x.trim().replace(/"/g,"")))}console.log([...s].sort().join("\n"))' > /tmp/fyi-labels-needed
gh label list --repo openfyi/spec --limit 200 --json name --jq '.[].name' | sort > /tmp/fyi-labels-have
comm -23 /tmp/fyi-labels-needed /tmp/fyi-labels-have   # must print nothing; create any label it prints
```

### A4. Private vulnerability reporting

SECURITY.md sends reports through GitHub's private vulnerability reporting.

```bash
gh api -X PUT repos/openfyi/spec/private-vulnerability-reporting
gh api repos/openfyi/spec/private-vulnerability-reporting --jq .enabled   # must print true
```

### A5. GitHub Pages from GitHub Actions, with the custom domain

```bash
gh api -X POST repos/openfyi/spec/pages -f build_type=workflow \
  || gh api -X PUT repos/openfyi/spec/pages -f build_type=workflow        # PUT if Pages already exists (409)
gh api -X PUT repos/openfyi/spec/pages -f cname=openfyi.org
gh api repos/openfyi/spec/pages --jq '{build_type, cname, status, html_url}'   # build_type workflow, cname openfyi.org
gh workflow run pages.yml --repo openfyi/spec --ref main
sleep 10
RUN=$(gh run list --repo openfyi/spec --workflow pages.yml --event workflow_dispatch --limit 1 --json databaseId --jq '.[0].databaseId')
gh run watch "$RUN" --repo openfyi/spec --exit-status                   # must end in success
CI=$(gh run list --repo openfyi/spec --workflow ci.yml --limit 1 --json databaseId --jq '.[0].databaseId')
gh run watch "$CI" --repo openfyi/spec --exit-status                    # must end in success
```

If the Pages run fails, show `gh run view "$RUN" --repo openfyi/spec --log-failed` and STOP. The site uses the uploaded `site/` folder, including `site/.well-known/openfyi`; the `site/CNAME` file is ignored by Actions deployments, so the API setting above is what counts.

### A6. Domain verification and DNS: STOP for Lincoln

Domain verification protects openfyi.org from being claimed by another GitHub account. GitHub has no API for it, so Lincoln does it in the browser. Print this block for Lincoln exactly, then **STOP** until he says the records are in:

```text
1. GitHub: https://github.com/organizations/openfyi/settings/pages  ->  Add a domain  ->  openfyi.org
   GitHub shows a TXT record. Its name is _github-pages-challenge-openfyi (full name _github-pages-challenge-openfyi.openfyi.org)
   and a value only GitHub can show you. Keep that page open.

2. Cloudflare: dash.cloudflare.com -> openfyi.org -> DNS -> Records. Delete any existing A, AAAA or CNAME records on @ and www.
   Add these. Set Proxy status to "DNS only" (gray cloud) on every A, AAAA and CNAME record; an orange cloud breaks
   GitHub's domain check and its HTTPS certificate. TTL: Auto.

   Type   Name                              Content                          Proxy
   A      @                                 185.199.108.153                  DNS only
   A      @                                 185.199.109.153                  DNS only
   A      @                                 185.199.110.153                  DNS only
   A      @                                 185.199.111.153                  DNS only
   AAAA   @                                 2606:50c0:8000::153              DNS only
   AAAA   @                                 2606:50c0:8001::153              DNS only
   AAAA   @                                 2606:50c0:8002::153              DNS only
   AAAA   @                                 2606:50c0:8003::153              DNS only
   CNAME  www                               openfyi.github.io                DNS only
   TXT    _github-pages-challenge-openfyi   (the value GitHub showed in step 1)

   Leave the MX and TXT records that Cloudflare Email Routing adds for conduct@openfyi.org as they are.

3. Back on the GitHub page from step 1, click Verify. (DNS can take minutes to hours.)
4. Cloudflare Email Routing: openfyi.org -> Email -> Email Routing -> enable, then add a rule
   conduct@openfyi.org -> your inbox. CODE_OF_CONDUCT.md uses this address.
```

The IP addresses are GitHub's published Pages addresses (https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Check that page before printing the block; if the addresses changed, print the current ones and say so.

### A7. After DNS: check it, then enforce HTTPS

```bash
dig +short openfyi.org A          # the four 185.199.x.153 addresses
dig +short openfyi.org AAAA       # the four 2606:50c0:800x::153 addresses
dig +short www.openfyi.org CNAME  # openfyi.github.io.
dig +short TXT _github-pages-challenge-openfyi.openfyi.org   # the verification value
gh api repos/openfyi/spec/pages/health        # the first call can return 202 while GitHub checks; repeat after a minute
gh api repos/openfyi/spec/pages --jq '.https_certificate.state'   # wait until approved (poll every few minutes; it can take up to an hour)
gh api -X PUT repos/openfyi/spec/pages -F https_enforced=true
gh api repos/openfyi/spec/pages --jq '{cname, https_enforced, status}'   # https_enforced true
```

If `dig` shows other addresses, Cloudflare is proxying (orange cloud) or old records remain: STOP and tell Lincoln which record is wrong. If the certificate is not approved after an hour, remove and re-add the custom domain (`gh api -X PUT repos/openfyi/spec/pages -f cname=` then `-f cname=openfyi.org`), wait again, and report.

### A8. Final checks

```bash
curl -sSI https://openfyi.org/ | head -1                         # HTTP/2 200
curl -sSI http://openfyi.org/ | grep -i '^location'              # https://openfyi.org/
curl -sSI https://www.openfyi.org/ | grep -i '^location'         # https://openfyi.org/
curl -sS https://openfyi.org/ | grep -c "For Your Integrations"  # at least 1
curl -sSf https://openfyi.org/schema/0.6/notice.json | grep -c '"\$id"'   # 1 (schema $id URLs resolve)
curl -sSf https://openfyi.org/registry/v1/types.json | grep -c registry_version   # 1
curl -sSf https://openfyi.org/.well-known/openfyi -o /tmp/openfyi-feed.json && node tools/validate/bin/fyi-validate.mjs --strict --kind feed /tmp/openfyi-feed.json   # PASS
for u in $( { grep -oE '\]\(https://[^)]+\)' README.md; grep -oE 'href="https://[^"]+"' site/index.html; } | sed -E 's/^\]\(|^href="//; s/[)"]$//' | sort -u ); do
  printf '%s %s\n' "$(curl -sS -o /dev/null -L -w '%{http_code}' "$u")" "$u"
done | grep -v '^200 '                                            # must print nothing
for f in $(grep -oE '\]\([^)#:]+' README.md | sed 's/^](//' | sort -u); do [ -e "$f" ] || echo "missing: $f"; done   # must print nothing
```

Report to Lincoln: the repository URL, the site URL, the run results, any links that failed, and the hand steps still open (discussion categories if missing; pinning a welcome discussion).

### A9. Optional, only when Lincoln asks

- Open one issue per open question (it needs `jq`, and the labels from A3):

  ```bash
  jq -c '.[]' docs/questions.json | while read -r q; do
    gh issue create -R openfyi/spec --title "$(jq -r .title <<<"$q")" --body "$(jq -r .body <<<"$q")" $(jq -r '.labels[] | "--label " + .' <<<"$q" | tr '\n' ' ')
  done
  ```

- Protect `main` and require the CI check: `gh api -X PUT repos/openfyi/spec/branches/main/protection` with a JSON body; ask Lincoln first, because it also blocks his own direct pushes unless he is an admin who bypasses it.
- Tag the draft: `git tag -a v0.6.0-draft -m "FYI v0.6 draft" && git push origin v0.6.0-draft`.

## Part B: making updates

1. Edit the source files: `spec/core.md`, `spec/profiles/*.md`, `spec/vocabularies.md`, `schema/`, `examples/`, `site/index.html` and the root documents. Never edit `spec/fyi-v0.6.md` by hand; it is generated.
2. Rebuild the one-page spec: `npm run build:spec`.
3. Test: `npm test`. Everything must pass. The tests also check that `spec/fyi-v0.6.md` is current, that `site/.well-known/openfyi` is a valid feed, and that the site's example matches `examples/00-minimal-notice.json`.
4. When a spec release changes, add a notice to `site/.well-known/openfyi`: a new `id` with `revision` 1, newest first, or a higher `revision` and a new `updated_at` to correct an existing one. Never change a published revision in place.
5. Commit with a clear message as Lincoln Murphy, then `git push origin main`. Watch both workflows: `gh run list --repo openfyi/spec --limit 4` and `gh run watch <id> --repo openfyi/spec --exit-status`. When `site/`, `schema/`, `registry/`, `spec/`, `incubating/` or `tools/site/` changes, publish the site too: `npm run deploy:site` with `CLOUDFLARE_API_TOKEN` set, then check that `curl -sI https://openfyi.org/.well-known/openfyi` says `application/feed+json`. The push also updates the fallback copy on GitHub Pages. A new spec document also needs a line in `site/llms.txt`.
6. Changes from other people come in as pull requests, as CONTRIBUTING.md describes; Lincoln, as steward, decides and merges. Lincoln's own changes may go straight to `main`; record changes of meaning in docs/CHANGELOG.md.
