import { getChanges, getBills, billActionChanges } from '../data.js';
import { esc, reveal, stagger, formatDate, articleHref } from '../ui.js';
import { triggerHtml, fillDrawer, setBadge } from '../drawer.js';

const view = { kind: 'all' };
let cleanups = [];

const KINDS = [
  ['all', 'Everything'],
  ['bill', 'Bill actions'],
  ['state', 'State changes']
];

// Every tracker change in the issue: the state moves that a bill row cannot carry,
// and each bill's own last action, newest first.
function allChanges() {
  const authored = getChanges();
  const actions = getBills().flatMap((bill) => billActionChanges(bill));
  return [...authored, ...actions].sort((a, b) => new Date(b.date) - new Date(a.date));
}

function filtered() {
  const all = allChanges();
  if (view.kind === 'all') return all;
  return all.filter((change) => change.kind === view.kind);
}

function activeCount() {
  return [view.kind !== 'all'].filter(Boolean).length;
}

function entityHref(change) {
  if (change.kind === 'bill') return `#/bills/${encodeURIComponent(change.entity)}`;
  if (change.kind === 'state') return `#/states/${esc(change.entity)}`;
  return '#/changes';
}

function entityName(change) {
  if (change.kind === 'state') return change.entity;
  return change.field;
}

function rowHtml(change) {
  return `<div class="change-row" data-reveal>
    <time datetime="${esc(change.date)}">${esc(formatDate(change.date))}</time>
    <div class="change-body">
      <p class="change-kind"><span class="pill" data-category="${change.kind === 'bill' ? 'Federal' : 'States'}">${esc(change.kind === 'bill' ? 'Bill' : 'State')}</span></p>
      <p class="change-field"><a href="${entityHref(change)}">${esc(entityName(change))}</a></p>
      <p class="change-to">${esc(change.to)}</p>
      ${change.from ? `<p class="change-from">was ${esc(change.from)}</p>` : ''}
      ${change.note ? `<p class="change-note">${esc(change.note)}</p>` : ''}
      ${change.article ? `<a class="change-link" href="${articleHref(change.article)}">Read the story
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a>` : ''}
    </div>
  </div>`;
}

function drawerHtml() {
  return `<div class="drawer-group">
    <p class="drawer-label">What changed</p>
    <div class="filters filters--drawer" id="change-filters">
      ${KINDS.map(
        ([value, label]) => `<button class="chip${view.kind === value ? ' is-active' : ''}" type="button" data-kind="${value}">${esc(label)}</button>`
      ).join('')}
    </div>
  </div>`;
}

export function meta() {
  return {
    description: 'Every status move and bill action reported in this issue of The Green Ledger, newest first.'
  };
}

export function html(data) {
  return `<div class="subject">
    <div class="page-head">
      <p class="eyebrow" data-reveal>Change log</p>
      <h1 class="page-title" data-reveal>What moved in the trackers</h1>
      <p class="lede" data-reveal>Every bill action and status change this issue reports, newest first. Each entry links to the bill or the state, and to the story that reported it.</p>
      <div class="filter-row filter-row--split">
        <p class="muted" id="change-count">${esc(String(filtered().length))} tracked</p>
        ${triggerHtml(activeCount())}
      </div>
    </div>

    <section class="section">
      <div class="change-list" id="change-list">${filtered().map(rowHtml).join('')}</div>
      ${
        filtered().length
          ? ''
          : '<div class="empty-state"><h3>No change of that kind</h3><p>Open Filters to see every tracker change in the issue.</p></div>'
      }
    </section>

    <section class="section">
      <div class="source-card">
        <p><b>A log, not a live feed.</b> ${esc(data.changesNote || 'These entries are kept by hand from the coverage in this issue.')} Statuses are a snapshot, not legal advice.</p>
        <a class="btn btn--ghost" href="#/sources">How the data is kept</a>
      </div>
    </section>
  </div>`;
}

export function mount() {
  cleanups = [];
  const list = document.getElementById('change-list');
  const count = document.getElementById('change-count');
  const kindFilters = fillDrawer('Filter the change log', drawerHtml());

  const repaint = () => {
    list.innerHTML = filtered().map(rowHtml).join('');
    if (count) count.textContent = `${filtered().length} tracked`;
    setBadge(activeCount());
    reveal(list);
    stagger(list);
  };

  const onKind = (event) => {
    const chip = event.target.closest('[data-kind]');
    if (!chip) return;
    view.kind = chip.dataset.kind;
    kindFilters.querySelectorAll('[data-kind]').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.kind === view.kind);
    });
    repaint();
  };

  kindFilters?.addEventListener('click', onKind);
  cleanups.push(() => kindFilters?.removeEventListener('click', onKind));

  setBadge(activeCount());
  stagger(document);
  reveal(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
