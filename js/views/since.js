import { storiesSince, getBills, billActionChanges, getChanges } from '../data.js';
import { esc, reveal, stagger, formatDate, articleHref } from '../ui.js';
import { lastVisit, hasLastVisit, markRead, isSince } from '../visits.js';
import { shareButtonHtml } from '../share.js';

export function meta() {
  return {
    description: 'Everything published and every tracker change since your last visit to The Green Ledger.'
  };
}

function storyRows(stories) {
  return stories
    .map(
      (article) => `<a class="link-row" href="${articleHref(article.id)}">
        <div>
          <p class="link-title">${esc(article.title)}</p>
          <p class="link-meta">${esc(article.source)} \u00b7 ${esc(formatDate(article.publishedAt))}</p>
        </div>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
      </a>`
    )
    .join('');
}

function changeRows(changes) {
  return changes
    .map(
      (change) => `<a class="change-row change-row--link" href="${change.kind === 'bill' ? `#/bills/${encodeURIComponent(change.entity)}` : `#/states/${esc(change.entity)}`}">
        <time datetime="${esc(change.date)}">${esc(formatDate(change.date))}</time>
        <div class="change-body">
          <p class="change-field">${esc(change.field)}</p>
          <p class="change-to">${esc(change.to)}</p>
          ${change.from ? `<p class="change-from">was ${esc(change.from)}</p>` : ''}
        </div>
      </a>`
    )
    .join('');
}

export function html() {
  const cut = lastVisit();
  const stories = cut ? storiesSince(cut) : [];
  const authored = cut ? getChanges().filter((change) => isSince(change.date, cut)) : [];
  const actions = cut
    ? getBills()
      .filter((bill) => isSince(bill.lastActionDate, cut))
      .flatMap((bill) => billActionChanges(bill))
    : [];
  const changes = [...authored, ...actions]
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const total = stories.length + changes.length;
  const none = !total;

  return `<div class="subject">
    <div class="page-head">
      <p class="eyebrow" data-reveal>Since your last visit</p>
      <h1 class="page-title" data-reveal>${hasLastVisit() ? 'What changed while you were away' : 'Welcome back'}</h1>
      <p class="lede" data-reveal>${
        hasLastVisit()
          ? `Everything published and every tracker change since ${esc(formatDate(cut))}. The site is read in the browser, so this is kept on this device only.`
          : 'This is your first visit to this device, so there is nothing to compare against yet. From the next visit, this page lists what is new.'
      }</p>
      ${
        total
          ? `<p class="page-actions" data-reveal>
              <span class="pill">${esc(String(total))} ${total === 1 ? 'change' : 'changes'}</span>
              <button class="btn btn--ghost" type="button" data-mark-read>Mark everything read</button>
              ${shareButtonHtml()}
            </p>`
          : ''
      }
    </div>

    ${
      none
        ? `<section class="section">
            <div class="empty-state">
              <h3>${hasLastVisit() ? 'Nothing new since your last visit' : 'Nothing to compare yet'}</h3>
              <p>${
                hasLastVisit()
                  ? `You have read everything published up to now. New stories and tracker changes appear here the next time you come back.`
                  : 'Browse the issue, then come back: this page shows what is new since this visit.'
              }</p>
              <p class="page-meta"><a class="btn btn--primary" href="#/">Back to the front page</a></p>
            </div>
          </section>`
        : `<section class="section">
            ${
              stories.length
                ? `<div class="section-head"><div><p class="eyebrow">Published</p><h2 class="section-title">New stories</h2></div></div>
                  <div class="link-list">${storyRows(stories)}</div>`
                : ''
            }
            ${
              changes.length
                ? `<div class="section-head" style="margin-top:2rem"><div><p class="eyebrow">Tracker</p><h2 class="section-title">What moved</h2></div></div>
                  <div class="change-list">${changeRows(changes)}</div>
                  <p class="page-meta"><a href="#/changes">Every tracker change in this issue</a></p>`
                : ''
            }
          </section>`
    }
  </div>`;
}

export function mount() {
  const button = document.querySelector('[data-mark-read]');
  const onMarkRead = () => {
    markRead();
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  };
  button?.addEventListener('click', onMarkRead);
  stagger(document);
  reveal(document);
}

export function unmount() {}
