// Writes the files a reader and a search engine fetch: the feed, the sitemap and
// robots.txt. No dependencies, and it never invents an address: links are relative
// until SITE.origin is set, and the sitemap needs the domain, so it waits for it.
import { readFile, writeFile } from 'node:fs/promises';

const FEED_ITEMS = 30;

const read = async (path, fallback = '') => readFile(path, 'utf8').catch(() => fallback);

async function readSite() {
  const text = await read('js/config.js');
  const find = (key) => {
    const match = text.match(new RegExp(`(?:^|\\s)${key}:\\s*'([^']*)'`));
    return match ? match[1] : '';
  };
  return {
    name: find('name') || 'The Green Ledger',
    tagline: find('tagline') || 'Cannabis law, hemp policy, and the science in between.',
    origin: (find('origin') || '').replace(/\/+$/, '')
  };
}

const escapeXml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const escapeUrl = (value = '') => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const slug = (value = '') =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

function excerpt(article = '') {
  const body = Array.isArray(article.body) ? article.body.find((paragraph) => paragraph && paragraph.length > 40) : '';
  const text = String(article.dek || body || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  return text.length > 300 ? `${text.slice(0, 290).replace(/\s+\S*$/, '')}…` : text;
}

function articleLink(site, article) {
  return `${site.origin}/#/article/${encodeURIComponent(article.id)}`;
}

function feedXml(site, news) {
  const articles = (news.articles || []).slice(0, FEED_ITEMS);
  const buildDate = news.generatedAt ? new Date(news.generatedAt) : new Date();
  const self = `${site.origin || '.'}/feed.xml`;

  const items = articles
    .map((article) => {
      const published = new Date(article.publishedAt);
      const attribution = `${article.author} · ${article.source}`;
      const description = excerpt(article);
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeUrl(articleLink(site, article))}</link>
      <guid isPermaLink="false">${escapeXml(article.id)}</guid>
      <pubDate>${published.toUTCString()}</pubDate>
      <category>${escapeXml(article.category)}</category>
      <description>${escapeXml(`${attribution}. ${description}`)}</description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(site.name)}</title>
    <link>${escapeUrl(site.origin || './')}</link>
    <description>${escapeXml(site.tagline)}</description>
    <language>en-us</language>
    <lastBuildDate>${buildDate.toUTCString()}</lastBuildDate>
    <atom:link href="${escapeUrl(self)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

function sitemapXml(site, news, states, bills, topics) {
  const articles = news.articles || [];
  const today = new Date().toISOString().slice(0, 10);
  const url = (path, lastmod, priority) => `  <url>
    <loc>${escapeUrl(`${site.origin}${path}`)}</loc>
    <lastmod>${escapeXml(lastmod || today)}</lastmod>
    <priority>${priority}</priority>
  </url>`;

  const pages = [
    url('/#/', news.generatedAt ? news.generatedAt.slice(0, 10) : today, '1.0'),
    ...['wire', 'laws', 'bills', 'states', 'calendar', 'science', 'compare', 'glossary', 'sources', 'support', 'members', 'advertise', 'about', 'privacy', 'terms'].map((name) => url(`/#/${name}`, today, '0.8'))
  ];

  const storyUrls = articles.map((article) =>
    url(`/#/article/${encodeURIComponent(article.id)}`, article.publishedAt ? article.publishedAt.slice(0, 10) : today, '0.7'));

  const stateUrls = (states.states || []).map((state) => url(`/#/states/${state.code}`, today, '0.6'));
  const billUrls = (bills.bills || []).map((bill) => url(`/#/bills/${encodeURIComponent(bill.id)}`, bill.lastActionDate || today, '0.6'));
  const topicUrls = (topics.topics || []).map((topic) => url(`/#/topic/${topic.slug}`, today, '0.5'));

  const publishers = [...new Set(articles.map((article) => slug(article.source)).filter(Boolean))]
    .map((name) => url(`/#/source/${name}`, today, '0.5'));

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages, ...storyUrls, ...stateUrls, ...billUrls, ...topicUrls, ...publishers].join('\n')}
</urlset>
`;
}

function robotsTxt(site, hasSitemap) {
  return `User-agent: *
Allow: /

${hasSitemap ? `Sitemap: ${site.origin}/sitemap.xml\n` : ''}`;
}

async function main() {
  const site = await readSite();
  const news = JSON.parse(await read('data/news.json', '{"articles": []}'));
  const states = JSON.parse(await read('data/states.json', '{"states": []}'));
  const bills = JSON.parse(await read('data/bills.json', '{"bills": []}'));
  const topics = JSON.parse(await read('data/topics.json', '{"topics": []}'));

  const articles = news.articles || [];
  if (articles.length < 5) {
    console.error(`Only ${articles.length} stories; keeping the existing feed and sitemap.`);
    process.exit(1);
  }

  await writeFile('feed.xml', feedXml(site, news), 'utf8');
  console.log(`Wrote feed.xml with ${Math.min(articles.length, FEED_ITEMS)} stories.`);

  if (site.origin) {
    await writeFile('sitemap.xml', sitemapXml(site, news, states, bills, topics), 'utf8');
    console.log(`Wrote sitemap.xml for ${site.origin}.`);
  } else {
    console.log('No SITE.origin yet: no sitemap is written, and the feed links stay relative.');
  }

  await writeFile('robots.txt', robotsTxt(site, Boolean(site.origin)), 'utf8');
  console.log('Wrote robots.txt.');
}

main().catch((error) => {
  console.error('Could not build the static files:', error);
  process.exitCode = 1;
});
