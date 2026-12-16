# Site (openfyi.org)

One static page: `index.html`, `style.css`, `favicon.svg`, `404.html`. No build step, no framework, no JavaScript, no third-party requests, no trackers. The example notice on the page is the highlighted contents of `examples/00-minimal-notice.json` (the 10-field minimal notice); if that file changes, update the page.

Preview locally:

```bash
cd site && python3 -m http.server 8080    # then open http://localhost:8080
```

## Pages setup (summary; full steps in docs/LAUNCH_CHECKLIST.md)

1. Repository Settings, Pages, **Source: GitHub Actions**. The workflow `.github/workflows/pages.yml` uploads this folder.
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

DNS is on Cloudflare: set the A, AAAA and CNAME records above to **DNS only** (gray cloud, proxy off). See [docs/LAUNCH_CHECKLIST.md](../docs/LAUNCH_CHECKLIST.md).
