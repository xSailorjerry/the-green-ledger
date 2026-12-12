import {
  billById,
  stateByCode,
  articleById,
  stateBills,
  billChanges,
  billActionChanges,
  eventsForArticle
} from '../data.js';
import { esc, reveal, stagger, articleHref, formatDate, eventWhen, cardHtml, wireImages } from '../ui.js';
import { shareButtonHtml } from '../share.js';
import { icsButtonHtml } from '../ics.js';
import { isSince } from '../visits.js';

const KINDS = {
  filed: 'Filed',
  'in-progress': 'In progress',
  issued: 'Issued',
  effective: 'Effective',
  failed: 'Failed'
};

export function title(data, route) {
  const bill = billById(route.id);
  return bill ? `${bill.title} (${bill.state}) \u2014 The Green Ledger` : 'Bill not found \u2014 The Green Ledger';
}

export function meta(data, route) {
  const bill = billById(route.id);
  if (!bill) return {};
  const story = articleById(bill.article);
  return {
    description: bill.summary,
    image: story ? story.image : '',
    type: 'website'
  };
}

function changeRows(bill) {
  // The bill's own last action is its first history entry; anything authored for
  // the same bill is listed after it.
  const own = billActionChanges(bill).filter((change) => change.date);
  const authored = billChanges(bill.id);
  const rows = [...own, ...authored].filter(
    (change, index, all) => all.findIndex((entry) => entry.id === change.id) === index
  );
  if (!rows.length) return '';
  return rows
    .map(
      (change) => `<div class="change-row" data-reveal>
        <time datetime="${esc(change.date)}">${esc(formatDate(change.date))}</time>
        <div class="change-body">
          <p class="change-to">${esc(change.to)}</p>
          ${change.from ? `<p class="change-from">was ${esc(change.from)}</p>` : ''}
          ${change.note ? `<p class="change-note">${esc(change.note)}</p>` : ''}
        </div>
      </div>`
    )
    .join('');
}

export function html(data, route) {
  const bill = billById(route.id);
  if (!bill) {
    return `<div class="page-head">
      <p class="eyebrow">404</p>
      <h1 class="page-title">That bill isn\u2019t here</h1>
      <p class="lede">The tracker holds every measure this issue reports. The link may be from an older issue.</p>
      <p style="margin-top:1.5rem"><a class="btn btn--primary" href="#/bills">Open the bill tracker</a></p>
    </div>`;
  }

  const state = stateByCode(bill.state);
  const stateName = state ? state.name : bill.state;
  const story = articleById(bill.article);
  const deadlines = eventsForArticle(bill.article);
  const sameState = stateBills(bill.state).filter((item) => item.id !== bill.id).slice(0, 6);
  const changed = isSince(bill.lastActionDate);

  return `<article class="subject">
    <div class="page-head">
      <p class="eyebrow" data-reveal>Bill \u00b7 ${esc(stateName)}</p>
      <h1 class="page-title" data-reveal>${esc(bill.title)}</h1>
      <p class="lede" data-reveal>${esc(bill.summary)}</p>
      <p class="page-actions" data-reveal>
        <span class="pill bill-status" data-status="${esc(bill.status)}">${esc(bill.statusLabel || KINDS[bill.status] || bill.status)}</span>
        ${changed ? '<span class="pill pill--new">Changed since your last visit</span>' : ''}
        ${shareButtonHtml()}
      </p>
    </div>

    <section class="section">
      <div class="section-head"><div><p class="eyebrow">The measure</p><h2 class="section-title">What is on the record</h2></div></div>
      <dl class="fact-list" data-reveal>
        <div><dt>Jurisdiction</dt><dd><a href="#/states/${esc(bill.state)}">${esc(stateName)}</a></dd></div>
        <div><dt>Level</dt><dd>${esc(bill.level || 'State')}</dd></div>
        <div><dt>Chamber</dt><dd>${esc(bill.chamber)}</dd></div>
        <div><dt>Sponsors</dt><dd>${esc(bill.sponsors)}</dd></div>
        <div>
          <dt>Last action</dt>
          <dd>${esc(bill.lastAction)}
            ${bill.lastActionDate ? `<span class="fact-date">${esc(formatDate(bill.lastActionDate))}</span>` : ''}
          </dd>
        </div>
      </dl>
    </section>

    ${
      changeRows(bill)
        ? `<section class="section">
            <div class="section-head"><div><p class="eyebrow">History</p><h2 class="section-title">What changed</h2></div></div>
            <div class="change-list">${changeRows(bill)}</div>
            <p class="page-meta"><a href="#/changes">Every tracker change in this issue</a></p>
          </section>`
        : ''
    }

    ${
      deadlines.length
        ? `<section class="section">
            <div class="section-head"><div><p class="eyebrow">On the calendar</p><h2 class="section-title">Its deadlines</h2></div></div>
            <div class="link-list">
              ${deadlines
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
            </div>
          </section>`
        : ''
    }

    ${
      story
        ? `<section class="section">
            <div class="section-head"><div><p class="eyebrow">The story</p><h2 class="section-title">Where this came from</h2></div></div>
            <div class="card-grid card-grid--single">${cardHtml(story)}</div>
          </section>`
        : ''
    }

    ${
      sameState.length
        ? `<section class="section">
            <div class="section-head">
              <div><p class="eyebrow">Same jurisdiction</p><h2 class="section-title">Also in ${esc(stateName)}</h2></div>
              <a class="btn btn--quiet" href="#/states/${esc(bill.state)}">The state page</a>
            </div>
            <div class="link-list">
              ${sameState
                .map(
                  (item) => `<a class="link-row" href="#/bills/${encodeURIComponent(item.id)}">
                    <div>
                      <p class="link-title">${esc(item.title)}</p>
                      <p class="link-meta">${esc(item.chamber)} \u00b7 ${esc(item.statusLabel || KINDS[item.status] || item.status)}</p>
                    </div>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
                  </a>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <section class="section">
      <div class="source-card">
        <p><b>Snapshot, not legal advice.</b> The status, the sponsors and the last action are compiled from ${esc(data.billsAsOf)} coverage and the public guidance it reports. Confirm anything you rely on with the sponsor's office or the legislature's own tracker.</p>
        <a class="btn btn--ghost" href="${story ? articleHref(story.id) : '#/bills'}">${story ? 'Read the story' : 'Back to the bill tracker'}</a>
      </div>
    </section>
  </article>`;
}

export function mount() {
  stagger(document);
  reveal(document);
  wireImages(document);
}

export function unmount() {}
