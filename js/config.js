// Where the live wire lives. The GitHub Action rewrites data/news.json there.
export const WIRE_REPO = 'xSailorjerry/the-green-ledger';

export const LIVE_BASE = [
  `https://raw.githubusercontent.com/${WIRE_REPO}/main/data`,
  `https://cdn.jsdelivr.net/gh/${WIRE_REPO}@main/data`
];

export const LIVE_URLS = LIVE_BASE.map((base) => `${base}/news.json`);
export const LIVE_META_URLS = LIVE_BASE.map((base) => `${base}/wire-meta.json`);

// Money, email and ads. Leave a URL empty and the site says the thing is coming
// soon instead of showing a dead link. Nothing here is a secret.
export const SITE = {
  name: 'The Green Ledger',
  tagline: 'Cannabis law, hemp policy, and the science in between.',
  // The published site. Canonical links, og:url, sitemap.xml and the iOS app all
  // read this address; change it here if the published slug differs.
  origin: 'https://the-green-ledger.freemilk.app',
  email: '',
  newsletterName: 'The Morning Ledger',
  newsletterUrl: '',
  // The members' edition of the Brief, once it exists somewhere to link to.
  membersUrl: '',
  pollUrl: '',
  stripe: {
    monthly: '',
    yearly: '',
    founding: ''
  },
  ads: {
    enabled: false,
    network: 'none',
    client: '',
    script: ''
  },
  // Visits are counted by GoatCounter: no cookies, no personal data, Do Not
  // Track honoured. The code matches the snippet from the GoatCounter account.
  // The key is a read-only statistics key, so the daily Action can fill
  // #/traffic; a GOATCOUNTER_TOKEN secret in the repository wins over it.
  analytics: {
    enabled: true,
    provider: 'goatcounter',
    code: 'tgl',
    script: 'https://gc.zgo.at/count.js',
    key: '12z8ki6z7rnjo13t0w70u86zw21g63xtd82gviouckkznj4nucc'
  }
};

export function supportLink(key) {
  return SITE.stripe[key] || '';
}

export function newsletterLive() {
  return Boolean(SITE.newsletterUrl);
}

export function contactLive() {
  return Boolean(SITE.email);
}

// Empty until an address exists, so no view ever renders a mailto: with nothing after it.
export function contactLink(subject = '') {
  if (!SITE.email) return '';
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return `mailto:${SITE.email}${query}`;
}

export function supportOpen() {
  return Boolean(supportLink('monthly') || supportLink('founding'));
}

export function monetizationLive() {
  return Boolean(SITE.newsletterUrl || supportOpen() || SITE.ads.enabled);
}
