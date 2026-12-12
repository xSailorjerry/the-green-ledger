import {
  categoryCounts,
  CATEGORY_ORDER,
  clusters,
  getEvents,
  getChanges,
  storiesSince
} from '../data.js';
import {
  cardHtml,
  leadHtml,
  rowHtml,
  railCardHtml,
  esc,
  reveal,
  stagger,
  animateArt,
  countUps,
  wireImages,
  flipGrid,
  isSaved,
  getSaved,
  onSavedChange,
  reducedMotion,
  parallaxOnScroll,
  formatDate,
  relativeTime,
  articleHref,
  slugFor
} from '../ui.js';
import { wireLabel, wireState } from '../live.js';
import { lastVisit } from '../visits.js';
import { adSlot, newsletterHtml, sponsorHtml } from '../ads.js';
import { triggerHtml, fillDrawer, setBadge } from '../drawer.js';

const state = { filter: 'all', sort: 'newest', shown: 18 };
const FEED_BATCH = 18;
let cleanups = [];

function statBand(data) {
  const counts = data.counts;
  const items = [
    { value: counts['adult-use'], label: 'Adult-use jurisdictions' },
    { value: counts.medical, label: 'Medical-only states' },
    { value: data.articles.length, label: 'Stories this issue' },
    { value: data.states.length, label: 'Jurisdictions tracked' }
  ];
  return `<div class="stat-band">${items
    .map(
      (item) => `<div class="stat" data-reveal>
        <span class="stat-value" data-count="${item.value}" data-count-from="0">0</span>
        <span class="stat-label">${esc(item.label)}</span>
      </div>`
    )
    .join('')}</div>`;
}

function ticker(data) {
  const items = [];
  ['adult-use', 'medical', 'cbd'].forEach((status) => {
    data.states
      .filter((s) => s.status === status)
      .forEach((s) => items.push(`<span class="ticker-item"><i></i><b>${esc(s.name)}</b> ${esc(s.note)}</span>`));
  });
  const line = items.slice(0, 16).join('');
  return `<section class="ticker" aria-label="State of play">
    <div class="ticker-track">${line}${line}</div>
  </section>`;
}

function chips(data) {
  const counts = categoryCounts();
  const saved = getSaved().length;
  const list = [
    { value: 'all', label: 'All', count: data.articles.length },
    ...CATEGORY_ORDER.map((cat) => ({ value: cat, label: cat, count: counts.get(cat) || 0 })),
    { value: 'saved', label: 'Saved', count: saved }
  ];
  return list
    .map(
      (chip) => `<button class="chip${chip.value === state.filter ? ' is-active' : ''}" type="button" data-filter="${esc(chip.value)}">
        ${esc(chip.label)} <span data-chip-count="${esc(chip.value)}">${chip.count}</span>
      </button>`
    )
    .join('');
}

function activeCount() {
  return (state.filter !== 'all' ? 1 : 0) + (state.sort !== 'newest' ? 1 : 0);
}

function drawerHtml(data) {
  return `<div class="drawer-group">
    <p class="drawer-label">Section</p>
    <div class="filters filters--drawer" role="group" aria-label="Filter stories by section">${chips(data)}</div>
  </div>
  <div class="drawer-group">
    <label class="sort drawer-sort" for="feed-sort">
      <span>Sort</span>
      <select id="feed-sort"><option value="newest">Newest first</option><option value="source">By source</option></select>
    </label>
  </div>`;
}

function emptyHtml() {
  if (state.filter === 'saved') {
    return `<div class="empty-state"><h3>Your shelf is empty</h3>
      <p>Tap the bookmark on any story to keep it here for later.</p>
      <button class="btn btn--ghost" type="button" data-filter="all">Browse the latest</button></div>`;
  }
  return `<div class="empty-state"><h3>Nothing in this view yet</h3>
    <p>No stories carry this category in the current issue.</p>
    <button class="btn btn--ghost" type="button" data-filter="all">Show all stories</button></div>`;
}

function filteredArticles(data) {
  let list = data.articles.slice();
  if (state.filter === 'saved') list = list.filter((a) => isSaved(a.id));
  else if (state.filter !== 'all') list = list.filter((a) => a.category === state.filter);
  if (state.sort === 'source') {
    list.sort((a, b) => a.source.localeCompare(b.source) || new Date(b.publishedAt) - new Date(a.publishedAt));
  }
  return list;
}

function gridHtml(data) {
  const list = filteredArticles(data);
  if (!list.length) return emptyHtml();
  const shown = list.slice(0, state.shown);
  const rest = list.length - shown.length;
  const cards = shown.slice(0, 3).map((article) => cardHtml(article)).join('');
  const inlineAd = shown.length > 3 ? adSlot('feed-inline') : '';
  const rows = shown.slice(3).map((article) => rowHtml(article)).join('');
  const tail =
    rest > 0
      ? `<div class="feed-sentinel" id="feed-sentinel"><button class="btn btn--ghost" type="button" data-more-feed>
          Load ${Math.min(FEED_BATCH, rest)} more stories
        </button></div>`
      : `<div class="feed-more"><a class="btn btn--ghost" href="#/wire">All ${list.length} stories on the wire
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a></div>`;
  return cards + inlineAd + rows + tail;
}

let lastFilterHash = '';

function applyRequestedFilter() {
  if (location.hash === lastFilterHash) return;
  lastFilterHash = location.hash;
  const requested = new URLSearchParams(location.hash.split('?')[1] || '').get('filter');
  if (requested && (requested === 'saved' || CATEGORY_ORDER.includes(requested))) {
    state.filter = requested;
  }
}

function breakingHtml(data) {
  const newest = data.articles[0];
  if (!newest) return '';
  const age = Date.now() - new Date(newest.publishedAt).getTime();
  if (!(age >= 0 && age < 3 * 3600000)) return '';
  return `<a class="breaking" href="${articleHref(newest.id)}">
    <span class="live-dot is-live" aria-hidden="true"></span>
    <span class="breaking-label">Breaking</span>
    <span class="breaking-title">${esc(newest.title)}</span>
    <span class="breaking-age">${esc(relativeTime(newest.publishedAt))}</span>
  </a>`;
}

function leadArticle(data) {
  return (
    data.articles.find((article) => (article.dek && article.dek.length > 40) || article.body.length >= 2) ||
    data.articles[0]
  );
}

function briefItems(data) {
  const lead = leadArticle(data);
  const picked = [];
  for (const cat of CATEGORY_ORDER) {
    if (picked.length >= 5) break;
    const item = data.articles.find((article) => article.category === cat && article.id !== lead?.id);
    if (item) picked.push(item);
  }
  for (const item of data.articles) {
    if (picked.length >= 5) break;
    if (item.id !== lead?.id && !picked.includes(item)) picked.push(item);
  }
  return picked.slice(0, 5);
}

function mostRead(data) {
  const groups = clusters(4);
  const covered = new Map();
  groups.forEach((group) => group.forEach((article) => covered.set(article.id, group.length)));
  const now = Date.now();
  return data.articles
    .slice(0, 30)
    .map((article) => {
      const age = Math.max(0, (now - new Date(article.publishedAt).getTime()) / 86400000);
      const score = (covered.get(article.id) || 1) * 2 + Math.max(0, 4 - age);
      return { article, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((entry) => entry.article);
}

function upcomingDeadlines(data, limit = 3) {
  const now = data.generatedAt ? new Date(data.generatedAt) : new Date();
  return getEvents()
    .filter((event) => event.date)
    .slice()
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .filter((event) => new Date(`${event.date}T00:00:00Z`) >= new Date(new Date(now).toISOString().slice(0, 10)))
    .slice(0, limit);
}

function countdownLabel(event, data) {
  if (!event.date) return 'Ongoing';
  const now = data.generatedAt ? new Date(data.generatedAt) : new Date();
  const target = event.precision === 'month'
    ? new Date(`${event.date.slice(0, 7)}-01T00:00:00Z`)
    : new Date(`${event.date}T00:00:00Z`);
  const days = Math.ceil((target - now) / 86400000);
  if (days < 0) return 'Passed';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

// A month-level entry has no day, so it prints the month rather than a guessed first.
function deadlineWhen(event) {
  if (event.precision === 'month') {
    const month = new Date(`${event.date.slice(0, 7)}-01T00:00:00Z`);
    return month.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  return formatDate(`${event.date}T00:00:00Z`);
}

function railPair(data) {
  const read = mostRead(data);
  const deadlines = upcomingDeadlines(data);
  const railAd = adSlot('rail-desktop');
  return `<section class="rail-pair${railAd ? ' rail-pair--with-ad' : ''}">
    <div class="rail-block" data-reveal>
      <div class="rule-head">
        <p class="eyebrow">Most read</p>
        <h2>Most read in this issue</h2>
        <p class="rule-note">Ranked by recency and how many outlets carried the story.</p>
      </div>
      <ol class="most-read">
        ${read
          .map(
            (article, index) => `<li>
              <span class="most-num">${index + 1}</span>
              <a href="${articleHref(article.id)}">${esc(article.title)}</a>
            </li>`
          )
          .join('')}
      </ol>
    </div>
    <div class="rail-block" data-reveal>
      <div class="rule-head">
        <p class="eyebrow">On the calendar</p>
        <h2>Deadlines ahead</h2>
        <a class="rule-note" href="#/calendar">All deadlines</a>
      </div>
      ${
        deadlines.length
          ? `<ul class="deadline-rail">
            ${deadlines
              .map(
                (event) => `<li>
                  <span class="deadline-count" data-tone="soon">${esc(countdownLabel(event, data))}</span>
                  <div>
                    <a href="${event.article ? articleHref(event.article) : '#/calendar'}">${esc(event.title)}</a>
                    <span>${esc(deadlineWhen(event))} · ${esc(event.who)}</span>
                  </div>
                </li>`
              )
              .join('')}
          </ul>`
          : '<p class="rule-note">No dated deadlines in this issue.</p>'
      }
    </div>
    ${railAd ? `<div class="rail-block ad-rail" data-reveal>${railAd}</div>` : ''}
  </section>`;
}

function sectionRails(data) {
  return CATEGORY_ORDER.map((category) => {
    const list = data.articles.filter((article) => article.category === category).slice(0, 4);
    if (list.length < 2) return '';
    return `<section class="section" id="section-${esc(slugFor(category))}" aria-label="${esc(category)}">
      <div class="section-head">
        <div>
          <p class="eyebrow">Section</p>
          <h2 class="section-title">${esc(category)}</h2>
        </div>
        <a class="btn btn--quiet" href="#/?filter=${encodeURIComponent(category)}">More in ${esc(category)}</a>
      </div>
      <div class="rail-scroller">
        ${list.map((article) => railCardHtml(article)).join('')}
      </div>
    </section>`;
  }).join('');
}

function numberItem(data) {
  for (const article of data.articles.slice(0, 8)) {
    const match = article.body.join(' ').match(/\b(\d{1,3}(?:\.\d+)?)\s?(billion|million|milligrams?|mg|kilograms?|kg|percent|%)\b/i);
    if (match) {
      let unit = match[2].toLowerCase();
      if (unit === 'percent') unit = '%';
      return { value: unit === '%' ? `${match[1]}%` : `${match[1]} ${unit}`, article };
    }
  }
  return { value: String(data.counts['adult-use'] || 0), label: 'adult-use jurisdictions, tracked in this issue', article: null };
}

function quoteItem(data) {
  const list = data.articles.filter((article) => article.quote);
  if (!list.length) return null;
  const index = Math.floor(Date.now() / 86400000) % list.length;
  return list[index];
}

function digest(data) {
  const items = briefItems(data);
  const number = numberItem(data);
  const quote = quoteItem(data);
  return `<section class="digest" aria-label="The Brief">
    <div class="brief" data-reveal>
      <p class="eyebrow">The Brief</p>
      <ol class="brief-list">
        ${items
          .map(
            (article, index) => `<li>
              <a href="${articleHref(article.id)}">
                <span class="brief-num">${String(index + 1).padStart(2, '0')}</span>
                <span class="brief-text">${esc(article.title)}</span>
                <span class="brief-source">${esc(article.source)}</span>
              </a>
            </li>`
          )
          .join('')}
      </ol>
    </div>
    <div class="digest-side">
      <div class="day-card" data-reveal>
        <p class="eyebrow">Number of the day</p>
        <p class="day-value">${esc(number.value)}</p>
        <p class="day-label">${
          number.article
            ? `${esc(number.article.source)} &middot; <a href="${articleHref(number.article.id)}">read the story</a>`
            : esc(number.label)
        }</p>
      </div>
      ${
        quote
          ? `<div class="day-card day-card--quote" data-reveal>
            <p class="eyebrow">Quote of the day</p>
            <blockquote>${esc(quote.quote)}</blockquote>
            <p class="day-label">${esc(quote.source)} &middot; <a href="${articleHref(quote.id)}">read the story</a></p>
          </div>`
          : ''
      }
    </div>
  </section>`;
}

function clusterSection() {
  const groups = clusters(2);
  if (!groups.length) return '';
  return `<section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">One event, several outlets</p>
        <h2 class="section-title">Same story, more angles</h2>
      </div>
      <a class="btn btn--quiet" href="#/wire">The wire</a>
    </div>
    <div class="cluster-grid">
      ${groups
        .map(
          (group) => `<article class="cluster" data-reveal>
            <h3>${esc(group[0].title)}</h3>
            <ul>
              ${group
                .slice(0, 4)
                .map(
                  (item) => `<li><a href="${articleHref(item.id)}">${esc(item.source)}</a><span>${esc(relativeTime(item.publishedAt))}</span></li>`
                )
                .join('')}
            </ul>
          </article>`
        )
        .join('')}
    </div>
  </section>`;
}

// What has happened since the reader was last here, for the return visit.
function sinceStrip() {
  const cut = lastVisit();
  if (!cut) return '';
  const stories = storiesSince(cut);
  const changes = getChanges().filter((change) => new Date(change.date).getTime() > new Date(cut).getTime());
  const total = stories.length + changes.length;
  if (!total) return '';
  const first = stories[0];
  return `<aside class="since-strip" data-reveal>
    <div>
      <p class="eyebrow">Since your last visit</p>
      <p class="since-line">${esc(String(total))} ${total === 1 ? 'change' : 'changes'} since ${esc(formatDate(cut))}${first ? `, starting with ${esc(first.title)}` : ''}.</p>
    </div>
    <a class="btn btn--ghost" href="#/since">See what is new</a>
  </aside>`;
}

export function html(data) {
  applyRequestedFilter();
  const lead = leadArticle(data);
  return `
  <section class="front">
    <canvas class="hero-canvas" id="hero-canvas" aria-hidden="true"></canvas>
    <div class="front-inner">
      ${breakingHtml(data)}
      ${lead ? leadHtml(lead) : ''}
      ${statBand(data)}
    </div>
  </section>

  ${ticker(data)}
  ${sinceStrip(data)}
  ${digest(data)}
  ${newsletterHtml('home')}
  ${adSlot('home-leaderboard')}
  ${railPair(data)}
  ${sectionRails(data)}
  ${clusterSection()}

  <section class="section" id="latest">
    ${sponsorHtml('feed-top')}
    <div class="feed-head">
      <div>
        <p class="eyebrow">The wire</p>
        <h2 class="section-title">Latest reporting</h2>
      </div>
      ${triggerHtml(activeCount())}
    </div>
    <p class="lede" id="feed-note">Every story links back to its publisher in full.</p>
    <div class="card-grid card-grid--feed feed-mix" id="feed-grid">
      ${gridHtml(data)}
    </div>
  </section>`;
}

export function mount(data) {
  cleanups = [];
  const grid = document.getElementById('feed-grid');
  const filters = fillDrawer('Filter the front page', drawerHtml(data));
  setBadge(activeCount());
  const note = document.getElementById('feed-note');

  let sentinelObserver = null;

  function loadMore() {
    const list = filteredArticles(data);
    if (state.shown >= list.length) return;
    state.shown += FEED_BATCH;
    repaintGrid(false);
  }

  function watchSentinel() {
    const sentinel = document.getElementById('feed-sentinel');
    if (!sentinel || !('IntersectionObserver' in window)) return;
    if (sentinelObserver) sentinelObserver.disconnect();
    sentinelObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        sentinelObserver.disconnect();
        loadMore();
      }
    }, { rootMargin: '500px 0px' });
    sentinelObserver.observe(sentinel);
  }

  function repaintGrid(useFlip = true) {
    if (!grid) return;
    const paint = () => {
      grid.innerHTML = gridHtml(data);
    };
    if (useFlip) flipGrid(grid, paint);
    else paint();
    wireImages(grid);
    animateArt(grid);
    stagger(grid);
    reveal(grid);
    countUps(grid);
    if (note) {
      const list = filteredArticles(data);
      note.textContent = list.length
        ? `${list.length} ${list.length === 1 ? 'story' : 'stories'}${state.filter === 'all' ? '' : ` in ${state.filter === 'saved' ? 'your shelf' : state.filter}`} \u00b7 every story links back to its publisher in full.`
        : 'Every story links back to its publisher in full.';
    }
    watchSentinel();
  }

  function syncChips() {
    if (!filters) return;
    filters.querySelectorAll('[data-filter]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.filter === state.filter);
    });
    const counts = categoryCounts();
    filters.querySelectorAll('[data-chip-count]').forEach((el) => {
      const key = el.dataset.chipCount;
      if (key === 'all') el.textContent = String(data.articles.length);
      else if (key === 'saved') el.textContent = String(getSaved().length);
      else el.textContent = String(counts.get(key) || 0);
    });
    setBadge(activeCount());
  }

  const applyFilter = (value) => {
    if (!value || value === state.filter) return;
    state.filter = value;
    state.shown = FEED_BATCH;
    syncChips();
    repaintGrid(true);
  };

  const onFilterClick = (event) => {
    if (event.target.closest('[data-more-feed]')) {
      loadMore();
      return;
    }
    const target = event.target.closest('[data-filter]');
    if (target) applyFilter(target.dataset.filter);
  };
  filters?.addEventListener('click', onFilterClick);
  grid?.addEventListener('click', onFilterClick);
  cleanups.push(() => filters?.removeEventListener('click', onFilterClick));
  cleanups.push(() => grid?.removeEventListener('click', onFilterClick));

  const select = document.getElementById('feed-sort');
  if (select) select.value = state.sort;
  const onSort = () => {
    state.sort = select.value;
    state.shown = FEED_BATCH;
    setBadge(activeCount());
    repaintGrid(false);
  };
  select?.addEventListener('change', onSort);
  cleanups.push(() => select?.removeEventListener('change', onSort));

  const offSaved = onSavedChange(() => {
    syncChips();
    if (state.filter === 'saved') repaintGrid(true);
  });
  cleanups.push(offSaved);

  cleanups.push(parallaxOnScroll(document, '[data-parallax]'));
  cleanups.push(() => sentinelObserver?.disconnect());

  if (!reducedMotion()) {
    const canvas = document.getElementById('hero-canvas');
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      cleanups.push(runParticles(canvas, ctx));
    }
  }

  stagger(document);
  reveal(document);
  animateArt(document);
  countUps(document);
  wireImages(document);
  watchSentinel();
}

function runParticles(canvas, ctx) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = 0;
  let height = 0;
  let raf = 0;
  let alive = true;
  let last = performance.now();
  const leaves = [];

  function seed() {
    leaves.length = 0;
    const count = Math.min(70, Math.max(18, Math.round(width / 20)));
    for (let i = 0; i < count; i += 1) {
      leaves.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 5 + Math.random() * 15,
        speed: 3 + Math.random() * 11,
        drift: (Math.random() - 0.5) * 8,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.35,
        alpha: 0.05 + Math.random() * 0.16,
        hue: 108 + Math.random() * 52
      });
    }
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function frame(now) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, width, height);
    leaves.forEach((leaf) => {
      leaf.y -= leaf.speed * dt;
      leaf.x += leaf.drift * dt + Math.sin(now / 2400 + leaf.rot) * 0.4;
      leaf.rot += leaf.vr * dt;
      if (leaf.y < -32) {
        leaf.y = height + 24;
        leaf.x = Math.random() * width;
      }
      if (leaf.x < -34) leaf.x = width + 24;
      if (leaf.x > width + 34) leaf.x = -24;
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.rot);
      ctx.globalAlpha = leaf.alpha;
      ctx.fillStyle = `hsl(${leaf.hue} 58% 58%)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.r * 0.4, leaf.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(frame);

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
  };
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
