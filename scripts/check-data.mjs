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
  { path: 'data/bills.json', key: 'bills' },
  { path: 'data/calendar.json', key: 'events' },
  { path: 'data/glossary.json', key: 'terms' }
];

for (const file of referenceFiles) {
  let data;
  try {
    data = await read(file.path);
  } catch (error) {
    problems.push(`${file.path} is not valid JSON: ${error.message}`);
    continue;
  }
  for (const entry of data[file.key] || []) {
    const link = entry.article || entry.see;
    if (link && !ids.has(String(link))) {
      problems.push(`${file.path} points at missing story "${link}"`);
    }
  }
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

if (problems.length) {
  console.error('Data check failed:');
  problems.forEach((problem) => console.error(` - ${problem}`));
  process.exit(1);
}

console.log(`Data check passed: ${articles.length} stories, ${ids.size} unique ids, all references resolve.`);
