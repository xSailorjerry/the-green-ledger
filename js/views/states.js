import {
  getStates,
  getCounts,
  STATUS_META,
  STATUS_ORDER,
  stateArticles,
  getArticles
} from '../data.js';
import { esc, reveal, stagger, countUps, articleHref, cardHtml, wireImages, reducedMotion } from '../ui.js';

const view = { selected: null, filter: 'all' };
let cleanups = [];

function legend(data) {
  const counts = getCounts();
  const all = `<button class="legend-item${view.filter === 'all' ? ' is-active' : ''}" type="button" data-legend="all">
    <span class="dot" aria-hidden="true"></span>All jurisdictions <b>${data.states.length}</b>
  </button>`;
  return (
    all +
    STATUS_ORDER.map((status) => {
      const meta = STATUS_META[status];
      return `<button class="legend-item${view.filter === status ? ' is-active' : ''}" type="button" data-legend="${status}">
        <span class="dot" data-status="${status}"></span>${esc(meta.label)} <b>${counts[status] || 0}</b>
      </button>`;
    }).join('')
  );
}

function tiles() {
  return getStates()
    .map(
      (s) => `<button class="state-tile${view.selected === s.code ? ' is-selected' : ''}" type="button"
        data-state="${esc(s.code)}" data-status="${esc(s.status)}" title="${esc(s.note)}">
        <span class="dot" data-status="${esc(s.status)}" aria-hidden="true"></span>
        <span class="state-code">${esc(s.code)}</span>
        <span class="state-name">${esc(s.name)}</span>
      </button>`
    )
    .join('');
}

function detailHtml(data) {
  const s = getStates().find((item) => item.code === view.selected);
  if (!s) {
    return `<div class="state-detail" id="state-detail">
      <p class="eyebrow">Jurisdiction</p>
      <h2 class="state-detail-name">Pick a state</h2>
      <p class="state-detail-note">Every jurisdiction is tracked here with its status, its most recent action and the coverage in this issue.</p>
    </div>`;
  }
  const stories = stateArticles(s.code);
  return `<div class="state-detail" id="state-detail">
    <span class="pill pill--status" data-status="${esc(s.status)}">${esc(STATUS_META[s.status].label)}</span>
    <h2 class="state-detail-name">${esc(s.name)}</h2>
    <p class="state-detail-note">${esc(s.note)}</p>
    <h4>Coverage in this issue</h4>
    ${
      stories.length
        ? `<div class="state-stories">${stories
            .map(
              (article) => `<a href="${articleHref(article.id)}"><span>${esc(article.category)}</span>${esc(article.title)}</a>`
            )
            .join('')}</div>`
        : '<p class="state-detail-note" style="margin-top:0.75rem">No coverage in this issue yet. The tracker is updated as bills move.</p>'
    }
    <h4>Status as of</h4>
    <p class="state-detail-note">${esc(data.statesAsOf)}. Statuses reflect enacted law; pending bills are covered in the stories.</p>
    <p class="state-detail-actions">
      <a class="btn btn--ghost" href="#/states/${esc(s.code)}">Open the full page</a>
    </p>
  </div>`;
}

export function html(data) {
  const counts = getCounts();
  const jurisdictions = getStates().length;
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>${esc(String(jurisdictions))} jurisdictions</p>
    <h1 class="page-title" data-reveal>States</h1>
    <p class="lede" data-reveal>${counts['adult-use'] || 0} adult-use jurisdictions, ${counts.medical || 0} medical-only programs, and the bills moving everywhere else. Select a jurisdiction to see its status and coverage.</p>
  </div>

  <section class="section">
    <div class="states-layout">
      <div>
        <div class="legend" id="state-legend">${legend(data)}</div>
        <div class="state-grid" id="state-grid" data-filter="${esc(view.filter)}">${tiles()}</div>
      </div>
      ${detailHtml(data)}
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">On the docket</p>
        <h2 class="section-title">States in this issue</h2>
      </div>
      <a class="btn btn--quiet" href="#/">All stories</a>
    </div>
    <div class="card-grid">
      ${getArticles()
        .filter((article) => article.states.length)
        .map((article) => cardHtml(article))
        .join('')}
    </div>
  </section>`;
}

function syncMatches() {
  const grid = document.getElementById('state-grid');
  if (!grid) return;
  grid.dataset.filter = view.filter;
  grid.querySelectorAll('[data-state]').forEach((tile) => {
    tile.classList.toggle('is-match', view.filter === 'all' || tile.dataset.status === view.filter);
    tile.classList.toggle('is-selected', tile.dataset.state === view.selected);
  });
}

export function mount(data) {
  cleanups = [];
  const requested = new URLSearchParams(location.hash.split('?')[1] || '').get('id');
  const known = requested && getStates().some((s) => s.code === requested.toUpperCase());
  view.selected = known ? requested.toUpperCase() : view.selected || 'PA';

  const grid = document.getElementById('state-grid');
  const legendEl = document.getElementById('state-legend');

  const stalePanel = document.getElementById('state-detail');
  if (stalePanel) stalePanel.outerHTML = detailHtml(data);

  if (grid && !grid.querySelector('.is-selected')) {
    grid.querySelector(`[data-state="${view.selected}"]`)?.classList.add('is-selected');
  }

  const onGridClick = (event) => {
    const tile = event.target.closest('[data-state]');
    if (!tile) return;
    view.selected = tile.dataset.state;
    grid.querySelectorAll('[data-state]').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.state === view.selected);
    });
    const current = document.getElementById('state-detail');
    const panel = document.createElement('div');
    panel.innerHTML = detailHtml(data);
    const next = panel.firstElementChild;
    if (current) current.replaceWith(next);
    if (!reducedMotion() && next) {
      next.animate(
        [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 360, easing: 'cubic-bezier(.22,.61,.36,1)' }
      );
    }
    // On a phone the panel sits below the grid, so bring it into view.
    if (window.innerWidth < 960 && next) {
      next.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    if (next) reveal(next);
  };

  const onLegendClick = (event) => {
    const button = event.target.closest('[data-legend]');
    if (!button) return;
    view.filter = button.dataset.legend;
    legendEl.querySelectorAll('[data-legend]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.legend === view.filter);
    });
    syncMatches();
  };

  grid?.addEventListener('click', onGridClick);
  legendEl?.addEventListener('click', onLegendClick);
  cleanups.push(() => grid?.removeEventListener('click', onGridClick));
  cleanups.push(() => legendEl?.removeEventListener('click', onLegendClick));

  syncMatches();
  stagger(document);
  reveal(document);
  countUps(document);
  wireImages(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
