// Live wire: reads the JSON the scheduled Action keeps fresh in the public repo,
// falls back to the bundled snapshot, and polls while the page is open.
import { LIVE_URLS, LIVE_META_URLS } from './config.js';

const CACHE_KEY = 'gl.wire.v1';
const TIMEOUT = 7000;

export const wireState = {
  ok: false,
  fetchedAt: 0,
  generatedAt: '',
  source: 'snapshot'
};

function readCache() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    return parsed && Array.isArray(parsed.articles) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ generatedAt: data.generatedAt || '', articles: data.articles }));
  } catch {
    /* private mode: live data stays in memory */
  }
}

async function getJson(url, ms = TIMEOUT) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { accept: 'application/json' }
    });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function loadWire() {
  for (const base of LIVE_URLS) {
    try {
      const data = await getJson(`${base}?source=ledger`);
      const clean = data && Array.isArray(data.articles) ? data.articles.filter((item) => item && item.id && item.title) : [];
      if (clean.length < 3) continue;
      wireState.ok = true;
      wireState.fetchedAt = Date.now();
      wireState.generatedAt = data.generatedAt || '';
      wireState.source = 'live';
      writeCache({ generatedAt: data.generatedAt, articles: clean });
      return { generatedAt: data.generatedAt || '', articles: clean };
    } catch {
      /* try the mirror, then the cache */
    }
  }

  const cached = readCache();
  if (cached) {
    // A poll that fails does not turn a live issue into a snapshot: the label warns
    // once the copy on screen has gone unrefreshed for a while.
    const wasLive = wireState.ok && wireState.source === 'live';
    wireState.ok = wasLive;
    wireState.fetchedAt = wasLive ? wireState.fetchedAt : Date.now();
    wireState.generatedAt = cached.generatedAt;
    wireState.source = wasLive ? 'live' : 'cache';
    return cached;
  }

  return null;
}

export async function loadWireMeta() {
  for (const url of LIVE_META_URLS) {
    try {
      const meta = await getJson(`${url}?source=ledger`, 5000);
      if (meta && Array.isArray(meta.feeds)) return meta;
    } catch {
      /* fall through */
    }
  }
  return null;
}

export function wireAge() {
  return wireState.fetchedAt ? Date.now() - wireState.fetchedAt : Infinity;
}

export function wireLabel() {
  if (!wireState.ok && wireState.source === 'snapshot') return 'Snapshot';
  if (!wireState.fetchedAt) return 'Snapshot';
  const minutes = Math.max(0, Math.round((Date.now() - wireState.fetchedAt) / 60000));
  if (minutes < 1) return 'Updated just now';
  if (minutes < 60) return `Updated ${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Updated ${hours}h ago`;
  return 'Snapshot';
}

export function startPolling(onFresh, interval = 5 * 60 * 1000) {
  let timer = 0;
  let stopped = false;

  const check = async () => {
    if (stopped || document.hidden) return;
    const data = await loadWire();
    if (!stopped && data) onFresh(data);
  };

  timer = window.setInterval(check, interval);
  const onVisible = () => {
    if (!document.hidden) check();
  };
  document.addEventListener('visibilitychange', onVisible);

  return () => {
    stopped = true;
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
