// Where the live wire lives. The GitHub Action rewrites data/news.json there.
export const WIRE_REPO = 'xSailorjerry/the-green-ledger';

export const LIVE_BASE = [
  `https://raw.githubusercontent.com/${WIRE_REPO}/main/data`,
  `https://cdn.jsdelivr.net/gh/${WIRE_REPO}@main/data`
];

export const LIVE_URLS = LIVE_BASE.map((base) => `${base}/news.json`);
export const LIVE_META_URLS = LIVE_BASE.map((base) => `${base}/wire-meta.json`);
