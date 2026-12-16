// Helpers for the FYI feed: a JSON Feed 1.1 document whose items carry the notices in _openfyi.
export const JSON_FEED_VERSION = 'https://jsonfeed.org/version/1.1';
export const FEED_PATH = '/.well-known/openfyi';

/** The notices of a feed, in feed order. Items without _openfyi are skipped. */
export function feedNotices(feed) {
  return (Array.isArray(feed && feed.items) ? feed.items : []).map((i) => i && i._openfyi).filter((n) => n && typeof n === 'object');
}

/** A JSON Feed item for one notice. Feed readers see the copied fields; the notice in _openfyi is the record. */
export function itemFor(n, { url } = {}) {
  return {
    id: n.id,
    ...(url ? { url } : {}),
    title: n.title,
    content_text: n.summary,
    date_published: n.published_at,
    ...(n.updated_at && n.updated_at !== n.published_at ? { date_modified: n.updated_at } : {}),
    _openfyi: n,
  };
}

/** The first https link of a public notice: the page a feed reader opens. */
function humanUrl(n) {
  if (n.scope && n.scope.visibility && n.scope.visibility !== 'public') return undefined;
  const l = (n.links || []).find((x) => /^https:/.test(x.href));
  return l && l.href;
}

/** Wrap notices in an FYI feed. Notices should be newest first, one per id (the latest revision). */
export function buildFeed(notices, { vendor, name, title, signing, next_url } = {}) {
  const host = 'https://' + vendor;
  return {
    version: JSON_FEED_VERSION,
    title: title || (name || vendor) + ' notices',
    home_page_url: host + '/',
    feed_url: host + FEED_PATH,
    ...(next_url ? { next_url } : {}),
    _openfyi: { fyi: '0.6', vendor: { id: vendor, ...(name ? { name } : {}) }, ...(signing ? { signing } : {}) },
    items: notices.map((n) => itemFor(n, { url: humanUrl(n) })),
  };
}
