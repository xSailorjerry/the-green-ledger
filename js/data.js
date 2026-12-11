// Loads the newsroom snapshot, the reference data, and — when it is fast — the live wire.
import { wireState } from './live.js';

const NEWS_URL = new URL('../data/news.json', import.meta.url);
const STATES_URL = new URL('../data/states.json', import.meta.url);
const BILLS_URL = new URL('../data/bills.json', import.meta.url);
const CALENDAR_URL = new URL('../data/calendar.json', import.meta.url);
const GLOSSARY_URL = new URL('../data/glossary.json', import.meta.url);
const DETAILS_URL = new URL('../data/state-details.json', import.meta.url);
const IMAGES_URL = new URL('../data/images.json', import.meta.url);
const SUPPORTERS_URL = new URL('../data/supporters.json', import.meta.url);
const LETTERS_URL = new URL('../data/letters.json', import.meta.url);
const WIRE_META_URL = new URL('../data/wire-meta.json', import.meta.url);

export const CATEGORY_ORDER = ['Federal', 'States', 'Hemp & THC', 'Science', 'Business'];
export const STATUS_ORDER = ['adult-use', 'medical', 'cbd', 'prohibited'];
export const STATUS_META = {
  'adult-use': { label: 'Adult-use legal', short: 'Adult-use' },
  medical: { label: 'Medical only', short: 'Medical' },
  cbd: { label: 'CBD / low-THC only', short: 'CBD' },
  prohibited: { label: 'Prohibited', short: 'Prohibited' }
};

const store = {
  articles: [],
  states: [],
  bills: [],
  events: [],
  terms: [],
  details: new Map(),
  byId: new Map(),
  statesByCode: new Map(),
  counts: {},
  supporters: { names: [] },
  letters: [],
  feedCount: 0,
  freshIds: new Set(),
  liveIds: new Set(),
  loaded: null
};

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url.pathname} (${res.status})`);
  return res.json();
}

function normTitle(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function applyImageMap(articles, map) {
  const entries = (map || [])
    .map((entry) => ({ ...entry, norm: normTitle(entry.match) }))
    .filter((entry) => entry.norm && entry.image);
  if (!entries.length) return;
  articles.forEach((article) => {
    if (article.image) return;
    const title = normTitle(article.title);
    const hit = entries.find((entry) => title.includes(entry.norm));
    if (hit) {
      article.image = hit.image;
      article.imageCredit = hit.credit || article.source;
    }
  });
}

function normalizeArticle(raw) {
  const title = raw.title || 'Untitled';
  const clean = (value) =>
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  let body = Array.isArray(raw.body) ? raw.body.filter(Boolean) : [];
  if (body.length === 1 && clean(body[0]).startsWith(clean(title))) body = [];

  return {
    id: String(raw.id),
    title,
    dek: raw.dek || '',
    body,
    quote: raw.quote || '',
    author: raw.author || 'The Green Ledger',
    source: raw.source || 'The Green Ledger',
    sourceUrl: raw.sourceUrl || '',
    publishedAt: raw.publishedAt || new Date().toISOString(),
    category: raw.category || 'Federal',
    states: Array.isArray(raw.states) ? raw.states : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    image: raw.image || '',
    imageCredit: raw.imageCredit || ''
  };
}

function titleKey(title) {
  return String(title)
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\b(the|a|an|and|for|of|to|in|on|with|new|says|say|after|amid)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90);
}

function byDate(a, b) {
  return new Date(b.publishedAt) - new Date(a.publishedAt);
}

function reindex() {
  store.byId = new Map(store.articles.map((a) => [a.id, a]));
}

export function loadData() {
  if (store.loaded) return store.loaded;
  store.loaded = Promise.all([
    fetchJson(NEWS_URL),
    fetchJson(STATES_URL),
    fetchJson(BILLS_URL),
    fetchJson(CALENDAR_URL),
    fetchJson(GLOSSARY_URL),
    fetchJson(DETAILS_URL),
    fetchJson(IMAGES_URL),
    fetchJson(SUPPORTERS_URL).catch(() => ({ names: [] })),
    fetchJson(LETTERS_URL).catch(() => ({ letters: [] })),
    fetchJson(WIRE_META_URL).catch(() => ({ feeds: [] }))
  ]).then(([news, states, bills, calendar, glossary, details, images, supporters, letters, wireMeta]) => {
    store.articles = (news.articles || []).map(normalizeArticle).sort(byDate);
    applyImageMap(store.articles, images.images || []);
    store.supporters = supporters && Array.isArray(supporters.names) ? supporters : { names: [] };
    store.letters = letters.letters || [];
    store.feedCount = Array.isArray(wireMeta.feeds) ? wireMeta.feeds.length : 0;
    store.states = (states.states || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    store.bills = bills.bills || [];
    store.events = calendar.events || [];
    store.terms = glossary.terms || [];
    store.details = new Map((details.states || []).map((entry) => [entry.code, entry]));
    store.statesByCode = new Map(store.states.map((s) => [s.code, s]));
    store.counts = STATUS_ORDER.reduce((acc, key) => {
      acc[key] = store.states.filter((s) => s.status === key).length;
      return acc;
    }, {});
    store.generatedAt = news.generatedAt || '';
    store.statesAsOf = states.asOf || '';
    store.billsAsOf = bills.asOf || '';
    store.calendarAsOf = calendar.asOf || '';
    store.detailsAsOf = details.asOf || '';
    reindex();
    return store;
  });
  return store.loaded;
}

export function mergeWire(live) {
  if (!live || !Array.isArray(live.articles) || !live.articles.length) return [];
  const known = new Set(store.articles.map((a) => titleKey(a.title)));
  store.articles.forEach((a) => known.add(a.id));

  const fresh = [];
  for (const raw of live.articles) {
    const article = normalizeArticle(raw);
    const key = titleKey(article.title);
    if (known.has(key) || known.has(article.id)) continue;
    known.add(key);
    known.add(article.id);
    fresh.push(article);
  }
  if (!fresh.length) return [];

  store.articles = [...fresh, ...store.articles].sort(byDate).slice(0, 80);
  store.liveIds = new Set(live.articles.map((a) => String(a.id)));
  fresh.forEach((a) => store.freshIds.add(a.id));
  reindex();
  return fresh;
}

export function isFresh(id) {
  return store.freshIds.has(String(id));
}

export function getArticles() {
  return store.articles;
}

export function getStates() {
  return store.states;
}

export function getCounts() {
  return store.counts;
}

export function getBills() {
  return store.bills;
}

export function getEvents() {
  return store.events;
}

export function getTerms() {
  return store.terms;
}

export function getSupporters() {
  return store.supporters;
}

export function getLetters() {
  return store.letters;
}

export function getFeedCount() {
  return store.feedCount;
}

export function getDetails(code) {
  return store.details.get(String(code).toUpperCase()) || null;
}

export function categoryCounts() {
  const counts = new Map();
  store.articles.forEach((a) => counts.set(a.category, (counts.get(a.category) || 0) + 1));
  return counts;
}

export function articleById(id) {
  return store.byId.get(String(id)) || null;
}

export function stateByCode(code) {
  return store.statesByCode.get(String(code).toUpperCase()) || null;
}

export function federalArticles() {
  return store.articles.filter((a) => a.category === 'Federal');
}

export function stateArticles(code) {
  const upper = String(code).toUpperCase();
  return store.articles.filter((a) => a.states.includes(upper));
}

export function related(article, limit = 3) {
  if (!article) return [];
  return store.articles
    .filter((a) => a.id !== article.id)
    .map((a) => {
      let score = 0;
      if (a.category === article.category) score += 3;
      const shared = a.states.filter((code) => article.states.includes(code)).length;
      score += shared * 4;
      const sharedTags = a.tags.filter((tag) => article.tags.includes(tag)).length;
      score += sharedTags * 2;
      return { a, score };
    })
    .sort((x, y) => y.score - x.score || byDate(y.a, x.a))
    .slice(0, limit)
    .map((entry) => entry.a);
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'from', 'with', 'that', 'this', 'into', 'over', 'after', 'about', 'their', 'they',
  'legal', 'cannabis', 'marijuana', 'state', 'states', 'news', 'says', 'said', 'could', 'would', 'will',
  'plan', 'plans', 'bill', 'bills', 'law', 'laws', 'more', 'than', 'what', 'when', 'amid'
]);

function titleWords(title) {
  return String(title)
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOPWORDS.has(word));
}

export function clusters(limit = 3) {
  const groups = [];
  const used = new Set();
  const pool = store.articles.slice(0, 24);

  for (const article of pool) {
    if (used.has(article.id)) continue;
    const words = new Set(titleWords(article.title));
    const group = [article];

    for (const other of pool) {
      if (other.id === article.id || used.has(other.id)) continue;
      const shared = titleWords(other.title).filter((word) => words.has(word)).length;
      const sameState = other.states.some((code) => article.states.includes(code));
      if (shared >= 2 || (shared >= 1 && sameState)) group.push(other);
    }

    if (group.length > 1 && new Set(group.map((entry) => entry.source)).size > 1) {
      group.forEach((entry) => used.add(entry.id));
      groups.push(group);
      if (groups.length >= limit) break;
    }
  }

  return groups;
}

export function eventsForArticle(id) {
  return store.events.filter((event) => event.article === String(id));
}

export function search(query) {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { articles: store.articles.slice(0, 6), states: [], bills: [], terms: [] };
  }

  const articles = store.articles
    .map((a) => {
      const haystack = [a.title, a.dek, a.author, a.source, a.category, a.tags.join(' '), a.states.join(' ')]
        .join(' ')
        .toLowerCase();
      const body = a.body.join(' ').toLowerCase();
      let score = 0;
      if (a.title.toLowerCase().includes(q)) score += 6;
      if (haystack.includes(q)) score += 3;
      if (body.includes(q)) score += 1;
      return { a, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((x, y) => y.score - x.score || byDate(y.a, x.a))
    .slice(0, 8)
    .map((entry) => entry.a);

  const states = store.states
    .filter((s) => `${s.name} ${s.code} ${s.status} ${s.note}`.toLowerCase().includes(q))
    .slice(0, 4);

  const bills = store.bills
    .filter((bill) => `${bill.title} ${bill.state} ${bill.chamber} ${bill.sponsors} ${bill.summary}`.toLowerCase().includes(q))
    .slice(0, 3);

  const terms = store.terms.filter((term) => term.term.toLowerCase().includes(q)).slice(0, 3);

  return { articles, states, bills, terms };
}

export function liveGeneratedAt() {
  return wireState.generatedAt;
}
