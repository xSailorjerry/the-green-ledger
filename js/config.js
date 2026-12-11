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
  origin: '',
  email: 'hello@thegreenledger.example',
  newsletterName: 'The Morning Ledger',
  newsletterUrl: '',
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
  analytics: {
    enabled: false,
    script: ''
  }
};

export function supportLink(key) {
  return SITE.stripe[key] || '';
}

export function newsletterLive() {
  return Boolean(SITE.newsletterUrl);
}

export function monetizationLive() {
  return Boolean(SITE.newsletterUrl || supportLink('monthly') || SITE.ads.enabled);
}
