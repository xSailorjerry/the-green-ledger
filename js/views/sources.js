import { esc, reveal, stagger, formatDate } from '../ui.js';
import { loadWireMeta, wireState } from '../live.js';
import { liveGeneratedAt } from '../data.js';
import { SITE, monetizationLive, newsletterLive, supportOpen } from '../config.js';
import { analyticsCode } from '../analytics.js';

let cleanups = [];

const FEEDS = [
  {
    name: 'Marijuana Moment',
    url: 'https://www.marijuanamoment.net/feed/',
    note: 'Primary feed for federal and state policy. Headlines and excerpts are attributed and linked in full.'
  },
  {
    name: 'NORML',
    url: 'https://norml.org/feed/',
    note: 'Primary feed for advocacy, state legislation and research summaries, attributed per item.'
  },
  {
    name: 'Bing News',
    url: 'https://www.bing.com/news/search?q=cannabis&format=RSS',
    note: 'Supplement with real article thumbnails and publisher links. Each item keeps its publisher name; Bing’s terms limit the feed to personal, non-commercial reading.'
  },
  {
    name: 'Google News',
    url: 'https://news.google.com/rss',
    note: 'Supplement for outlet breadth, used as a personal reader. Each item keeps its publisher name and links to the publisher; Google’s feed terms limit it to non-commercial reading.'
  },
  {
    name: 'FinCEN, DEA and Treasury releases',
    url: 'https://www.fincen.gov/news/news-releases',
    note: 'Referenced through coverage rather than fetched directly. Primary documents are linked where a story cites them.'
  }
];

const CORRECTIONS = [
  {
    date: '2026-12-12',
    note: 'Visits are now counted with GoatCounter, without cookies and honouring Do Not Track. #/traffic shows the last thirty days, filled once a day by the site’s own Action; the live dashboard is the account’s.'
  },
  {
    date: '2026-12-12',
    note: 'The members’ edition and every policy letter now have a page of their own at #/members, and the founding readers list is published on #/support as soon as a name is added to data/supporters.json.'
  },
  {
    date: '2026-12-12',
    note: 'Each dated entry on the deadline calendar exports its own .ics file, with the same UID as the full calendar, and month-level entries now export the first of the month instead of an invalid date.'
  },
  {
    date: '2026-12-12',
    note: 'Nothing money-related is loaded until it exists: a tier with no payment link says it is opening soon, and a contact line is only shown once an address is set.'
  },
  {
    date: '2026-12-11',
    note: 'Card images now come from the publisher where the feed exposes one; data/images.json carries a curated image for stories whose feed has none.'
  },
  {
    date: '2026-12-11',
    note: 'Added the live wire, bill tracker, deadline calendar, comparison and glossary. News data now refreshes from the feeds every 30 minutes.'
  },
  {
    date: '2026-12-10',
    note: 'First issue built from a snapshot of Marijuana Moment and NORML reporting.'
  }
];

function metaHtml(meta) {
  const generated = liveGeneratedAt();
  const generatedLine = generated
    ? `<p class="muted">The wire file in use was generated ${esc(formatDate(generated))}${wireState.source === 'live' ? ' and read from the repository' : `, from the ${esc(wireState.source)}`}.</p>`
    : '';
  if (!meta) {
    return `<p class="muted">The scheduled refresh has not reported yet. The site is running on its bundled snapshot${wireState.fetchedAt ? ', with a live file read at page load' : ''}.</p>${generatedLine}`;
  }
  return `<p class="muted">Last refresh ${esc(formatDate(meta.lastRun))} · ${esc(meta.total)} stories kept from ${esc(meta.fetched)} fetched · ${esc(meta.images ?? 0)} with a publisher image.</p>
  ${generatedLine}
  <div class="feed-list">
    ${meta.feeds
      .map(
        (feed) => `<div class="feed-row">
          <span class="dot" data-status="${feed.ok ? 'adult-use' : 'prohibited'}"></span>
          <span class="feed-name">${esc(feed.name)}</span>
          <span class="feed-count">${feed.ok ? `${feed.count} items` : esc(feed.error || 'failed')}</span>
        </div>`
      )
      .join('')}
  </div>`;
}

export function html() {
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Transparency</p>
    <h1 class="page-title" data-reveal>Sources &amp; corrections</h1>
    <p class="lede" data-reveal>Where every headline comes from, what each feed allows, and what changed in the data. Nothing here is scraped from behind a paywall.</p>
  </div>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Feeds</p><h2 class="section-title">What we read</h2></div></div>
    <div class="term-grid">
      ${FEEDS.map(
        (feed) => `<article class="term-card" data-reveal>
          <h3>${esc(feed.name)}</h3>
          <p>${esc(feed.note)}</p>
          <a class="term-link" href="${esc(feed.url)}" target="_blank" rel="noopener">Open the source
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></a>
        </article>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Health</p><h2 class="section-title">Last refresh</h2></div></div>
    <div id="wire-meta" data-reveal>${metaHtml(null)}</div>
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Changelog</p><h2 class="section-title">Corrections and updates</h2></div></div>
    <div class="changelog" data-reveal>
      ${CORRECTIONS.map(
        (entry) => `<div class="changelog-row">
          <time datetime="${esc(entry.date)}">${esc(formatDate(entry.date))}</time>
          <p>${esc(entry.note)}</p>
        </div>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Money</p><h2 class="section-title">What is switched on</h2></div></div>
    <p class="lede">${monetizationLive() ? 'Some of this is live. Every placement is labelled, and nothing is loaded before consent.' : 'None of it is live yet: no ad script, no tracking tag, no dead buttons. Each switch lives in js/config.js.'}</p>
    <div class="board">
      <article class="board-card"><h3>Memberships</h3><p>${supportOpen() ? 'Open, through the payment links.' : 'Being set up. Every story stays free either way.'}</p></article>
      <article class="board-card"><h3>Advertising</h3><p>${SITE.ads.enabled ? 'Labelled slots, loaded only after consent.' : 'Off. No ad script is loaded and no empty slot is reserved.'}</p></article>
      <article class="board-card"><h3>The daily email</h3><p>${newsletterLive() ? 'Sending through the email platform.' : 'Launching soon; the subscribe card says so.'}</p></article>
      <article class="board-card"><h3>Analytics</h3><p>${SITE.analytics.enabled ? `${analyticsCode() ? 'Counting visits with GoatCounter: no cookies, no personal data, Do Not Track honoured.' : 'Counting is being set up; nothing is loaded until a code exists.'} <a href="#/traffic">See the traffic</a>.` : 'Off. Nothing counts you.'}</p></article>
    </div>
  </section>

  <section class="section">
    <div class="source-card">
      <p><b>Corrections.</b> If a headline, date or status is wrong, the source link on the story is the fastest check. This reader republishes excerpts; it does not rewrite them.</p>
      <a class="btn btn--ghost" href="#/wire">Back to the wire</a>
      <a class="btn btn--ghost" href="#/traffic">Traffic</a>
    </div>
  </section>`;
}

export function mount() {
  cleanups = [];
  const slot = document.getElementById('wire-meta');
  if (slot) {
    loadWireMeta().then((meta) => {
      if (!slot.isConnected) return;
      slot.innerHTML = metaHtml(meta);
      reveal(slot);
    });
  }
  stagger(document);
  reveal(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
