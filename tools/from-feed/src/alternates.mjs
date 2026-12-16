// Human-readable alternates of an FYI feed: RSS 2.0 and Atom 1.0 generated from the JSON feed.
// The JSON feed is the record. These carry only what a feed reader shows: no notice, no signature.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const when = (n, item) => item.date_modified || item.date_published || n.updated_at || n.published_at;
const rfc822 = (s) => { const d = new Date(s); return Number.isNaN(d.getTime()) ? '' : d.toUTCString(); };
const iso = (s) => { const d = new Date(s); return Number.isNaN(d.getTime()) ? '' : d.toISOString().replace('.000Z', 'Z'); };
const NOTE = 'Generated from the FYI JSON feed. The JSON feed is the record; this copy has no signature and none of the typed fields.';

function view(feed, item) {
  const n = item._openfyi || {};
  return {
    id: item.id, url: item.url || '', title: item.title || n.title || item.id, text: item.content_text || n.summary || '',
    published: item.date_published || n.published_at, updated: when(n, item), cats: [n.type, n.severity].filter(Boolean),
    vendor: (feed._openfyi && feed._openfyi.vendor && feed._openfyi.vendor.id) || '',
  };
}

export function toRss(feed) {
  const home = feed.home_page_url || (feed.feed_url ? new URL('/', feed.feed_url).href : '');
  const items = feed.items.map((it) => {
    const v = view(feed, it);
    return '    <item>\n      <title>' + esc(v.title) + '</title>\n' + (v.url ? '      <link>' + esc(v.url) + '</link>\n' : '') +
      '      <guid isPermaLink="false">' + esc(v.id) + '</guid>\n' + (rfc822(v.published) ? '      <pubDate>' + rfc822(v.published) + '</pubDate>\n' : '') +
      v.cats.map((c) => '      <category>' + esc(c) + '</category>\n').join('') + '      <description>' + esc(v.text) + '</description>\n    </item>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<!-- ' + NOTE + ' -->\n<rss version="2.0">\n  <channel>\n    <title>' + esc(feed.title) + '</title>\n    <link>' + esc(home) + '</link>\n    <description>' + esc(feed.title) + '</description>\n' + items.join('\n') + '\n  </channel>\n</rss>\n';
}

export function toAtom(feed) {
  const home = feed.home_page_url || '';
  const vendor = (feed._openfyi && feed._openfyi.vendor && feed._openfyi.vendor.id) || 'unknown';
  const ups = feed.items.map((it) => iso(view(feed, it).updated)).filter(Boolean).sort();
  const entries = feed.items.map((it) => {
    const v = view(feed, it);
    return '  <entry>\n    <id>urn:openfyi:' + esc(vendor) + ':' + esc(v.id) + '</id>\n    <title>' + esc(v.title) + '</title>\n' + (v.url ? '    <link href="' + esc(v.url) + '"/>\n' : '') +
      '    <updated>' + (iso(v.updated) || '1970-01-01T00:00:00Z') + '</updated>\n' + (iso(v.published) ? '    <published>' + iso(v.published) + '</published>\n' : '') +
      v.cats.map((c) => '    <category term="' + esc(c) + '"/>\n').join('') + '    <summary>' + esc(v.text) + '</summary>\n  </entry>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<!-- ' + NOTE + ' -->\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <id>' + esc(feed.feed_url || 'urn:openfyi:' + vendor) + '</id>\n  <title>' + esc(feed.title) + '</title>\n' +
    (home ? '  <link href="' + esc(home) + '"/>\n' : '') + (feed.feed_url ? '  <link rel="self" type="application/feed+json" href="' + esc(feed.feed_url) + '"/>\n' : '') +
    '  <updated>' + (ups[ups.length - 1] || '1970-01-01T00:00:00Z') + '</updated>\n' + entries.join('\n') + '\n</feed>\n';
}
