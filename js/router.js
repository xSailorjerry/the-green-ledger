// Hash router: every view is deep-linkable and works on a static host.
const SECTIONS = new Set([
  'wire',
  'laws',
  'bills',
  'states',
  'calendar',
  'science',
  'compare',
  'glossary',
  'sources',
  'support',
  'members',
  'advertise',
  'about',
  'privacy',
  'terms',
  'search',
  'since',
  'changes',
  'traffic'
]);

// A route with one id after it opens the page for that thing.
const DETAILS = {
  article: 'article',
  bills: 'bill',
  states: 'state',
  topic: 'topic',
  source: 'publisher'
};

export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const query = new URLSearchParams(queryPart || '');
  return { segments, query };
}

export function currentRoute() {
  const { segments, query } = parseHash();
  const [name, id] = segments;
  if (!name) return { name: 'home', query, key: 'home' };

  if (DETAILS[name] && id) {
    const detail = DETAILS[name];
    return { name: detail, id: decodeURIComponent(id), query, key: `${detail}:${id}` };
  }
  if (SECTIONS.has(name)) return { name, query, key: name };
  return { name: 'home', query, key: 'home' };
}

export function go(hash) {
  if (location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  location.hash = hash;
}

export function start(handler) {
  window.addEventListener('hashchange', () => handler(currentRoute()));
  handler(currentRoute());
}
