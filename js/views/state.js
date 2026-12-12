import {
  stateByCode,
  getDetails,
  stateBills,
  stateArticles,
  eventsForState,
  stateChanges,
  getCounts,
  STATUS_META
} from '../data.js';
import { esc, reveal, stagger, formatDate, eventWhen, cardHtml, wireImages } from '../ui.js';
import { shareButtonHtml } from '../share.js';
import { icsButtonHtml } from '../ics.js';
import { isSince } from '../visits.js';

const LEGEND = [
  ['adult-use', 'Adult-use'],
  ['medical', 'Medical'],
  ['cbd', 'CBD only'],
  ['prohibited', 'Prohibited']
];

export function title(data, route) {
  const state = stateByCode(route.id);
  return state ? `${state.name} \u2014 cannabis law \u2014 The Green Ledger` : 'State not found \u2014 The Green Ledger';
}

export function meta(data, route) {
  const state = stateByCode(route.id);
  if (!state) return {};
  return {
    description: state.note,
    type: 'website'
  };
}

function factsHtml(state, details) {
  if (!details) return '';
  const rows = [
    ['Possession', details.poss],
    ['Homegrow', details.grow],
    ['Retail sales', details.retail],
    ['Expungement', details.expunge],
    ['Excise tax', details.excise]
  ].filter(([, value]) => value);

  return `<dl class="fact-list" data-reveal>
    ${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}
  </dl>`;
}

function billsHtml(state) {
  const bills = stateBills(state.code);
  if (!bills.length) {
    return `<p class="lede">No bill in this issue touches ${esc(state.name)} yet. The tracker is updated when one moves.</p>`;
  }
  return `<div class="link-list">
    ${bills
      .map(
        (bill) => `<a class="link-row" href="#/bills/${encodeURIComponent(bill.id)}">
          <div>
            <p class="link-title">${esc(bill.title)}</p>
            <p class="link-meta">${esc(bill.chamber)} \u00b7 ${esc(bill.statusLabel || bill.status)} \u00b7 ${esc(formatDate(bill.lastActionDate))}</p>
          </div>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
        </a>`
      )
      .join('')}
  </div>`;
}

function deadlinesHtml(state) {
  const events = eventsForState(state.code);
  if (!events.length) {
    return `<p class="lede">No dated deadline for ${esc(state.name)} in this issue. The calendar is where they land.</p>`;
  }
  return `<div class="link-list">
    ${events
      .map(
        (event) => `<div class="link-row link-row--static">
          <div>
            <p class="link-title">${esc(event.title)}</p>
            <p class="link-meta">${esc(eventWhen(event))} \u00b7 ${esc(event.who)}</p>
          </div>
          ${icsButtonHtml(event)}
        </div>`
      )
      .join('')}
  </div>`;
}

function historyHtml(state) {
  const changes = stateChanges(state.code);
  if (!changes.length) return '';
  return `<div class="change-list">
    ${changes
      .map(
        (change) => `<div class="change-row" data-reveal>
          <time datetime="${esc(change.date)}">${esc(formatDate(change.date))}</time>
          <div class="change-body">
            <p class="change-field">${esc(change.field)}</p>
            <p class="change-to">${esc(change.to)}</p>
            ${change.from ? `<p class="change-from">was ${esc(change.from)}</p>` : ''}
            ${change.note ? `<p class="change-note">${esc(change.note)}</p>` : ''}
          </div>
        </div>`
      )
      .join('')}
  </div>`;
}

export function html(data, route) {
  const state = stateByCode(route.id);
  if (!state) {
    return `<div class="page-head">
      <p class="eyebrow">404</p>
      <h1 class="page-title">That jurisdiction isn\u2019t tracked</h1>
      <p class="lede">The tracker follows every state and DC. The link may use a code from an older issue.</p>
      <p style="margin-top:1.5rem"><a class="btn btn--primary" href="#/states">Open the state tracker</a></p>
    </div>`;
  }

  const details = getDetails(state.code);
  const stories = stateArticles(state.code);
  const counts = getCounts();
  const changed = stateChanges(state.code).some((change) => isSince(change.date));
  const meta = STATUS_META[state.status] || { label: state.status };

  return `<article class="subject">
    <div class="page-head">
      <p class="eyebrow" data-reveal>${esc(String(data.states.length || 51))} jurisdictions \u00b7 ${esc(state.code)}</p>
      <h1 class="page-title" data-reveal>${esc(state.name)}</h1>
      <p class="lede" data-reveal>${esc(state.note)}</p>
      <p class="page-actions" data-reveal>
        <span class="pill pill--status" data-status="${esc(state.status)}">${esc(meta.label)}</span>
        ${changed ? '<span class="pill pill--new">Changed since your last visit</span>' : ''}
        ${shareButtonHtml()}
      </p>
    </div>

    <section class="section">
      <div class="section-head"><div><p class="eyebrow">The rules</p><h2 class="section-title">What the law allows</h2></div></div>
      ${factsHtml(state, details) || '<p class="lede">The reference values for this jurisdiction are not written yet.</p>'}
      <p class="page-meta">Reference values as of ${esc(data.detailsAsOf || data.statesAsOf)}. Verify against state law before relying on them.</p>
    </section>

    <section class="section">
      <div class="section-head">
        <div><p class="eyebrow">On the docket</p><h2 class="section-title">Bills in this issue</h2></div>
        <a class="btn btn--quiet" href="#/bills?state=${esc(state.code)}">The bill tracker</a>
      </div>
      ${billsHtml(state)}
    </section>

    ${
      stories.length
        ? `<section class="section">
            <div class="section-head"><div><p class="eyebrow">Coverage</p><h2 class="section-title">Reported from ${esc(state.name)}</h2></div></div>
            <div class="card-grid">${stories.map((story) => cardHtml(story)).join('')}</div>
          </section>`
        : `<section class="section">
            <div class="section-head"><div><p class="eyebrow">Coverage</p><h2 class="section-title">Reported from ${esc(state.name)}</h2></div></div>
            <p class="lede">Nothing in this issue. The tracker still carries the status as of ${esc(data.statesAsOf)}.</p>
          </section>`
    }

    <section class="section">
      <div class="section-head"><div><p class="eyebrow">On the calendar</p><h2 class="section-title">Deadlines</h2></div></div>
      ${deadlinesHtml(state)}
    </section>

    ${
      historyHtml(state)
        ? `<section class="section">
            <div class="section-head"><div><p class="eyebrow">History</p><h2 class="section-title">What changed here</h2></div></div>
            ${historyHtml(state)}
            <p class="page-meta"><a href="#/changes">Every tracker change in this issue</a></p>
          </section>`
        : ''
    }

    <section class="section">
      <div class="section-head"><div><p class="eyebrow">Elsewhere in the tracker</p><h2 class="section-title">Compare and browse</h2></div></div>
      <div class="stat-band stat-band--inline">
        ${LEGEND.map(
          ([key, label]) => `<div class="stat">
            <span class="stat-value">${esc(String(counts[key] || 0))}</span>
            <span class="stat-label">${esc(label)}</span>
          </div>`
        ).join('')}
      </div>
      <p class="page-meta">
        <a class="btn btn--ghost" href="#/compare?a=${esc(state.code)}&b=${esc(state.code === 'CA' ? 'TX' : 'CA')}">Compare ${esc(state.name)}</a>
        <a class="btn btn--ghost" href="#/states">All jurisdictions</a>
      </p>
    </section>
  </article>`;
}

export function mount() {
  stagger(document);
  reveal(document);
  wireImages(document);
}

export function unmount() {}
