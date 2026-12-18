// Visits, counted by GoatCounter: cookie-free, no personal data, and off
// whenever the reader asks not to be tracked. GoatCounter counts a visit the
// first time a page is opened, not a reload. The counter script is added after
// the first paint, and one count is sent per route, never for a live repaint.
import { SITE } from './config.js';
import { currentRoute } from './router.js';

let loaded = false;
let lastPath = '';
let lastAt = 0;

export function analyticsCode() {
  return String(SITE.analytics?.code || '').trim();
}

function doNotTrack() {
  return (
    navigator.doNotTrack === '1' ||
    window.doNotTrack === '1' ||
    navigator.msDoNotTrack === '1' ||
    navigator.globalPrivacyControl === true
  );
}

// FreeMilk serves a project's preview at <name>-<id>--preview.freemilk.app, so
// the published host and its preview links both count; any other host does not.
function isSiteHost() {
  if (!SITE.origin) return true;
  let published;
  try {
    published = new URL(SITE.origin).hostname;
  } catch {
    return true;
  }
  const host = location.hostname;
  if (host === published) return true;
  const suffix = '.freemilk.app';
  if (published.endsWith(suffix) && host.endsWith(suffix)) {
    const name = published.slice(0, -suffix.length);
    return host.startsWith(`${name}-`) && host.endsWith('--preview.freemilk.app');
  }
  return false;
}

// Whether a count would be sent right now, apart from the host check: the traffic
// page reports this so the reader knows if their own visit is being counted.
export function analyticsOn() {
  if (!SITE.analytics?.enabled) return false;
  if (!analyticsCode()) return false;
  if (doNotTrack()) return false;
  return true;
}

function counting() {
  return analyticsOn() && isSiteHost();
}

// Whether this host counts right now: a host that is neither the published site
// nor one of its preview links does not, and the traffic page says so.
export function countingHere() {
  return counting();
}

export function publishedHost() {
  return isSiteHost();
}

// The path GoatCounter sees: the hash router's route, without its query, so
// /search?q=hemp is one page and a filter never invents a new one.
export function publicPath(route = currentRoute()) {
  switch (route?.name) {
    case 'home':
      return '/';
    case 'article':
      return `/article/${encodeURIComponent(route.id)}`;
    case 'bill':
      return `/bills/${encodeURIComponent(route.id)}`;
    case 'state':
      return `/states/${encodeURIComponent(route.id)}`;
    case 'topic':
      return `/topic/${encodeURIComponent(route.id)}`;
    case 'publisher':
      return `/source/${encodeURIComponent(route.id)}`;
    default:
      return `/${route?.name || ''}`;
  }
}

export function setupAnalytics() {
  if (!counting() || loaded) return;
  if (document.querySelector('script[data-ledger-analytics]')) return;

  // Told before the script loads: the path is ours, not the canonical address.
  window.goatcounter = {
    no_onload: false,
    allow_local: false,
    path: () => publicPath()
  };

  const script = document.createElement('script');
  script.async = true;
  script.src = SITE.analytics.script;
  script.dataset.goatcounter = `https://${analyticsCode()}.goatcounter.com/count`;
  script.dataset.ledgerAnalytics = 'true';
  script.addEventListener('load', () => {
    loaded = true;
  });

  const attach = () => {
    if (!document.querySelector('script[data-ledger-analytics]')) document.head.append(script);
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(attach, { timeout: 2500 });
  else window.setTimeout(attach, 700);
}

export function countPage(route) {
  if (!counting() || !loaded) return;
  const path = publicPath(route);
  const now = Date.now();
  if (path === lastPath && now - lastAt < 1500) return;
  lastPath = path;
  lastAt = now;
  const counter = window.goatcounter;
  if (!counter || typeof counter.count !== 'function') return;
  try {
    counter.count({ path, title: document.title });
  } catch {
    /* counting must never get in the way of the page */
  }
}
