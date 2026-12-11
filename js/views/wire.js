import { getArticles, isFresh } from '../data.js';
import { esc, relativeTime, reveal, stagger, animateArt } from '../ui.js';
import { wireLabel, wireState } from '../live.js';

const view = { source: 'all', limit: 40 };
let cleanups = [];

function dayLabel(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function sources() {
  return [...new Set(getArticles().map((a) => a.source))].sort();
}

function filtered() {
  const list = getArticles();
  return view.source === 'all' ? list : list.filter((a) => a.source === view.source);
}

function listHtml() {
  const list = filtered();
  if (!list.length) {
    return `<div class="empty-state"><h3>Nothing on the wire yet</h3><p>Stories appear here as the feeds publish them.</p></div>`;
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

export function html(data) {
  const all = getArticles();
  const chips = [
    `<button class="chip${view.source === 'all' ? ' is-active' : ''}" type="button" data-source="all">All sources <span>${all.length}</span></button>`,
    ...sources().map(
      (source) => `<button class="chip${view.source === source ? ' is-active' : ''}" type="button" data-source="${esc(source)}">
        ${esc(source)} <span>${all.filter((a) => a.source === source).length}</span>
      </button>`
    )
  ].join('');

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
    <div class="filters" id="wire-filters" role="group" aria-label="Filter by source">${chips}</div>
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
  const filters = document.getElementById('wire-filters');
  const list = document.getElementById('wire-list');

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

  const onClick = (event) => {
    const more = event.target.closest('[data-more]');
    if (more) {
      view.limit += 40;
      repaintList();
      return;
    }
    const chip = event.target.closest('[data-source]');
    if (!chip) return;
    view.source = chip.dataset.source;
    view.limit = 40;
    filters.querySelectorAll('[data-source]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.source === view.source);
    });
    repaintList();
  };

  filters?.addEventListener('click', onClick);
  list?.addEventListener('click', onClick);
  cleanups.push(() => filters?.removeEventListener('click', onClick));
  cleanups.push(() => list?.removeEventListener('click', onClick));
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
