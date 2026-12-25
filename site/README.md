# Site (openfyi.org)

The source of openfyi.org: static files, no framework, no JavaScript in the pages, no third-party requests, no trackers. The example notice on the home page is the highlighted contents of `examples/00-minimal-notice.json` (the 10-field minimal notice); if that file changes, update the page.

`npm run build:site` writes everything the site serves to `tools/site/dist/`:

| Address | Made from |
|---|---|
| `/`, `/rel/feed` | the HTML pages here, each with a markdown copy at `/index.md` and `/rel/feed.md` |
| `/.well-known/openfyi`, `/robots.txt`, `/llms.txt` | the files here |
| `/spec/0.6/` | the spec as markdown, from `spec/` and `incubating/`, with links rewritten to the copies on the site |
| `/schema/0.6/`, `/registry/v1/` | `schema/` and `registry/` |
| `/sitemap.xml` | the list of pages and spec files |

A new spec document goes in `llms.txt` too. The addresses under `/spec/0.6/` follow the working draft and change with it until 0.6 is replaced.

`tools/site/worker.mjs` and `wrangler.jsonc` serve the same files from Cloudflare, with the headers GitHub Pages cannot set: the feed's `application/feed+json`, a `Link` to the feed, and markdown for a request that asks for it.

Preview locally:

```bash
npm run build:site && cd tools/site/dist && python3 -m http.server 8080    # then open http://localhost:8080
```

## Pages setup (summary; full steps in CLAUDE.md, Part A)

1. Repository Settings, Pages, **Source: GitHub Actions**. The workflow `.github/workflows/pages.yml` builds the site and uploads `tools/site/dist`.
2. Settings, Pages, **Custom domain: openfyi.org**, then **Enforce HTTPS** once the certificate is issued. (With an Actions deployment GitHub ignores the `CNAME` file here and uses this setting. The file is kept for anyone who deploys this folder from a branch.)
3. Verify the domain for the organization first (Settings, Pages, Add a domain) to prevent takeover.

## DNS records for openfyi.org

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
| TXT | _github-pages-challenge-openfyi | the value GitHub shows when you verify the domain |

Remove any default A, AAAA or CNAME records for @ and www that the registrar added, and do not add wildcard records.

DNS is on Cloudflare: set the A, AAAA and CNAME records above to **DNS only** (gray cloud, proxy off). See [CLAUDE.md](../CLAUDE.md), A6.
