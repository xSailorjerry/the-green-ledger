import { getBills } from '../data.js';
import { esc, reveal, stagger, articleHref, formatDate } from '../ui.js';
import { triggerHtml, fillDrawer, setBadge } from '../drawer.js';

const view = { q: '', level: 'all', status: 'all' };
let cleanups = [];

const STATUSES = [
  ['all', 'All statuses'],
  ['filed', 'Filed'],
  ['in-progress', 'In progress'],
  ['issued', 'Issued'],
  ['effective', 'Effective'],
  ['failed', 'Failed']
];

function activeCount() {
  return [view.level !== 'all', view.status !== 'all'].filter(Boolean).length;
}

function filtered() {
  const q = view.q.trim().toLowerCase();
  return getBills().filter((bill) => {
    if (view.level !== 'all' && bill.level !== view.level) return false;
    if (view.status !== 'all' && bill.status !== view.status) return false;
    if (!q) return true;
    return `${bill.title} ${bill.state} ${bill.chamber} ${bill.sponsors} ${bill.summary} ${bill.lastAction}`
      .toLowerCase()
      .includes(q);
  });
}

function rowHtml(bill) {
  return `<article class="bill-row" data-bill="${esc(bill.id)}" data-reveal>
    <div class="bill-where">
      <span class="pill pill--state">${esc(bill.state)}</span>
      <span class="bill-chamber">${esc(bill.chamber)}</span>
    </div>
    <div class="bill-main">
      <h3 class="bill-title"><a href="#/bills/${encodeURIComponent(bill.id)}">${esc(bill.title)}</a></h3>
      <p class="bill-summary">${esc(bill.summary)}</p>
      <p class="bill-sponsors">${esc(bill.sponsors)}</p>
      ${bill.article ? `<a class="bill-story" href="${articleHref(bill.article)}">Read the story
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a>` : ''}
    </div>
    <div class="bill-state">
      <span class="pill bill-status" data-status="${esc(bill.status)}">${esc(bill.statusLabel)}</span>
      <p class="bill-action">${esc(bill.lastAction)}</p>
      <time datetime="${esc(bill.lastActionDate)}">${esc(formatDate(bill.lastActionDate))}</time>
    </div>
  </article>`;
}

function listHtml() {
  const list = filtered();
  if (!list.length) {
    return `<div class="empty-state"><h3>No bills match that</h3><p>Try a state code, a chamber, or clear the search.</p></div>`;
  }
  return list.map(rowHtml).join('');
}

function drawerHtml() {
  return `<div class="drawer-group">
    <p class="drawer-label">Level</p>
    <div class="filters filters--drawer" id="bill-filters">
      <button class="chip${view.level === 'all' ? ' is-active' : ''}" type="button" data-level="all">All levels</button>
      <button class="chip${view.level === 'Federal' ? ' is-active' : ''}" type="button" data-level="Federal">Federal</button>
      <button class="chip${view.level === 'State' ? ' is-active' : ''}" type="button" data-level="State">State</button>
    </div>
  </div>
  <div class="drawer-group">
    <label class="sort drawer-sort">
      <span>Status</span>
      <select id="bill-status">
        ${STATUSES.map(([value, label]) => `<option value="${value}"${view.status === value ? ' selected' : ''}>${label}</option>`).join('')}
      </select>
    </label>
  </div>`;
}

export function html(data) {
  const bills = getBills();
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>On the docket</p>
    <h1 class="page-title" data-reveal>Bill tracker</h1>
    <p class="lede" data-reveal>Every measure and rule this issue reports, with its sponsor, its last action and the story behind it. Status as of ${esc(data.billsAsOf)}.</p>
  </div>

  <section class="section">
    <div class="bill-tools">
      <label class="search-field">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
        <input id="bill-search" type="search" placeholder="Search bills, sponsors" value="${esc(view.q)}" autocomplete="off" spellcheck="false" aria-label="Search bills, sponsors and states">
      </label>
      ${triggerHtml(activeCount())}
    </div>

    <div class="bill-count muted" id="bill-count">${bills.length} tracked</div>
    <div class="bill-list" id="bill-list">${listHtml()}</div>

    <div class="source-card">
      <p><b>Snapshot, not legal advice.</b> Entries are compiled from coverage in this issue and the public guidance it reports. Confirm the current status with the sponsor's office or the legislature's own tracker.</p>
      <a class="btn btn--ghost" href="#/calendar">Deadlines ahead</a>
    </div>
  </section>`;
}

export function mount() {
  cleanups = [];
  const list = document.getElementById('bill-list');
  const count = document.getElementById('bill-count');
  const search = document.getElementById('bill-search');
  const levelFilters = fillDrawer('Filter bills', drawerHtml());
  const status = document.getElementById('bill-status');

  const repaint = () => {
    const rows = filtered();
    list.innerHTML = listHtml();
    if (count) count.textContent = `${rows.length} of ${getBills().length} tracked`;
    setBadge(activeCount());
    reveal(list);
    stagger(list);
  };

  const onSearch = () => {
    view.q = search.value;
    repaint();
  };

  const onLevel = (event) => {
    const chip = event.target.closest('[data-level]');
    if (!chip) return;
    view.level = chip.dataset.level;
    levelFilters.querySelectorAll('[data-level]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.level === view.level);
    });
    repaint();
  };

  const onStatus = () => {
    view.status = status.value;
    repaint();
  };

  search?.addEventListener('input', onSearch);
  levelFilters?.addEventListener('click', onLevel);
  status?.addEventListener('change', onStatus);
  cleanups.push(() => search?.removeEventListener('input', onSearch));
  cleanups.push(() => levelFilters?.removeEventListener('click', onLevel));
  cleanups.push(() => status?.removeEventListener('change', onStatus));

  const requested = new URLSearchParams(location.hash.split('?')[1] || '').get('state');
  if (requested) view.q = requested.toUpperCase();
  // The field and the list always agree, including after iOS restores a field value.
  if (search) search.value = view.q;
  repaint();
  setBadge(activeCount());

  stagger(document);
  reveal(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
