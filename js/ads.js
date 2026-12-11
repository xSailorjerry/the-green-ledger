// Money-facing pieces: newsletter capture, support strip, sponsored cards and ad
// slots. Everything is off until a URL or a network exists, so the site can ship
// without a single empty box or a dead button.
import { SITE, supportLink, newsletterLive } from './config.js';
import { adsAllowed } from './consent.js';
import { esc } from './ui.js';

let slots = [];
let sponsors = [];

async function fetchJson(path) {
  const res = await fetch(new URL(path, import.meta.url));
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export async function setupMonetization() {
  try {
    const ads = await fetchJson('../data/ads.json');
    slots = ads.slots || [];
  } catch {
    slots = [];
  }
  try {
    const house = await fetchJson('../data/sponsors.json');
    sponsors = house.enabled ? house.sponsors || [] : [];
  } catch {
    sponsors = [];
  }
}

export function adPreview() {
  const search = new URLSearchParams(location.search).get('ads');
  const hash = new URLSearchParams(location.hash.split('?')[1] || '').get('ads');
  return search === 'preview' || hash === 'preview';
}

function adVisible(id) {
  if (adPreview()) return true;
  if (!SITE.ads.enabled) return false;
  if (!adsAllowed()) return false;
  const slot = slots.find((entry) => entry.id === id);
  return Boolean(slot && slot.enabled);
}

export function adSlot(id) {
  if (!adPreview() && !adVisible(id)) return '';
  const slot = slots.find((entry) => entry.id === id);
  const label = slot ? slot.placement : 'Advertisement';
  const size = slot ? slot.size : 'Reserved space';
  return `<aside class="ad-slot" data-ad="${esc(id)}" aria-label="Advertisement">
    <p class="ad-label">Advertisement · ${esc(label)}</p>
    <div class="ad-frame"><span>${esc(size)}</span></div>
    ${adPreview() ? '<p class="ad-note">Preview only. No ad script is loaded.</p>' : ''}
  </aside>`;
}

export function sponsorHtml(placement = 'feed-top') {
  if (!SITE.ads.enabled && !adPreview()) return '';
  const sponsor = sponsors.find((entry) => entry.placement === placement);
  if (!sponsor) return '';
  return `<aside class="sponsor-line">
    <span class="sponsor-label">Sponsored</span>
    <a href="${esc(sponsor.url)}" target="_blank" rel="sponsored noopener">${esc(sponsor.name)} — ${esc(sponsor.line)}</a>
  </aside>`;
}

function subscribeHref() {
  if (newsletterLive()) return SITE.newsletterUrl;
  return `mailto:${SITE.email}?subject=${encodeURIComponent(`${SITE.newsletterName} subscribe`)}`;
}

export function newsletterHtml(variant = 'card') {
  return `<aside class="newsletter newsletter--${esc(variant)}">
    <div class="newsletter-copy">
      <p class="eyebrow">${esc(SITE.newsletterName)}</p>
      <h3>${newsletterLive() ? 'One email, every weekday, nothing else.' : 'The daily email is launching soon.'}</h3>
      <p>${newsletterLive()
        ? 'The five stories that move cannabis policy, in your inbox before the lobbyists finish their coffee.'
        : 'Join the list and you will get the first issue. No spam, no sharing your address.'}</p>
    </div>
    <div class="newsletter-actions">
      <a class="btn ${newsletterLive() ? 'btn--primary' : 'btn--ghost'}" href="${esc(subscribeHref())}"${newsletterLive() ? ' target="_blank" rel="noopener"' : ''}>
        ${newsletterLive() ? 'Subscribe free' : 'Join the list'}
      </a>
      <p class="newsletter-note">Unsubscribe in one click. Privacy policy applies.</p>
    </div>
  </aside>`;
}

export function supportStripHtml() {
  const href = supportLink('monthly');
  return `<aside class="support-strip">
    <div>
      <p class="eyebrow">Free to read</p>
      <p>Every story, tracker and deadline stays free. Readers who can, chip in so it stays that way.</p>
    </div>
    <a class="btn ${href ? 'btn--primary' : 'btn--ghost'}" href="${href ? esc(href) : '#/support'}"${href ? ' target="_blank" rel="noopener"' : ''}>
      ${href ? 'Become a supporter' : 'See the options'}
    </a>
  </aside>`;
}

export function loadAdScript() {
  if (!SITE.ads.enabled || !SITE.ads.script) return;
  if (!adsAllowed()) return;
  if (document.querySelector('script[data-ledger-ads]')) return;
  const script = document.createElement('script');
  script.src = SITE.ads.script;
  script.async = true;
  script.dataset.ledgerAds = 'true';
  script.dataset.client = SITE.ads.client;
  document.head.append(script);
}

export function setupAds() {
  document.addEventListener('consent:change', loadAdScript);
  loadAdScript();
}
