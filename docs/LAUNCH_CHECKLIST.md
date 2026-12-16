# Launch checklist

Nothing in this repository has been pushed or published. This is the order to do it in. Steps marked **you** need a person with the GitHub and DNS accounts; the rest is copy and paste.

## 0. Before anything is public

- [ ] **You:** set up **conduct@openfyi.org** in Cloudflare Email Routing: enable Email Routing for openfyi.org and add a routing rule that forwards `conduct@` to the steward's inbox. There is no mailbox to create. [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) uses this address; security reports stay on GitHub private vulnerability reporting.
- [x] Commit author: the local commits are authored as "Lincoln Murphy <5067888+lincolnmurphy@users.noreply.github.com>" (GitHub account `lincolnmurphy`).
- [x] Copyright holder line in [NOTICE](../NOTICE): "Copyright 2026 Sixteen Ventures LLC (dba Streta) and FYI contributors".
- [x] The repository is at **v0.6** (core plus profiles: `spec/core.md`, `spec/profiles/`). v0.4 and v0.5 are kept in `spec/archive/`; leave them as they are.
- [x] Hosting is decided: **GitHub Pages**, deployed from `site/` by the included workflow. DNS and Email Routing for openfyi.org are on **Cloudflare**.

## Fast path: let Claude Code do it

[CLAUDE.md](../CLAUDE.md) at the repository root has exact, checked commands for Claude Code. Lincoln does three things by hand; Claude Code does the rest and stops where a person is needed.

1. **You:** create the **openfyi** organization (https://github.com/organizations/plan, Free) and log in the GitHub CLI on the machine with this repository: `gh auth login`, with the `repo` and `workflow` scopes (`gh auth refresh -h github.com -s repo,workflow` adds them).
2. **Claude Code**, from the repository root ("Take this repository live; follow CLAUDE.md"):
   - checks `gh auth status`, the organization and a clean, passing tree, and stops if anything is off;
   - creates the public repository `openfyi/spec` with `gh repo create --source=. --remote=origin --push`;
   - turns on Issues and Discussions (`gh repo edit`), checks for the `feedback` and `implementations` discussion categories, and creates every label the issue templates and open questions use (`gh label create`);
   - enables private vulnerability reporting (`PUT /repos/openfyi/spec/private-vulnerability-reporting`);
   - switches Pages to GitHub Actions (`POST /repos/openfyi/spec/pages` with `build_type=workflow`), sets the custom domain (`PUT .../pages` with `cname=openfyi.org`), runs the Pages workflow and watches it and CI to success;
   - **stops** and prints the Cloudflare records (A ×4, AAAA ×4, `www` CNAME `openfyi.github.io`, all DNS only, plus the `_github-pages-challenge-openfyi` TXT record) and the organization domain verification steps.
3. **You:** verify the domain at https://github.com/organizations/openfyi/settings/pages, add the records in Cloudflare (gray cloud), set up Email Routing for `conduct@`, and tell Claude Code the DNS is in.
4. **Claude Code:** checks DNS with `dig`, waits for the certificate, enforces HTTPS (`PUT .../pages` with `https_enforced=true`), and checks https://openfyi.org, https://openfyi.org/.well-known/openfyi and every link in the README and on the site.
5. **You:** create the **Feedback** and **Implementations** discussion categories if Claude Code reports them missing (GitHub has no API for that), and pin a welcome post.

Later updates: edit, `npm run build:spec`, `npm test`, commit, `git push origin main` (CLAUDE.md, Part B).

The numbered sections below are the same steps done by hand.

## 1. GitHub organization and repository (**you**)

1. Create the organization **openfyi** at https://github.com/organizations/plan (Free). The name looked unclaimed when this was built: `github.com/openfyi` returned 404.
2. In the organization settings, turn on 2FA for members, and verify the organization domain openfyi.org (Settings, Verified and approved domains). This also helps with step 4.
3. Create an empty public repository **openfyi/spec**: no README, no license, no .gitignore (the repository already has them). Description: "FYI (For Your Integrations): a starting point for an open standard for vendor change notices, for the integrations and agents that depend on a vendor" Website: https://openfyi.org.

## 2. Push

```bash
cd openfyi-repo            # the unzipped folder
git remote add origin git@github.com:openfyi/spec.git     # or https://github.com/openfyi/spec.git
git push -u origin main
```

## 3. Repository settings (**you**)

- **General, Features:** turn on **Discussions** and **Issues**. Turn off Wikis and Projects unless you want them.
- **Discussions, categories:** create `Feedback` (open-ended discussion, slug `feedback`) and `Implementations` (slug `implementations`). The templates in `.github/DISCUSSION_TEMPLATE/` attach to those slugs. Keep Announcements and Q&A if you like. Pin one welcome post linking to the spec and the open questions.
- **Security:** Settings, Code security, enable **Private vulnerability reporting** (SECURITY.md relies on it).
- **Labels:** create `open-question`, `vocabulary`, `feedback`, `bug`, `directory`, `trust-model`, `signing`, `origin`, `relay`, `ack`, `privacy`, `registry`, `governance`, `proof-of-fix`, `extension`, `commerce`, `prompt-injection`, `usage-threshold`, `payload`, `conformance`, `misdirected`, `profile-status`, `schema` (every label the open questions and templates use). For example: `for l in open-question vocabulary feedback bug directory trust-model signing origin relay ack privacy registry governance proof-of-fix extension commerce prompt-injection usage-threshold payload conformance misdirected profile-status schema; do gh label create "$l" -R openfyi/spec --force; done`
- **Branch protection** (optional, recommended): protect `main`, require the **CI** check.
- **Actions:** the repository has `.github/workflows/ci.yml` (runs the tests) and `.github/workflows/pages.yml` (deploys `site/`).

## 4. Website: GitHub Pages and Cloudflare DNS (**you**)

Decided: the site is hosted on **GitHub Pages**. Pages cannot serve a subfolder from a branch, so the included workflow (`.github/workflows/pages.yml`) uploads `site/`. DNS stays on Cloudflare, with the Pages records set to **DNS only (gray cloud)**.

1. Repository **Settings, Pages, Build and deployment, Source: GitHub Actions**.
2. Same page, **Custom domain**: enter `openfyi.org` and save. (With a custom Actions workflow GitHub ignores the `CNAME` file in `site/`, so the setting is what counts; the file is kept for people who deploy from a branch.)
3. DNS for openfyi.org is on **Cloudflare**. Add these records there, and set each GitHub Pages A, AAAA and CNAME record to **DNS only** (gray cloud, proxy off). Proxied (orange cloud) records break GitHub's domain check and certificate issuance. The MX and TXT records that Cloudflare Email Routing adds for `conduct@` are separate and stay as Cloudflare sets them. GitHub's current list is at https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site and was checked when this repository was built: 

   | Type | Host | Value |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | AAAA | @ | 2606:50c0:8000::153 |
   | AAAA | @ | 2606:50c0:8001::153 |
   | AAAA | @ | 2606:50c0:8002::153 |
   | AAAA | @ | 2606:50c0:8003::153 |
   | CNAME | www | openfyi.github.io |

   Remove any default A, AAAA or CNAME records your registrar added for @ and www. Do not use wildcard records.
4. **Verify the domain** to prevent takeover: organization Settings, Pages, Add a domain, `openfyi.org`; GitHub shows a TXT record (host `_github-pages-challenge-openfyi`, a value it gives you). Add it at the DNS provider and click Verify. Do this before step 2 if you can.
5. When DNS has propagated (minutes to hours), Settings, Pages, tick **Enforce HTTPS** (the certificate is issued automatically).
6. Check https://openfyi.org loads the page, and that http:// and www redirect.

## 5. Open the questions

Each of the 18 questions in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) is also in [questions.json](questions.json). With the GitHub CLI logged in (`gh auth login`) and the labels created:

```bash
jq -c '.[]' docs/questions.json | while read -r q; do
  gh issue create -R openfyi/spec --title "$(jq -r .title <<<"$q")" --body "$(jq -r .body <<<"$q")" $(jq -r '.labels[] | "--label " + .' <<<"$q" | tr '\n' ' ')
done
```

Pin the three most useful: key lapse recovery (8), trust warning wording (7), and profile status (13).

## 6. Then, in this order

1. Send the repository link privately to 5 to 10 people who will give sharp feedback (API designers, the Standard Webhooks authors, the ChangeSpec and JSON Feed authors as a courtesy). Give it a week.
2. Announce on X and elsewhere with a v0 draft label, two or three specific questions, and the Discussions link, and a longer post on your blog. Hold Show HN until there are real vendor feeds to show (aggregator feeds are fine if labeled), as the launch posts recommend.
3. Optional: tag the first release `v0.6.0-draft` so people can cite a fixed version.
