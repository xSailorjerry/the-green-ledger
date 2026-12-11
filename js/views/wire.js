import { getArticles, isFresh } from '../data.js';
import { esc, relativeTime, reveal, stagger, animateArt } from '../ui.js';
import { wireLabel, wireState } from '../live.js';
import { triggerHtml, fillDrawer, setBadge } from '../drawer.js';

const SORTS = [
  ['newest', 'Newest first'],
  ['oldest', 'Oldest first'],
  ['source', 'By source']
];
const RANGES = [
  ['all', 'All time'],
  ['day', 'Last 24 hours'],
  ['week', 'Last 3 days']
];
const RANGE_DAYS = { day: 1, week: 3 };

const view = { source: 'all', limit: 40, q: '', sort: 'newest', range: 'all' };
let cleanups = [];

function dayLabel(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function sources() {
  return [...new Set(getArticles().map((a) => a.source))].sort();
}

function activeCount() {
  return [view.source !== 'all', view.sort !== 'newest', view.range !== 'all'].filter(Boolean).length;
}

function filtered() {
  let list = getArticles().slice();
  const days = RANGE_DAYS[view.range];
  if (days) {
    const since = Date.now() - days * 86400000;
    list = list.filter((a) => new Date(a.publishedAt).getTime() >= since);
  }
  if (view.source !== 'all') list = list.filter((a) => a.source === view.source);
  const time = (a) => new Date(a.publishedAt).getTime();
  if (view.sort === 'oldest') list.sort((a, b) => time(a) - time(b));
  else if (view.sort === 'source') list.sort((a, b) => a.source.localeCompare(b.source) || time(b) - time(a));
  else list.sort((a, b) => time(b) - time(a));
  return list;
}

function listHtml() {
  const list = filtered();
  if (!list.length) {
    return activeCount()
      ? `<div class="empty-state"><h3>No stories match these filters</h3><p>Open Filters to widen them.</p></div>`
      : `<div class="empty-state"><h3>Nothing on the wire yet</h3><p>Stories appear here as the feeds publish them.</p></div>`;
  }

  const shown = list.slice(0, view.limit);
  let lastDay = '';
  let rows = '';
  shown.forEach((article, index) => {
    const day = dayLabel(article.publishedAt);
    if (day !== lastDay) {
      rows += `<p class="wire-day">${esc(day)}</p>`;
      lastDay = day;
    }
    rows += `<a class="wire-item" href="#/article/${encodeURIComponent(article.id)}" data-reveal style="--i:${index % 12}">
      <time class="wire-time" datetime="${esc(article.publishedAt)}">${esc(relativeTime(article.publishedAt))}</time>
      <span class="wire-source">${esc(article.source)}</span>
      <span class="wire-title">${esc(article.title)}</span>
      <span class="wire-tags">
        ${isFresh(article.id) ? '<span class="pill pill--new">New</span>' : ''}
        <span class="pill pill--cat" data-category="${esc(article.category)}">${esc(article.category)}</span>
      </span>
    </a>`;
  });

  if (list.length > shown.length) {
    rows += `<button class="btn btn--ghost wire-more" type="button" data-more>Show ${Math.min(40, list.length - shown.length)} more of ${list.length}</button>`;
  }
  return rows;
}

function sourceChip(value, label, count) {
  return `<button class="chip${view.source === value ? ' is-active' : ''}" type="button" data-source="${esc(value)}">${esc(label)} <span>${count}</span></button>`;
}

function sourceListHtml() {
  const all = getArticles();
  const q = view.q.trim().toLowerCase();
  const names = sources().filter((name) => !q || name.toLowerCase().includes(q));
  const chips = [
    sourceChip('all', 'All sources', all.length),
    ...names.map((name) => sourceChip(name, name, all.filter((a) => a.source === name).length))
  ].join('');
  return names.length ? chips : `${chips}<p class="muted">No source matches \u201c${esc(view.q)}\u201d.</p>`;
}

function optionChips(attr, options, current) {
  return options
    .map(([value, label]) => `<button class="chip${current === value ? ' is-active' : ''}" type="button" ${attr}="${value}">${esc(label)}</button>`)
    .join('');
}

function drawerHtml() {
  return `
  <label class="search-field drawer-search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
    <input id="wire-source-search" type="search" placeholder="Find a source…" autocomplete="off" spellcheck="false" aria-label="Find a source" value="${esc(view.q)}">
  </label>
  <div class="drawer-group">
    <p class="drawer-label">Source</p>
    <div class="filters filters--drawer" id="wire-sources">${sourceListHtml()}</div>
  </div>
  <div class="drawer-group">
    <p class="drawer-label">Time</p>
    <div class="filters filters--drawer">${optionChips('data-range', RANGES, view.range)}</div>
  </div>
  <div class="drawer-group">
    <p class="drawer-label">Sort</p>
    <div class="filters filters--drawer">${optionChips('data-sort', SORTS, view.sort)}</div>
  </div>`;
}

export function html(data) {
  const all = getArticles();
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Live wire</p>
    <h1 class="page-title" data-reveal>Everything, as it lands</h1>
    <p class="lede" data-reveal>Every story in the current snapshot, newest first. The page checks the wire every five minutes while it is open.</p>
    <p class="live-strip" data-reveal>
      <span class="live-dot${wireState.ok ? ' is-live' : ''}" aria-hidden="true"></span>
      <b id="wire-status">${esc(wireLabel())}</b>
      <span>${wireState.source === 'live' ? 'Reading the live file' : 'Bundled snapshot'}</span>
    </p>
  </div>

  <section class="section">
    <div class="filter-row">${triggerHtml(activeCount())}</div>
    <div class="wire-list" id="wire-list">${listHtml()}</div>
  </section>

  <section class="section">
    <div class="source-card">
      <p><b>How this updates.</b> A scheduled job refreshes the feed data every 30 minutes in a public repository; this page reads that file when it can and keeps the bundled snapshot otherwise.</p>
      <a class="btn btn--ghost" href="#/sources">Sources and credits</a>
    </div>
  </section>`;
}

export function mount() {
  cleanups = [];
  const list = document.getElementById('wire-list');
  const body = fillDrawer('Filter the wire', drawerHtml());
  setBadge(activeCount());

  let moreObserver = null;

  const watchMore = () => {
    const more = list?.querySelector('[data-more]');
    if (!more || !('IntersectionObserver' in window)) return;
    if (moreObserver) moreObserver.disconnect();
    moreObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        moreObserver.disconnect();
        more.click();
      }
    }, { rootMargin: '400px 0px' });
    moreObserver.observe(more);
  };

  const repaintList = () => {
    list.innerHTML = listHtml();
    animateArt(list);
    reveal(list);
    stagger(list);
    watchMore();
  };

  const syncDrawer = () => {
    body.querySelector('#wire-sources').innerHTML = sourceListHtml();
    body.querySelectorAll('[data-range]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.range === view.range);
    });
    body.querySelectorAll('[data-sort]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.sort === view.sort);
    });
    setBadge(activeCount());
  };

  const onDrawerClick = (event) => {
    const source = event.target.closest('[data-source]');
    const range = event.target.closest('[data-range]');
    const sort = event.target.closest('[data-sort]');
    if (!source && !range && !sort) return;
    if (source) view.source = source.dataset.source;
    if (range) view.range = range.dataset.range;
    if (sort) view.sort = sort.dataset.sort;
    view.limit = 40;
    syncDrawer();
    repaintList();
  };

  const onDrawerInput = (event) => {
    if (event.target.id !== 'wire-source-search') return;
    view.q = event.target.value;
    body.querySelector('#wire-sources').innerHTML = sourceListHtml();
  };

  const onMore = (event) => {
    if (!event.target.closest('[data-more]')) return;
    view.limit += 40;
    repaintList();
  };

  body.addEventListener('click', onDrawerClick);
  body.addEventListener('input', onDrawerInput);
  list?.addEventListener('click', onMore);
  cleanups.push(() => body.removeEventListener('click', onDrawerClick));
  cleanups.push(() => body.removeEventListener('input', onDrawerInput));
  cleanups.push(() => list?.removeEventListener('click', onMore));
  cleanups.push(() => moreObserver?.disconnect());
  contextLabel();
  stagger(document);
  reveal(document);
  animateArt(document);
  watchMore();
}

export function contextLabel() {
  const label = document.getElementById('wire-status');
  if (label) label.textContent = wireLabel();
  const dot = label?.parentElement?.querySelector('.live-dot');
  if (dot) dot.classList.toggle('is-live', wireState.ok);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
