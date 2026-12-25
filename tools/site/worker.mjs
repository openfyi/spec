// Serves openfyi.org from Cloudflare: the files tools/site/build.mjs makes, plus the headers a static host can't set.
const HOST = 'openfyi.org';
const FEED = '/.well-known/openfyi';
const FEED_LINK = `<https://${HOST}${FEED}>; rel="openfyi https://${HOST}/rel/feed"; type="application/feed+json"`;
const MARKDOWN = { '/': '/index.md', '/rel/feed': '/rel/feed.md' };

/** Markdown only when it is asked for by name and not ranked below HTML. Browsers never name it. */
export function wantsMarkdown(accept) {
  const q = {};
  for (const part of (accept || '').toLowerCase().split(',')) {
    const [type, ...params] = part.split(';').map((s) => s.trim());
    const w = params.find((s) => s.startsWith('q='));
    q[type] = w ? parseFloat(w.slice(2)) || 0 : 1;
  }
  const md = q['text/markdown'] || 0;
  return md > 0 && md >= (q['text/html'] || 0);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const live = url.hostname === HOST || url.hostname === 'www.' + HOST;
    if (live && (url.hostname !== HOST || url.protocol !== 'https:')) {
      return new Response(null, { status: 301, headers: { location: `https://${HOST}${url.pathname}${url.search}` } });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed\n', { status: 405, headers: { allow: 'GET, HEAD' } });
    }

    const page = Object.hasOwn(MARKDOWN, url.pathname);
    const asMarkdown = page && wantsMarkdown(request.headers.get('accept'));
    const path = asMarkdown ? MARKDOWN[url.pathname] : url.pathname;
    const got = await env.ASSETS.fetch(new Request(new URL(path, url), request));
    const res = new Response(got.body, got);
    const h = res.headers;
    h.set('access-control-allow-origin', '*');
    h.set('x-content-type-options', 'nosniff');
    h.set('strict-transport-security', 'max-age=31536000');
    if (!live) h.set('x-robots-tag', 'noindex');
    if (page) h.append('vary', 'Accept');
    if (got.status !== 200 && got.status !== 304) return res;

    h.set('cache-control', 'public, max-age=600');
    if (path === FEED) {
      h.set('content-type', 'application/feed+json');
      h.set('cache-control', 'public, max-age=900');
    } else if (path.endsWith('.md')) {
      h.set('content-type', 'text/markdown; charset=utf-8');
      const of = Object.keys(MARKDOWN).find((p) => MARKDOWN[p] === path);
      if (of) h.set('link', `<https://${HOST}${of}>; rel="canonical"`);
    } else if (page) {
      h.set('content-type', 'text/html; charset=utf-8');
      h.set('link', [FEED_LINK, `<${MARKDOWN[path]}>; rel="alternate"; type="text/markdown"`, '</llms.txt>; rel="describedby"; type="text/plain"'].join(', '));
    } else if (path.endsWith('.txt')) {
      h.set('content-type', 'text/plain; charset=utf-8');
    }
    return res;
  },
};
