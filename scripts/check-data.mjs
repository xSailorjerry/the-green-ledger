// Fails the refresh when the data no longer hangs together: every story a tracker
// or the science desk points at must exist, and every story needs a title and a link.
import { readFile } from 'node:fs/promises';

const read = async (path) => {
  const raw = await readFile(path, 'utf8');
  return JSON.parse(raw);
};

const problems = [];

let news;
try {
  news = await read('data/news.json');
} catch (error) {
  console.error(`data/news.json is not valid JSON: ${error.message}`);
  process.exit(1);
}

const articles = news.articles || [];
const ids = new Set(articles.map((article) => String(article.id)));

if (articles.length < 5) problems.push(`only ${articles.length} stories in the issue`);
if (ids.size !== articles.length) problems.push('duplicate story ids');

for (const article of articles) {
  if (!article.title) problems.push(`story ${article.id} has no title`);
  if (!article.sourceUrl) problems.push(`story ${article.id} has no source link`);
  if (!article.publishedAt || Number.isNaN(new Date(article.publishedAt).getTime())) {
    problems.push(`story ${article.id} has an unreadable date`);
  }
}

const referenceFiles = [
  { path: 'data/bills.json', key: 'bills', id: 'id' },
  { path: 'data/calendar.json', key: 'events', id: 'id' },
  { path: 'data/glossary.json', key: 'terms', id: 'term' },
  { path: 'data/changes.json', key: 'changes', id: 'id' }
];

const billIds = new Set();
const stateCodes = new Set();

try {
  const bills = await read('data/bills.json');
  (bills.bills || []).forEach((bill) => billIds.add(String(bill.id)));
} catch {
  problems.push('data/bills.json is not valid JSON');
}

try {
  const states = await read('data/states.json');
  (states.states || []).forEach((state) => stateCodes.add(String(state.code)));
} catch {
  problems.push('data/states.json is not valid JSON');
}

for (const file of referenceFiles) {
  let data;
  try {
    data = await read(file.path);
  } catch (error) {
    problems.push(`${file.path} is not valid JSON: ${error.message}`);
    continue;
  }
  const entries = data[file.key] || [];
  const entryIds = entries.map((entry) => String(entry[file.id] || ''));
  if (entryIds.some((id) => !id)) problems.push(`${file.path} has an entry without an id`);
  else if (new Set(entryIds).size !== entries.length) problems.push(`${file.path} has duplicate ids`);
  for (const entry of entries) {
    const link = entry.article || entry.see;
    if (link && !ids.has(String(link))) {
      problems.push(`${file.path} points at missing story "${link}"`);
    }
    if (file.key === 'changes') {
      if (!entry.date || Number.isNaN(new Date(entry.date).getTime())) {
        problems.push(`${file.path} entry ${entry.id} has no readable date`);
      }
      if (entry.kind === 'bill' && !billIds.has(String(entry.entity))) {
        problems.push(`${file.path} points at missing bill "${entry.entity}"`);
      }
      if (entry.kind === 'state' && !stateCodes.has(String(entry.entity))) {
        problems.push(`${file.path} points at missing state "${entry.entity}"`);
      }
    }
  }
}

try {
  const topics = await read('data/topics.json');
  const slugs = new Set();
  for (const topic of topics.topics || []) {
    if (!topic.slug || !/^[a-z0-9-]+$/.test(topic.slug)) {
      problems.push(`data/topics.json has an unusable slug "${topic.slug}"`);
    }
    if (slugs.has(topic.slug)) problems.push(`data/topics.json repeats the slug "${topic.slug}"`);
    slugs.add(topic.slug);
  }
} catch (error) {
  problems.push(`data/topics.json is not valid JSON: ${error.message}`);
}

try {
  const meta = await read('data/wire-meta.json');
  if (!Array.isArray(meta.feeds) || meta.feeds.length === 0) {
    problems.push('data/wire-meta.json lists no feeds');
  }
  if (!meta.total) problems.push('data/wire-meta.json has no total');
} catch (error) {
  problems.push(`data/wire-meta.json is not valid JSON: ${error.message}`);
}

// The traffic file only exists once GoatCounter is set up, so it is checked when
// it is there and never demanded.
const trafficRaw = await readFile('data/traffic.json', 'utf8').catch(() => '');
if (trafficRaw) {
  try {
    const traffic = JSON.parse(trafficRaw);
    if (!traffic.generatedAt || Number.isNaN(new Date(traffic.generatedAt).getTime())) {
      problems.push('data/traffic.json has no readable generatedAt');
    }
    const windows = traffic.windows || [];
    if (!windows.length) problems.push('data/traffic.json has no windows');
    const windowKeys = windows.map((entry) => String(entry.key));
    if (new Set(windowKeys).size !== windowKeys.length) {
      problems.push('data/traffic.json repeats a window');
    }
    for (const entry of windows) {
      if (typeof entry.visits !== 'number') {
        problems.push(`data/traffic.json window ${entry.key} has no visit count`);
      }
      for (const page of entry.pages || []) {
        if (!page.path || typeof page.visits !== 'number') {
          problems.push(`data/traffic.json window ${entry.key} has an unreadable page`);
        }
      }
    }
    for (const entry of traffic.days || []) {
      if (!entry.date || typeof entry.visits !== 'number') {
        problems.push('data/traffic.json has an unreadable day');
      }
    }
  } catch (error) {
    problems.push(`data/traffic.json is not valid JSON: ${error.message}`);
  }
}

if (problems.length) {
  console.error('Data check failed:');
  problems.forEach((problem) => console.error(` - ${problem}`));
  process.exit(1);
}

console.log(`Data check passed: ${articles.length} stories, ${ids.size} unique ids, all references resolve.`);
