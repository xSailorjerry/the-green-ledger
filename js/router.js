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
  'terms'
]);

export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const query = new URLSearchParams(queryPart || '');
  return { segments, query };
}

export function currentRoute() {
  const { segments, query } = parseHash();
  const name = segments[0] || 'home';
  if (name === 'article' && segments[1]) {
    return { name: 'article', id: decodeURIComponent(segments[1]), query, key: `article:${segments[1]}` };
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
