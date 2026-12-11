// Refreshes data/news.json from public feeds. Node 22+, no dependencies.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const FEEDS = [
  { id: 'mm', name: 'Marijuana Moment', url: 'https://www.marijuanamoment.net/feed/', direct: true },
  { id: 'norml', name: 'NORML', url: 'https://norml.org/feed/', direct: true },
  {
    id: 'bing-legalization',
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=cannabis%20legalization&format=RSS&count=30',
    direct: false
  },
  {
    id: 'bing-hemp',
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=hemp%20THC%20ban&format=RSS&count=30',
    direct: false
  },
  {
    id: 'bing-bills',
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=marijuana%20legalization%20bill&format=RSS&count=30',
    direct: false
  },
  {
    id: 'bing-policy',
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=marijuana%20policy&format=RSS&count=30',
    direct: false
  },
  {
    id: 'bing-regulation',
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=cannabis%20regulation&format=RSS&count=30',
    direct: false
  },
  {
    id: 'bing-laws',
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=cannabis%20laws&format=RSS&count=30',
    direct: false
  },
  {
    id: 'bing-medical',
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=medical%20marijuana&format=RSS&count=30',
    direct: false
  },
  {
    id: 'bing-thc',
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=THC%20drinks&format=RSS&count=30',
    direct: false
  },
  {
    id: 'gn-legalization',
    name: 'Google News',
    url: 'https://news.google.com/rss/search?q=cannabis%20legalization%20when:2d&hl=en-US&gl=US&ceid=US:en',
    direct: false
  },
  {
    id: 'gn-hemp',
    name: 'Google News',
    url: 'https://news.google.com/rss/search?q=hemp%20THC%20regulation%20when:2d&hl=en-US&gl=US&ceid=US:en',
    direct: false
  }
];

const STATE_NAMES = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO',
  Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA',
  Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY',
  Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN',
  Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH',
  'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND',
  Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI',
  'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT',
  Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY'
};

const STATE_ORDER = Object.keys(STATE_NAMES).sort((a, b) => b.length - a.length);

const CATEGORY_RULES = [
  ['Hemp & THC', /\b(hemp|delta-?8|delta-?9|intoxicating hemp|thc (?:drink|beverage|seltzer|gumm|product)|cbd)\b/i],
  ['Science', /\b(study|studies|research|meta-analysis|clinical|trial|cognition|survey|brain)\b/i],
  ['Federal', /\b(congress|senate|house|federal|dea|fincen|treasury|schedule (?:i|ii|iii)|reschedul|doj|justice department|white house|capitol)\b/i],
  ['States', /\b(governor|legislature|state senate|state house|legaliz|ballot|initiative|session|lawmakers)\b/i],
  ['Business', /\b(company|market|sales|revenue|billion|million|brand|earnings|investors?|licen[cs]e fees)\b/i]
];

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  rsquo: '\u2019', lsquo: '\u2018', ldquo: '\u201c', rdquo: '\u201d',
  mdash: '\u2014', ndash: '\u2013', hellip: '\u2026'
};

function decode(value) {
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z][a-z0-9]*);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match);
}

function stripHtml(value) {
  return decode(
    String(value)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function pick(block, tag) {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? decode(match[1]).trim() : '';
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function shortHash(value) {
  return createHash('sha1').update(String(value)).digest('hex').slice(0, 6);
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

function findStates(text) {
  const found = new Set();
  for (const name of STATE_ORDER) {
    if (new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text)) {
      found.add(STATE_NAMES[name]);
    }
  }
  if (/\bPa\.\s/.test(text) || /\bPa\.$/.test(text)) found.add('PA');
  if (/\bN\.C\.\b/.test(text)) found.add('NC');
  if (/\bWis\.\b/.test(text)) found.add('WI');
  if (/\bTex\.\b/.test(text)) found.add('TX');
  return [...found].slice(0, 4);
}

function findCategory(text) {
  for (const [category, rule] of CATEGORY_RULES) {
    if (rule.test(text)) return category;
  }
  return 'Federal';
}

const USER_AGENT = 'TheGreenLedger/1.0 (wire refresh; +https://github.com/xSailorjerry/the-green-ledger)';

function publisherLink(link) {
  try {
    const url = new URL(decode(link));
    if (/bing\.com$/i.test(url.hostname)) {
      const target = url.searchParams.get('url');
      if (target) return target;
    }
    return url.toString();
  } catch {
    return decode(link);
  }
}

function bingImage(block) {
  const raw = stripHtml(pick(block, 'News:Image'));
  if (!raw) return '';
  let url = decode(raw).replace(/^http:/i, 'https:');
  if (!/[?&]w=/.test(url)) url += `${url.includes('?') ? '&' : '?'}w=900&h=520&c=7`;
  return cleanImage(url);
}

function cleanImage(url) {
  let value = decode(String(url || '')).trim().replace(/^['"]|['"]$/g, '');
  if (value.startsWith('//')) value = `https:${value}`;
  if (!/^https?:\/\//i.test(value)) return '';
  if (/\.svg(?:$|\?)/i.test(value)) return '';
  if (/(pixel|feedburner|doubleclick|gravatar|spacer|sprite|emoji|1x1)/i.test(value)) return '';
  if (/(mm_bill_tracker|placeholder|noimage|no-image|default-image|blank\.(?:jpg|png)|logo|favicon)/i.test(value)) return '';
  return value;
}

function findImage(html, block = '') {
  const candidates = [];

  for (const tag of ['media:content', 'media:thumbnail']) {
    const re = new RegExp(`<${tag}[^>]*url=["']([^"']+)["']`, 'gi');
    for (const match of block.matchAll(re)) candidates.push(match[1]);
  }

  const enclosure = block.match(/<enclosure[^>]*url=["']([^"']+)["'][^>]*>/i);
  if (enclosure) candidates.push(enclosure[1]);

  for (const match of String(html).matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) candidates.push(match[1]);

  const cleaned = candidates.map(cleanImage).filter(Boolean);
  return cleaned.find((url) => /wp-content\/uploads|\/images?\/|photo|media/i.test(url)) || cleaned[0] || '';
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml' },
    redirect: 'follow',
    signal: AbortSignal.timeout(9000)
  });
  if (!res.ok) return '';
  return res.text();
}

function guessTarget(html, title) {
  const urls = [...String(html).matchAll(/https?:\/\/[^"'\\\s<>]+/g)]
    .map((entry) => decode(entry[0]))
    .filter(
      (url) =>
        !/google|gstatic|googleusercontent|schema\.org|w3\.org|facebook\.com|twitter\.com|t\.co/i.test(url) &&
        !/\.(?:css|js|png|jpe?g|webp|svg|gif|ico|woff2?)(?:\?|$)/i.test(url)
    );

  const words = normalize(title).split(' ').filter((word) => word.length > 4);
  let best = '';
  let bestScore = 0;

  for (const url of urls) {
    const hay = url.toLowerCase();
    let score = 0;
    words.forEach((word) => {
      if (hay.includes(word)) score += 2;
    });
    if (/\/20\d\d\//.test(url)) score += 2;
    if (/\/[a-z0-9-]{12,}\/?$/i.test(url)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = url;
    }
  }

  return bestScore >= 2 ? best : '';
}

async function resolveImage(link, title = '') {
  if (!/^https?:\/\//i.test(String(link || ''))) return '';

  let html = await fetchHtml(link);
  if (!html) return '';

  let target = link;
  if (/news\.google\.com/i.test(link)) {
    const match =
      html.match(/data-n-au="([^"]+)"/i) ||
      html.match(/<a[^>]+href="(https?:\/\/(?!news\.google)[^"]+)"/i);
    target = match ? decode(match[1]) : guessTarget(html, title);
    if (!/^https?:\/\//i.test(target)) return '';
    html = await fetchHtml(target);
    if (!html) return '';
  }

  const tag = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|og:image:url|twitter:image)["'][^>]*>/i);
  if (!tag) return '';
  const content = tag[0].match(/content=["']([^"']+)["']/i);
  return content ? cleanImage(content[1]) : '';
}

async function resolveImages(articles) {
  const queue = articles
    .filter((article) => !article.image && !/news\.google\.com/i.test(article.sourceUrl || ''))
    .slice(0, 24);
  let found = 0;

  const worker = async () => {
    while (queue.length) {
      const article = queue.shift();
      try {
        const image = await resolveImage(article.sourceUrl, article.title);
        if (image) {
          article.image = image;
          article.imageCredit = article.source;
          found += 1;
        }
      } catch {
        /* keep the generated artwork for this one */
      }
    }
  };

  await Promise.all([worker(), worker(), worker()]);
  return found;
}

function headlineTokens(title) {
  const stop = new Set([
    'the', 'and', 'for', 'from', 'with', 'that', 'this', 'into', 'over', 'after', 'about', 'their', 'they',
    'will', 'says', 'said', 'more', 'than', 'what', 'when', 'amid', 'could', 'would', 'new', 'news'
  ]);
  return new Set(
    normalize(title)
      .split(' ')
      .filter((word) => word.length > 3 && !stop.has(word))
  );
}

function applyBingMatches(articles, index) {
  let applied = 0;
  for (const article of articles) {
    if (article.image) continue;
    const tokens = headlineTokens(article.title);
    if (tokens.size < 3) continue;

    let best = null;
    let bestScore = 0;
    for (const entry of index) {
      let shared = 0;
      entry.tokens.forEach((token) => {
        if (tokens.has(token)) shared += 1;
      });
      if (!shared) continue;
      const score = shared / Math.min(tokens.size, entry.tokens.size);
      if (score > bestScore) {
        bestScore = score;
        best = entry;
      }
    }

    if (best && bestScore >= 0.5) {
      article.image = best.image;
      article.imageCredit = best.source || article.source;
      if (/news\.google\.com/i.test(article.sourceUrl || '') && best.link) article.sourceUrl = best.link;
      applied += 1;
    }
  }
  return applied;
}

function applyImageMap(articles, imageMap) {
  let applied = 0;
  for (const article of articles) {
    if (article.image) continue;
    const title = normalize(article.title);
    const hit = imageMap.find((entry) => title.includes(entry.norm));
    if (hit) {
      article.image = hit.image;
      article.imageCredit = hit.credit || article.source;
      applied += 1;
    }
  }
  return applied;
}

function paragraphsFrom(html) {
  const raw = String(html);
  const pieces = raw
    .split(/<\/p>|<br\s*\/?>/i)
    .map(stripHtml)
    .filter((text) => text.length > 45);
  const list = pieces.length ? pieces : [stripHtml(raw)].filter((text) => text.length > 45);
  return list.slice(0, 6).map((text) => (text.length > 560 ? `${text.slice(0, 540).replace(/\s+\S*$/, '')}\u2026` : text));
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      'user-agent': 'TheGreenLedger/1.0 (wire refresh; +https://github.com/xSailorjerry/the-green-ledger)',
      accept: 'application/rss+xml, application/xml, text/xml, */*'
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanDek(title, raw, publisher) {
  let text = stripHtml(raw);
  if (!text) return '';

  const norm = normalize;
  const titleNorm = norm(title);
  const lowText = text.toLowerCase();
  const lowTitle = title.toLowerCase();

  if (titleNorm && norm(text).startsWith(titleNorm)) {
    const index = lowText.indexOf(lowTitle.slice(0, Math.min(28, lowTitle.length)));
    if (index >= 0 && index < 8) text = text.slice(index + lowTitle.length).trim();
  }

  if (publisher && text.toLowerCase().endsWith(publisher.toLowerCase())) {
    text = text.slice(0, -publisher.length).trim();
  }

  text = text.replace(/^[\s\-–—:·]+/, '').replace(/\s+/g, ' ').trim();
  if (!text || (titleNorm && norm(text) === titleNorm)) return '';
  if (norm(text).length < 24) return '';

  return text.length > 240 ? `${text.slice(0, 230).replace(/\s+\S*$/, '')}\u2026` : text;
}

function parseFeed(xml, feed) {
  const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  const articles = [];

  for (const block of items) {
    const rawTitle = stripHtml(pick(block, 'title'));
    if (!rawTitle) continue;

    const bingSource = stripHtml(pick(block, 'News:Source'));
    const isBing = Boolean(bingSource) || /bing\.com\/news\/apiclick/i.test(block);
    const publisher = (isBing ? bingSource.replace(/\s+on\s+MSN$/i, '') : stripHtml(pick(block, 'source'))) || feed.name;
    const title = feed.direct
      ? rawTitle
      : rawTitle.replace(new RegExp(`\\s+[-\\u2013|]\\s+${publisher.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), '').trim();

    const rawLink = decode(pick(block, 'link')) || decode(pick(block, 'guid'));
    if (!rawLink) continue;
    const link = isBing ? publisherLink(rawLink) : rawLink;

    const description = pick(block, 'description');
    const content = pick(block, 'content:encoded');
    const text = stripHtml(`${title} ${description} ${content}`);
    let body = paragraphsFrom(content || description);
    if (body.length === 1 && normalize(body[0]).startsWith(normalize(title))) body = [];
    const dateRaw = pick(block, 'pubDate') || pick(block, 'dc:date');
    const date = new Date(dateRaw);
    const publishedAt = Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
    const sourceName = feed.direct ? feed.name : publisher || feed.name;
    const fallbackBody = stripHtml(description);
    const bodyOut = body.length
      ? body
      : normalize(fallbackBody).startsWith(normalize(title))
        ? []
        : [fallbackBody].filter(Boolean);

    articles.push({
      id: `${slugify(title)}-${shortHash(link)}`,
      title,
      dek: cleanDek(title, description, publisher),
      author: stripHtml(pick(block, 'dc:creator')) || sourceName,
      source: sourceName,
      sourceUrl: link,
      publishedAt,
      category: findCategory(text),
      states: findStates(`${title} ${stripHtml(description)}`),
      tags: [...new Set((block.match(/<category>[\s\S]*?<\/category>/gi) || []).map((tag) => stripHtml(tag)).filter(Boolean))].slice(0, 6),
      image: (isBing ? bingImage(block) : '') || findImage(`${content} ${description}`, block),
      body: bodyOut,
      quote: ''
    });
  }

  return articles;
}

// The trackers name stories by id. Those stories stay in the issue whatever the
// date order says, or the reference data would point at a story that is gone.
async function pinnedStoryIds() {
  const files = [
    ['data/bills.json', 'bills'],
    ['data/calendar.json', 'events'],
    ['data/glossary.json', 'terms']
  ];
  const ids = new Set();
  for (const [file, key] of files) {
    const raw = await readFile(file, 'utf8').catch(() => '');
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      (parsed[key] || []).forEach((entry) => {
        if (entry.article) ids.add(String(entry.article));
        if (entry.see) ids.add(String(entry.see));
      });
    } catch {
      /* a missing or broken reference file must not stop the refresh */
    }
  }
  return ids;
}

async function main() {
  const imagesRaw = await readFile('data/images.json', 'utf8').catch(() => '');
  let imageMap = [];
  try {
    imageMap = (JSON.parse(imagesRaw).images || []).map((entry) => ({ ...entry, norm: normalize(entry.match) }));
  } catch {
    imageMap = [];
  }

  const existingRaw = await readFile('data/news.json', 'utf8').catch(() => '');
  let existing = { articles: [] };
  try {
    existing = JSON.parse(existingRaw);
  } catch {
    existing = { articles: [] };
  }

  const existingMetaRaw = await readFile('data/wire-meta.json', 'utf8').catch(() => '');
  let existingMeta = {};
  try {
    existingMeta = JSON.parse(existingMetaRaw) || {};
  } catch {
    existingMeta = {};
  }

  const feeds = [];
  const fetched = [];

  for (const feed of FEEDS) {
    try {
      const xml = await fetchText(feed.url);
      const parsed = parseFeed(xml, feed);
      feeds.push({ name: feed.name, url: feed.url, ok: true, count: parsed.length });
      fetched.push(...parsed);
    } catch (error) {
      feeds.push({ name: feed.name, url: feed.url, ok: false, count: 0, error: String(error.message || error) });
    }
  }

  const byKey = new Map();
  for (const article of fetched) {
    if (!article.title || !article.body.length) continue;
    const key = titleKey(article.title);
    const previous = byKey.get(key);
    if (!previous || (article.body.join(' ').length > previous.body.join(' ').length)) {
      byKey.set(key, article);
    }
  }

  const existingByKey = new Map();
  for (const article of existing.articles || []) {
    existingByKey.set(titleKey(article.title), article);
  }

  const merged = [];
  for (const [key, article] of byKey) {
    const previous = existingByKey.get(key);
    const previousBody = previous ? previous.body.join(' ') : '';
    const keepPreviousBody = previousBody.length > article.body.join(' ').length * 1.4;
    const chosen = keepPreviousBody ? previous : article;
    let body = chosen.body || [];
    if (body.length === 1 && normalize(body[0]).startsWith(normalize(chosen.title))) body = [];
    merged.push({
      ...chosen,
      id: previous?.id || chosen.id,
      category: previous?.category || article.category,
      dek: article.dek || previous?.dek || '',
      body,
      image: article.image || previous?.image || '',
      imageCredit: article.image ? article.imageCredit || article.source : previous?.imageCredit || '',
      imageTried: undefined
    });
  }

  for (const [key, article] of existingByKey) {
    if (!byKey.has(key)) merged.push(article);
  }

  merged.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  // Borrow the photograph a Bing item has for the same story when the headline matches.
  const bingIndex = fetched
    .filter((article) => article.image)
    .map((article) => ({
      tokens: headlineTokens(article.title),
      image: article.image,
      link: article.sourceUrl,
      source: article.source
    }));
  const borrowedImages = applyBingMatches(merged, bingIndex);

  // Keep the issue fresh, but reserve a third of it for stories that carry a photograph.
  const newest = merged.slice(0, 50);
  const withImages = merged.filter((article) => article.image && !newest.includes(article)).slice(0, 30);
  const chosen = [...newest, ...withImages].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  // Anything the trackers point at is kept on top of the eighty, even when older.
  const pinned = await pinnedStoryIds();
  const chosenIds = new Set(chosen.map((article) => String(article.id)));
  const referenced = merged.filter((article) => pinned.has(String(article.id)) && !chosenIds.has(String(article.id)));
  const keep = new Set(chosen.slice(0, 80).map((article) => String(article.id)));
  referenced.forEach((article) => keep.add(String(article.id)));
  const articles = [...chosen, ...referenced]
    .filter((article) => keep.has(String(article.id)))
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  const mappedImages = applyImageMap(articles, imageMap);
  const resolvedImages = await resolveImages(articles);

  const names = [...new Set(articles.map((article) => article.source))];
  const now = new Date().toISOString();
  const contentChanged = JSON.stringify(articles) !== JSON.stringify(existing.articles || []);
  const feedsChanged = JSON.stringify(feeds) !== JSON.stringify(existingMeta.feeds || []);
  const meta = {
    lastRun: contentChanged || feedsChanged ? now : existingMeta.lastRun || now,
    generatedAt: contentChanged ? now : existing.generatedAt || now,
    total: articles.length,
    fetched: fetched.length,
    images: articles.filter((article) => article.image).length,
    borrowed: borrowedImages,
    resolved: mappedImages + resolvedImages,
    feeds
  };

  await mkdir('data', { recursive: true });
  if (contentChanged || feedsChanged) {
    await writeFile('data/wire-meta.json', `${JSON.stringify(meta, null, 2)}\n`, 'utf8');
  }

  if (fetched.length < 5) {
    console.error(`Only ${fetched.length} stories parsed; keeping the existing snapshot.`);
    return;
  }

  if (!contentChanged) {
    console.log(`No new stories (${articles.length} in the issue); nothing written.`);
    return;
  }

  await writeFile(
    'data/news.json',
    `${JSON.stringify({ generatedAt: now, sources: names, articles }, null, 2)}\n`,
    'utf8'
  );
  console.log(`Wrote ${articles.length} stories (${fetched.length} fetched) from ${feeds.filter((feed) => feed.ok).length}/${feeds.length} feeds.`);
}

main().catch((error) => {
  console.error('Wire refresh failed:', error);
  process.exitCode = 1;
});
