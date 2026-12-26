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

The site is hosted on Cloudflare: `tools/site/worker.mjs` and `wrangler.jsonc` serve those files with the headers GitHub Pages cannot set: the feed's `application/feed+json`, a `Link` to the feed, and markdown for a request that asks for it.

Preview locally:

```bash
npm run build:site && cd tools/site/dist && python3 -m http.server 8080    # then open http://localhost:8080
```

## Hosting

openfyi.org is a Cloudflare Worker with static assets, named `openfyi-site`. To publish, with `CLOUDFLARE_API_TOKEN` set:

```bash
npm run deploy:site
```

The Worker answers `openfyi.org/*` and `www.openfyi.org/*`. The A, AAAA and CNAME records for `@` and `www` still hold GitHub's addresses, with the proxy on (orange cloud), so turning the proxy off for those records sends visitors back to GitHub Pages. `.github/workflows/pages.yml` keeps that copy current on every push. The MX, SPF, DKIM and DMARC records belong to the domain's email; leave them alone.

Cloudflare settings that matter to a site programs read:

| Setting | Value | Why |
|---|---|---|
| Browser Integrity Check | off | It refuses some plain scripts, Python's urllib among them, with a 403. A feed's readers are scripts. |
| Bot Fight Mode, AI bot blocking | off | Agents and crawlers are welcome. |
| Managed robots.txt | off | It would add rules that contradict ours. |
| Custom rule: junk probes | block | WordPress, `.env`, `.git` and similar paths this site never serves. `/.well-known/` stays open, and YAML is left out in case the spec publishes some. |
| Rate limit: floods | 429 for 10 seconds, with `Retry-After` | Set far above the polling rate in the Delivery profile. Verified crawlers are exempt. |
| Email obfuscation, Rocket Loader, Automatic HTTPS Rewrites, Web Analytics (RUM) | off | They can change the pages, and the site says it has no trackers. |
| Network Error Logging | off | It asks browsers to report to a third party. |
| Browser Cache TTL | respect existing headers | The Worker sets `Cache-Control`. |
| SSL, Always Use HTTPS | Full (strict), on | Every request ends up on HTTPS with a checked certificate. |
