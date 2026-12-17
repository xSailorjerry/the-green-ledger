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
const TOPICS_URL = new URL('../data/topics.json', import.meta.url);
const CHANGES_URL = new URL('../data/changes.json', import.meta.url);
const TRAFFIC_URL = new URL('../data/traffic.json', import.meta.url);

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
  topics: [],
  changes: [],
  traffic: null,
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
    fetchJson(WIRE_META_URL).catch(() => ({ feeds: [] })),
    fetchJson(TOPICS_URL).catch(() => ({ topics: [] })),
    fetchJson(CHANGES_URL).catch(() => ({ changes: [] })),
    fetchJson(TRAFFIC_URL).catch(() => null)
  ]).then(([news, states, bills, calendar, glossary, details, images, supporters, letters, wireMeta, topics, changes, traffic]) => {
    store.articles = (news.articles || []).map(normalizeArticle).sort(byDate);
    applyImageMap(store.articles, images.images || []);
    store.supporters = supporters && Array.isArray(supporters.names) ? supporters : { names: [] };
    store.letters = letters.letters || [];
    store.topics = (topics.topics || []).map((topic) => ({
      slug: String(topic.slug || ''),
      name: topic.name || topic.slug || '',
      line: topic.line || '',
      match: Array.isArray(topic.match) ? topic.match : []
    })).filter((topic) => topic.slug);
    store.changes = (changes.changes || []).map((change) => ({
      id: String(change.id || ''),
      date: change.date || '',
      kind: change.kind || 'state',
      entity: String(change.entity || ''),
      field: change.field || 'Status',
      from: change.from || '',
      to: change.to || '',
      note: change.note || '',
      article: change.article || ''
    })).filter((change) => change.id && change.date);
    store.feedCount = Array.isArray(wireMeta.feeds) ? wireMeta.feeds.length : 0;
    store.traffic = traffic && Array.isArray(traffic.windows) ? traffic : null;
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
    store.changesAsOf = changes.asOf || '';
    store.changesNote = changes.note || '';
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


/* ------------------------------------------------ depth: bills, states, topics */

export function billById(id) {
  return store.bills.find((bill) => bill.id === String(id)) || null;
}

export function stateBills(code) {
  const upper = String(code).toUpperCase();
  return store.bills.filter((bill) => bill.state === upper);
}

export function eventsForState(code) {
  const upper = String(code).toUpperCase();
  const state = stateByCode(upper);
  const name = state ? state.name.toLowerCase() : '';
  return store.events.filter((event) => {
    const who = String(event.who || '');
    if (who === 'Federal') return false;
    if (who === upper) return true;
    if (name && who.toLowerCase() === name) return true;
    return name.length > 4 && who.toLowerCase().includes(name);
  });
}

export function sourceSlug(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function publishers() {
  const bySlug = new Map();
  store.articles.forEach((article) => {
    const slug = sourceSlug(article.source);
    if (!slug) return;
    const entry = bySlug.get(slug) || {
      slug,
      name: article.source,
      url: '',
      articles: []
    };
    if (!entry.url && article.sourceUrl) entry.url = article.sourceUrl;
    entry.articles.push(article);
    bySlug.set(slug, entry);
  });
  return [...bySlug.values()].sort((a, b) => b.articles.length - a.articles.length || a.name.localeCompare(b.name));
}

export function publisherBySlug(slug) {
  const wanted = String(slug).toLowerCase();
  return publishers().find((entry) => entry.slug === wanted) || null;
}

export function getTopics() {
  return store.topics;
}

export function topicBySlug(slug) {
  const wanted = String(slug).toLowerCase();
  return store.topics.find((topic) => topic.slug === wanted) || null;
}

export function topicStories(slug) {
  const topic = topicBySlug(slug);
  // "muscle-strength", "Muscle Strength" and "muscle strength" are one topic.
  const norm = (value) =>
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const words = [String(slug), ...(topic ? topic.match : [])]
    .map(norm)
    .filter(Boolean);
  if (!words.length) return [];

  return store.articles.filter((article) => {
    const tags = article.tags.map(norm).filter(Boolean);
    if (tags.some((tag) => words.some((word) => tag.includes(word) || word.includes(tag)))) return true;
    const text = norm(`${article.title} ${article.dek}`);
    return words.some((word) => text.includes(word));
  });
}

export function topicCounts() {
  return store.topics
    .map((topic) => ({ ...topic, count: topicStories(topic.slug).length }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/* ------------------------------------------------------ tracker change log */

export function getChanges() {
  return store.changes
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date) || a.id.localeCompare(b.id));
}

export function getChangesNote() {
  return store.changesNote;
}

export function billChanges(id) {
  const wanted = String(id);
  return getChanges().filter((change) => change.entity === wanted);
}

export function stateChanges(code) {
  const upper = String(code).toUpperCase();
  return getChanges().filter((change) => String(change.entity).toUpperCase() === upper);
}

export function changesSince(cut) {
  if (!cut) return getChanges();
  const since = new Date(cut).getTime();
  if (Number.isNaN(since)) return getChanges();
  return getChanges().filter((change) => new Date(change.date).getTime() > since);
}

export function storiesSince(cut) {
  if (!cut) return [];
  const since = new Date(cut).getTime();
  if (Number.isNaN(since)) return [];
  return store.articles.filter((article) => new Date(article.publishedAt).getTime() > since);
}

// The bill actions a bill row already carries, in the change log's shape.
export function billActionChanges(bill) {
  if (!bill || !bill.lastActionDate) return [];
  return [{
    id: `${bill.id}-action`,
    date: bill.lastActionDate,
    kind: 'bill',
    entity: bill.id,
    field: bill.title,
    from: '',
    to: bill.statusLabel || bill.status,
    note: bill.lastAction,
    article: bill.article || ''
  }];
}

/* --------------------------------------------------------- full-text search */

export function searchAll(query) {
  const norm = (value) =>
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const q = norm(query);
  if (!q) {
    return { articles: [], states: [], bills: [], terms: [], topics: [], total: 0 };
  }
  const text = norm;
  // "muscle-strength" and "Muscle Strength" are one query.
  const hits = (value) => text(value).includes(q);

  const articles = store.articles
    .map((article) => {
      let score = 0;
      if (text(article.title).includes(q)) score += 6;
      if (text(article.dek).includes(q)) score += 3;
      if (text(article.author).includes(q) || text(article.source).includes(q)) score += 2;
      if (article.tags.some((tag) => text(tag).includes(q))) score += 3;
      if (text(article.category).includes(q)) score += 2;
      if (article.states.some((code) => text(code) === q)) score += 3;
      if (hits(article.body.join(' '))) score += 1;
      return { article, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || byDate(a.article, b.article))
    .map((entry) => entry.article);

  const states = store.states.filter((state) =>
    hits(`${state.name} ${state.code} ${state.status} ${state.note}`));
  const bills = store.bills.filter((bill) =>
    hits(`${bill.title} ${bill.state} ${bill.chamber} ${bill.sponsors} ${bill.statusLabel} ${bill.summary}`));
  const terms = store.terms.filter((term) =>
    hits(`${term.term} ${term.definition}`));
  const topics = topicCounts().filter((topic) =>
    hits(`${topic.name} ${topic.slug} ${topic.line}`));

  return {
    articles,
    states,
    bills,
    terms,
    topics,
    total: articles.length + states.length + bills.length + terms.length + topics.length
  };
}


/* ------------------------------------------------------------------ traffic */

export function getTraffic() {
  return store.traffic;
}

// A counted path, named: the story, bill, state or page it points at.
export function pathLabel(path) {
  const value = String(path || '/');
  if (value === '/' || value === '') return 'Front page';

  const article = value.match(/^\/article\/(.+)$/);
  if (article) {
    const id = decodeURIComponent(article[1]);
    const story = store.byId.get(id);
    return story ? story.title : id;
  }

  const bill = value.match(/^\/bills\/(.+)$/);
  if (bill) {
    const id = decodeURIComponent(bill[1]);
    const found = store.bills.find((entry) => entry.id === id);
    return found ? found.title : id;
  }

  const state = value.match(/^\/states\/(.+)$/);
  if (state) {
    const code = decodeURIComponent(state[1]);
    const found = stateByCode(code);
    return found ? found.name : code;
  }

  const topic = value.match(/^\/topic\/(.+)$/);
  if (topic) {
    const slug = decodeURIComponent(topic[1]);
    const found = topicBySlug(slug);
    return found ? found.name : slug;
  }

  const source = value.match(/^\/source\/(.+)$/);
  if (source) {
    const slug = decodeURIComponent(source[1]);
    const found = publisherBySlug(slug);
    return found ? found.name : slug;
  }

  const pages = {
    '/wire': 'The Wire',
    '/laws': 'Laws & Regulation',
    '/bills': 'Bill tracker',
    '/states': 'States',
    '/calendar': 'Deadlines',
    '/science': 'Science',
    '/compare': 'Compare states',
    '/glossary': 'Glossary',
    '/sources': 'Sources & corrections',
    '/support': 'Support',
    '/members': 'Members',
    '/advertise': 'Advertise',
    '/about': 'About',
    '/privacy': 'Privacy',
    '/terms': 'Terms',
    '/search': 'Search',
    '/since': 'Since your last visit',
    '/changes': 'Tracker changes',
    '/traffic': 'Traffic'
  };
  return pages[value] || value;
}
