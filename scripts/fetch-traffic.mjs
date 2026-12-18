// Writes data/traffic.json from the GoatCounter API: thirty days of daily
// visits, and for seven and thirty days the top pages, referrers, browsers,
// systems and countries. No dependencies. Without a code or a key it writes
// nothing and says why. Run once a day by .github/workflows/traffic.yml.
// The account's read-only statistics key is SITE.analytics.key in js/config.js,
// or the repository secret GOATCOUNTER_TOKEN, which wins if both are set.
import { readFile, writeFile } from 'node:fs/promises';

const read = async (path, fallback = '') => readFile(path, 'utf8').catch(() => fallback);

// The key is the account's read-only statistics key, either the repository
// secret GOATCOUNTER_TOKEN or SITE.analytics.key in js/config.js.
async function readSettings() {
  const text = await read('js/config.js');
  const block = text.match(/analytics:\s*\{[\s\S]*?\}/);
  const fromBlock = (name) => {
    if (!block) return '';
    const match = block[0].match(new RegExp(`${name}:\\s*'([^']*)'`));
    return match ? match[1].trim() : '';
  };
  return {
    code: fromBlock('code'),
    key: (process.env.GOATCOUNTER_TOKEN || fromBlock('key')).trim()
  };
}

const { code, key: token } = await readSettings();

if (!code) {
  console.log('No GoatCounter code in js/config.js: nothing written.');
  process.exit(0);
}
if (!token) {
  console.log('No GoatCounter key (GOATCOUNTER_TOKEN or js/config.js): nothing written.');
  process.exit(0);
}

const API = `https://${code}.goatcounter.com/api/v0`;

const iso = (date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');
const day = (date) => date.toISOString().slice(0, 10);

// The API asks for times rounded to the hour.
function hourNow() {
  const date = new Date();
  date.setUTCMinutes(0, 0, 0);
  return date;
}

function hoursAgo(hours) {
  const date = hourNow();
  date.setUTCHours(date.getUTCHours() - hours);
  return date;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(path, params = {}) {
  const url = new URL(`${API}${path}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, String(value));
  });

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        accept: 'application/json'
      }
    });
    if (res.status === 429) {
      // Four requests a second is the limit, counted per address, so a shared
      // runner can be turned away even when this script is gentle.
      const reset = Number(res.headers.get('x-rate-limit-reset')) || attempt * 2;
      await sleep(Math.min(Math.max(reset, 1), 20) * 1000 + 250);
      continue;
    }
    if (!res.ok) throw new Error(`${path} answered ${res.status}`);
    const body = await res.json();
    await sleep(300);
    return body;
  }
  throw new Error(`${path} kept answering 429 after four tries`);
}

function top(list, limit = 10) {
  return (Array.isArray(list) ? list : [])
    .map((item) => ({ name: String(item.name || '(none)'), visits: Number(item.count) || 0 }))
    .filter((item) => item.visits > 0)
    .sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name))
    .slice(0, limit);
}

// A section the API refused is left out rather than faked; the page simply does
// not show it for that period.
async function optional(promise) {
  try {
    return await promise;
  } catch (error) {
    console.log(`Skipping a section: ${error.message}`);
    return null;
  }
}

const start30 = hoursAgo(30 * 24);
const start7 = hoursAgo(7 * 24);
const startToday = (() => {
  const date = hourNow();
  date.setUTCHours(0);
  return date;
})();
const now = hourNow();

const total30 = await get('/stats/total', { start: iso(start30), end: iso(now) });
const days = (total30.stats || [])
  .map((entry) => ({
    date: String(entry.day || '').slice(0, 10),
    visits: Number(entry.daily) || 0
  }))
  .filter((entry) => entry.date)
  .sort((a, b) => a.date.localeCompare(b.date));

// GoatCounter counts visits, not pageviews: the first time a page is opened in a
// session counts, and loading it again does not.
async function windowFor(key, start) {
  const hits = await get('/stats/hits', { start: iso(start), end: iso(now), limit: 30 });
  const pages = (hits.hits || [])
    .map((hit) => ({
      path: String(hit.path || '/'),
      pathId: Number(hit.path_id) || 0,
      visits: Number(hit.count) || 0
    }))
    .filter((page) => page.visits > 0)
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 12);

  const referrers = [];
  for (const page of pages.slice(0, 2)) {
    if (!page.pathId) continue;
    const refs = await optional(
      get(`/stats/hits/${page.pathId}`, { start: iso(start), end: iso(now), limit: 5 })
    );
    (refs?.refs || []).forEach((ref) => {
      referrers.push({ name: String(ref.name || '(none)'), visits: Number(ref.count) || 0 });
    });
  }

  const browsers = await optional(get('/stats/browsers', { start: iso(start), end: iso(now), limit: 10 }));
  const systems = await optional(get('/stats/systems', { start: iso(start), end: iso(now), limit: 10 }));
  const locations = await optional(get('/stats/locations', { start: iso(start), end: iso(now), limit: 10 }));

  const since = day(start);
  const entry = {
    key,
    start: since,
    end: day(now),
    visits: days
      .filter((entryDay) => entryDay.date >= since)
      .reduce((sum, entryDay) => sum + entryDay.visits, 0),
    pages: pages.map((page) => ({ path: page.path, visits: page.visits })),
    referrers: top(referrers, 10)
  };
  if (browsers) entry.browsers = top(browsers.stats);
  if (systems) entry.systems = top(systems.stats);
  if (locations) entry.locations = top(locations.stats);
  return entry;
}

const windows = [
  await windowFor('today', startToday),
  await windowFor('7d', start7),
  await windowFor('30d', start30)
];

const traffic = {
  generatedAt: new Date().toISOString(),
  code,
  provider: 'goatcounter',
  days,
  windows
};

const existingRaw = await read('data/traffic.json');
let existing = null;
try {
  existing = existingRaw ? JSON.parse(existingRaw) : null;
} catch {
  existing = null;
}

const withoutStamp = (value) => JSON.stringify({ ...value, generatedAt: '' });
if (existing && withoutStamp(existing) === withoutStamp(traffic)) {
  console.log('No new traffic; nothing written.');
  process.exit(0);
}

await writeFile('data/traffic.json', `${JSON.stringify(traffic, null, 2)}\n`, 'utf8');
console.log(
  `Wrote traffic: ${days.length} days, ${windows.map((entry) => `${entry.key} ${entry.visits} visits`).join(', ')}.`
);
